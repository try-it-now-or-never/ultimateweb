import videoPage from "./pages/video.html";
import klukB64 from "./pages/video-b64.txt";
import znamkyB64 from "./pages/spatne-znamky-b64.txt";
import casB64 from "./pages/zastav-cas-b64.txt";

function decodeBase64(text) {
  const clean = text.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const VIDEOS = new Map([
  ["/video/kluk-youtuber.mp4", decodeBase64(klukB64)],
  ["/video/spatne-znamky.mp4", decodeBase64(znamkyB64)],
  ["/video/zastav-cas.mp4", decodeBase64(casB64)],
]);

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";
const SYSTEM_PROMPT = "Jsi užitečný asistent na webu ultimateweb. Odpovídej česky, jasně a stručně.";
const MINUTE_LIMIT = 10;
const DAY_LIMIT = 100;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 4000;
const MAX_TOTAL_CHARS = 24000;

let rateSchemaReady = false;
const memoryLimits = new Map();

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

function aiUnavailable(message, code = "missing_key") {
  return json({ error: message, code }, 503);
}

function cleanMessages(value) {
  if (!Array.isArray(value)) return null;

  const cleaned = [];
  let total = 0;

  for (const item of value) {
    if (!item || (item.role !== "user" && item.role !== "assistant")) return null;
    if (typeof item.content !== "string") return null;
    const content = item.content.trim();
    if (!content || content.length > MAX_MESSAGE_CHARS) return null;
    total += content.length;
    if (total > MAX_TOTAL_CHARS) return null;
    cleaned.push({ role: item.role, content });
  }

  if (!cleaned.length) return null;
  if (cleaned[cleaned.length - 1].role !== "user") return null;
  return cleaned.slice(-MAX_MESSAGES);
}

async function clientKey(request) {
  const rawIp =
    request.headers.get("cf-connecting-ip") ||
    (request.headers.get("x-forwarded-for") || "").split(",")[0] ||
    "unknown";
  const data = new TextEncoder().encode(rawIp.trim());
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function ensureRateSchema(env) {
  if (rateSchemaReady) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS ai_rate_limits (
      ip TEXT PRIMARY KEY,
      minute_window INTEGER NOT NULL,
      minute_count INTEGER NOT NULL,
      day_window INTEGER NOT NULL,
      day_count INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`
  ).run();
  rateSchemaReady = true;
}

/* Vrátí { allowed, retryAfter, reason }. Limit se počítá pro každou IP zvlášť. */
async function checkRateLimit(env, ipKey) {
  const now = Date.now();
  const minuteWindow = Math.floor(now / MINUTE_MS);
  const dayWindow = Math.floor(now / DAY_MS);

  let row = null;

  if (env.DB) {
    try {
      await ensureRateSchema(env);
      const [, selected] = await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO ai_rate_limits (ip, minute_window, minute_count, day_window, day_count, updated_at)
           VALUES (?1, ?2, 1, ?3, 1, ?4)
           ON CONFLICT(ip) DO UPDATE SET
             minute_window = excluded.minute_window,
             minute_count = CASE WHEN ai_rate_limits.minute_window = excluded.minute_window
               THEN ai_rate_limits.minute_count + 1 ELSE 1 END,
             day_window = excluded.day_window,
             day_count = CASE WHEN ai_rate_limits.day_window = excluded.day_window
               THEN ai_rate_limits.day_count + 1 ELSE 1 END,
             updated_at = excluded.updated_at`
        ).bind(ipKey, minuteWindow, dayWindow, now),
        env.DB.prepare(
          "SELECT minute_window, minute_count, day_window, day_count FROM ai_rate_limits WHERE ip = ?1"
        ).bind(ipKey),
      ]);
      row = selected?.results?.[0] || null;
    } catch (error) {
      console.error("Rate limit DB error:", error && error.message ? error.message : "unknown");
    }
  }

  if (!row) {
    const old = memoryLimits.get(ipKey);
    row = {
      minute_window: minuteWindow,
      minute_count: old && old.minute_window === minuteWindow ? old.minute_count + 1 : 1,
      day_window: dayWindow,
      day_count: old && old.day_window === dayWindow ? old.day_count + 1 : 1,
    };
    memoryLimits.set(ipKey, row);
  }

  if (row.day_count > DAY_LIMIT) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil(((dayWindow + 1) * DAY_MS - now) / 1000)),
      reason: "day",
    };
  }
  if (row.minute_count > MINUTE_LIMIT) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil(((minuteWindow + 1) * MINUTE_MS - now) / 1000)),
      reason: "minute",
    };
  }
  return { allowed: true, retryAfter: 0, reason: "" };
}

async function handleChat(request, env, url) {
  if (request.method === "GET") {
    return json({
      available: Boolean(env.GROQ_API_KEY),
      model: env.GROQ_MODEL || DEFAULT_MODEL,
    });
  }

  if (request.method !== "POST") {
    return json({ error: "Metoda není povolená." }, 405, { allow: "GET, POST" });
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) {
    return json({ error: "Požadavek musí přijít z tohoto webu." }, 403);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json({ error: "Zpráva je příliš dlouhá." }, 413);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch (_) {
    return json({ error: "Neplatný požadavek." }, 400);
  }

  const messages = cleanMessages(body && body.messages);
  if (!messages) {
    return json({ error: "Neplatná zpráva." }, 400);
  }

  const apiKey = typeof env.GROQ_API_KEY === "string" ? env.GROQ_API_KEY.trim() : "";
  if (!apiKey) {
    return aiUnavailable(
      "AI chat teď není dostupný. Na serveru chybí klíč Groq. Zkus to později, nebo vlož vlastní klíč v nastavení."
    );
  }

  const ipKey = await clientKey(request);
  const limit = await checkRateLimit(env, ipKey);
  if (!limit.allowed) {
    return json(
      {
        error: "Zkus to za chvíli. Limit zpráv byl vyčerpán.",
        code: "rate_limited",
        limit: limit.reason,
      },
      429,
      { "retry-after": String(limit.retryAfter) }
    );
  }

  const model = env.GROQ_MODEL || DEFAULT_MODEL;
  let groqResponse;
  try {
    groqResponse = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        max_tokens: 1024,
        temperature: 0.6,
      }),
    });
  } catch (_) {
    return json({ error: "AI služba teď neodpovídá. Zkus to za chvíli." }, 502);
  }

  if (groqResponse.status === 429) {
    const retryAfter = groqResponse.headers.get("retry-after");
    return json(
      { error: "Zkus to za chvíli. Poskytovatel AI je momentálně vytížený.", code: "upstream_rate_limited" },
      429,
      retryAfter ? { "retry-after": retryAfter } : {}
    );
  }

  if (groqResponse.status === 401 || groqResponse.status === 403) {
    console.error("Groq rejected the server key.");
    return aiUnavailable(
      "AI chat teď není dostupný. Klíč Groq na serveru je neplatný. Majitel ho musí zkontrolovat.",
      "invalid_key"
    );
  }

  if (!groqResponse.ok) {
    console.error("Groq request failed with status", groqResponse.status);
    return json({ error: "AI služba teď neodpovídá. Zkus to za chvíli." }, 502);
  }

  let data;
  try {
    data = await groqResponse.json();
  } catch (_) {
    return json({ error: "AI služba vrátila odpověď, které nerozumím. Zkus to za chvíli." }, 502);
  }

  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || !reply.trim()) {
    return json({ error: "AI služba nevrátila žádný text. Zkus to za chvíli." }, 502);
  }

  return json({ reply: reply.trim(), model });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      try {
        return await handleChat(request, env, url);
      } catch (error) {
        console.error("Chat proxy error:", error && error.message ? error.message : "unknown");
        return json({ error: "AI chat teď není dostupný. Zkus to později." }, 500);
      }
    }

    if (url.pathname === "/video.html") {
      return new Response(videoPage, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }

    const body = VIDEOS.get(url.pathname);
    if (body) {
      const total = body.byteLength;
      const range = request.headers.get("range");

      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
        if (match) {
          let start = match[1] === "" ? NaN : Number(match[1]);
          let end = match[2] === "" ? NaN : Number(match[2]);
          if (Number.isNaN(start)) {
            start = Math.max(0, total - end);
            end = total - 1;
          } else if (Number.isNaN(end) || end >= total) {
            end = total - 1;
          }
          if (start <= end && start < total) {
            const chunk = body.slice(start, end + 1);
            return new Response(chunk, {
              status: 206,
              headers: {
                "content-type": "video/mp4",
                "content-length": String(chunk.byteLength),
                "content-range": `bytes ${start}-${end}/${total}`,
                "accept-ranges": "bytes",
                "cache-control": "public, max-age=3600",
              },
            });
          }
          return new Response(null, {
            status: 416,
            headers: { "content-range": `bytes */${total}` },
          });
        }
      }

      return new Response(body, {
        headers: {
          "content-type": "video/mp4",
          "content-length": String(total),
          "accept-ranges": "bytes",
          "cache-control": "public, max-age=3600",
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
