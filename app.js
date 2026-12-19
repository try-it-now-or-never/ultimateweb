/* ============================================================
   ultimateweb — app.js
   Čistý JavaScript, bez frameworku a bez build kroku.
   ============================================================ */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ---------------- localStorage pomocníci ---------------- */
const store = {
  get(key, fallback = null) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch (_) { /* plná paměť / soukromý režim */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch (_) { /* ignorovat */ }
  }
};

const K = {
  key: 'uw.apiKey',
  model: 'uw.model',
  chat: 'uw.chat',
  lang: 'uw.lang'
};

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const SHARED_CHAT_ENDPOINT = '/api/chat';
const DEFAULT_MODEL = 'llama-3.3-70b-versatile';
const SYSTEM_PROMPT = 'Jsi užitečný asistent na webu ultimateweb. Odpovídej česky, jasně a stručně.';

/* ---------------- obecné UI ---------------- */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ---------------- Záložky ---------------- */
const tabs = $$('.tab');
const panels = {
  home: $('#panel-home'),
  wiki: $('#panel-wiki'),
  search: $('#panel-search'),
  games: $('#panel-games'),
  news: $('#panel-news'),
  weather: $('#panel-weather'),
  pass: $('#panel-pass'),
  shop: $('#panel-shop'),
  chat: $('#panel-chat')
};
let currentTab = 'home';

function setTab(name) {
  tabs.forEach(tab => {
    const active = tab.dataset.tab === name;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  Object.entries(panels).forEach(([key, panel]) => {
    const active = key === name;
    panel.classList.toggle('is-active', active);
    panel.hidden = !active;
  });

  if (currentTab === 'games' && name !== 'games' && window.UltimateGames) {
    window.UltimateGames.stop();
  }
  if (name === 'games' && window.UltimateGames) {
    window.UltimateGames.show(activeGameId());
  }

  if (name === 'chat') {
    renderChat();
    requestAnimationFrame(() => {
      chatLog.scrollTop = chatLog.scrollHeight;
      $('#chat-input').focus({ preventScroll: true });
    });
  }
  if (name === 'wiki') {
    const input = $('#wiki-input');
    if (!input.value && !wikiState.articleTitle) input.focus({ preventScroll: true });
  }
  if (name === 'search') {
    $('#web-input').focus({ preventScroll: true });
  }
  if (name === 'news') {
    loadNews();
  }
  if (name === 'weather') {
    loadWeather();
  }
  if (name !== currentTab) awardTabVisit(name);
  currentTab = name;
}

tabs.forEach(tab => tab.addEventListener('click', () => setTab(tab.dataset.tab)));
$('.brand').addEventListener('click', event => {
  event.preventDefault();
  setTab('home');
});

$$('[data-nav]').forEach(button => {
  button.addEventListener('click', () => setTab(button.dataset.nav));
});

/* ============================================================
   SVĚTLÝ / TMAVÝ REŽIM
   ============================================================ */
const THEME_KEY = 'uw.theme';
const themeButton = $('#btn-theme');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  const light = theme === 'light';
  document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
  themeButton.setAttribute('aria-label', light ? 'Přepnout tmavý režim' : 'Přepnout světlý režim');
  themeButton.title = light ? 'Tmavý režim' : 'Světlý režim';
  if (themeMeta) themeMeta.setAttribute('content', light ? '#f5f7fd' : '#0e1117');
}

function initTheme() {
  applyTheme(store.get(THEME_KEY, 'light') === 'dark' ? 'dark' : 'light');
}

themeButton.addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  store.set(THEME_KEY, next);
  applyTheme(next);
});

/* ============================================================
   HLEDÁNÍ NA WEBU
   ============================================================ */
const webForm = $('#web-form');
const webInput = $('#web-input');
const webStatus = $('#web-status');

function openWebSearch(engine) {
  const query = webInput.value.trim();
  if (!query) {
    webStatus.hidden = false;
    webStatus.className = 'status status-error';
    webStatus.textContent = 'Zadejte hledaný výraz.';
    webInput.focus();
    return;
  }

  const encoded = encodeURIComponent(query);
  const urls = {
    google: `https://www.google.com/search?q=${encoded}`,
    bing: `https://www.bing.com/search?q=${encoded}`,
    ddg: `https://duckduckgo.com/?q=${encoded}`
  };
  const url = urls[engine] || urls.google;

  webStatus.hidden = true;
  const win = window.open(url, '_blank');
  if (win) {
    win.opener = null;
  } else {
    webStatus.hidden = false;
    webStatus.className = 'status status-error';
    webStatus.innerHTML = `Prohlížeč zablokoval nové okno. Povolte vyskakovací okna a zkuste to znovu. <a href="${url}" target="_blank" rel="noopener noreferrer">Otevřít odkaz ručně</a>`;
  }
}

webForm.addEventListener('submit', event => {
  event.preventDefault();
  openWebSearch('google');
});

$$('[data-engine]').forEach(button => {
  button.addEventListener('click', () => openWebSearch(button.dataset.engine));
});

const gameChips = $$('.game-chip');

function activeGameId() {
  const chip = gameChips.find(item => item.classList.contains('is-active'));
  return chip ? chip.dataset.gamePick : 'tycoon';
}

function setActiveGameChip(id) {
  gameChips.forEach(chip => {
    const active = chip.dataset.gamePick === id;
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-pressed', String(active));
  });
}

function gameIdFromHash() {
  const match = /^#hry\/([a-z0-9-]+)$/.exec(window.location.hash || '');
  if (!match) return null;
  const found = gameChips.find(chip => chip.dataset.gamePick === match[1]);
  return found ? match[1] : null;
}

function openGame(id) {
  setActiveGameChip(id);
  if (window.UltimateGames) window.UltimateGames.show(id);
}

gameChips.forEach(chip => {
  chip.addEventListener('click', () => {
    const id = chip.dataset.gamePick;
    openGame(id);
    if (window.location.hash !== '#hry/' + id) {
      try { window.location.hash = 'hry/' + id; } catch (_) { /* ignorovat */ }
    }
  });
});

window.addEventListener('hashchange', () => {
  const id = gameIdFromHash();
  if (!id) return;
  setTab('games');
  openGame(id);
});

/* ============================================================
   WIKIPEDIE
   ============================================================ */
const wikiState = {
  lang: store.get(K.lang, 'cs') === 'en' ? 'en' : 'cs',
  query: '',
  articleTitle: '',
  requestId: 0
};

const wikiForm = $('#wiki-form');
const wikiInput = $('#wiki-input');
const wikiLang = $('#wiki-lang');
const wikiStatus = $('#wiki-status');
const wikiResults = $('#wiki-results');
const articleEl = $('#wiki-article');
const articleTitleEl = $('#article-title');
const articleDescEl = $('#article-desc');
const articleImageEl = $('#article-image');
const articleBodyEl = $('#article-body');
const articleSourceEl = $('#article-source');
const articleSourceLinkEl = $('#article-source-link');

wikiLang.value = wikiState.lang;

function wikiApi(lang = wikiState.lang) {
  return `https://${lang}.wikipedia.org/w/api.php`;
}

function setWikiStatus(message, type = 'loading') {
  if (!message) {
    wikiStatus.hidden = true;
    wikiStatus.innerHTML = '';
    return;
  }
  wikiStatus.hidden = false;
  wikiStatus.className = 'status' + (type === 'error' ? ' status-error' : '');
  wikiStatus.innerHTML = type === 'loading'
    ? `<span class="status-spinner" aria-hidden="true"></span><span>${escapeHtml(message)}</span>`
    : `<span>${escapeHtml(message)}</span>`;
}

function setWikiLoading(loading) {
  const btn = $('#wiki-submit');
  btn.disabled = loading;
  btn.textContent = loading ? 'Hledám…' : 'Hledat';
}

function showResults(show) {
  wikiResults.hidden = !show;
}

/* ---- hledání ---- */
async function searchWiki(rawQuery) {
  const query = rawQuery.trim();
  wikiState.query = query;

  if (!query) {
    setWikiStatus('Zadejte hledaný výraz.', 'error');
    return;
  }

  const requestId = ++wikiState.requestId;
  showResults(false);
  articleEl.hidden = true;
  wikiState.articleTitle = '';
  setWikiLoading(true);
  setWikiStatus('Hledám na Wikipedii…');

  const params = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: query,
    srlimit: '20',
    srprop: 'snippet',
    format: 'json',
    origin: '*',
    utf8: '1'
  });

  try {
    const response = await fetch(`${wikiApi()}?${params.toString()}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (requestId !== wikiState.requestId) return;

    const results = data?.query?.search ?? [];
    wikiState.results = results;

    if (!results.length) {
      setWikiStatus(`Pro „${query}“ jsme nic nenašli. Zkuste jiný výraz nebo jiný jazyk.`, 'info');
      return;
    }

    setWikiStatus('');
    renderResults(results);
  } catch (error) {
    if (requestId !== wikiState.requestId) return;
    console.error('Wikipedia search failed:', error);
    setWikiStatus('Chyba sítě: výsledky se nepodařilo načíst. Zkontrolujte připojení k internetu a zkuste to znovu.', 'error');
  } finally {
    if (requestId === wikiState.requestId) setWikiLoading(false);
  }
}

function renderResults(results) {
  wikiResults.innerHTML = '';
  const fragment = document.createDocumentFragment();

  results.forEach(result => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'result';

    const title = document.createElement('div');
    title.className = 'result-title';
    title.textContent = result.title;

    const snippet = document.createElement('div');
    snippet.className = 'result-snippet';
    snippet.innerHTML = sanitizeSnippet(result.snippet || '');

    button.append(title, snippet);
    button.addEventListener('click', () => openArticle(result.title));
    fragment.appendChild(button);
  });

  wikiResults.appendChild(fragment);
  showResults(true);
}

/* Snippet z API obsahuje jen <span class="searchmatch">; vše ostatní odstraníme. */
function sanitizeSnippet(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('span').forEach(span => {
    const mark = doc.createElement('span');
    mark.className = 'searchmatch';
    mark.textContent = span.textContent;
    span.replaceWith(mark);
  });
  return doc.body.innerHTML.replace(/<(?!\/?span)[^>]*>/g, '');
}

/* ---- článek ---- */
async function openArticle(rawTitle, options = {}) {
  let title = String(rawTitle || '').replace(/_/g, ' ').trim();
  if (!title) return;

  const requestId = ++wikiState.requestId;
  wikiState.articleTitle = title;
  showResults(false);
  articleEl.hidden = true;
  setWikiStatus('Načítám článek…');

  if (!options.keepScroll) window.scrollTo({ top: 0, behavior: 'smooth' });

  const encoded = encodeURIComponent(title.replace(/ /g, '_'));

  const parseParams = new URLSearchParams({
    action: 'parse',
    page: title,
    prop: 'text|displaytitle',
    format: 'json',
    formatversion: '2',
    redirects: '1',
    disableeditsection: '1',
    origin: '*',
    utf8: '1'
  });

  try {
    const [parseSettled, summarySettled] = await Promise.allSettled([
      fetch(`${wikiApi()}?${parseParams.toString()}`).then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      fetch(`https://${wikiState.lang}.wikipedia.org/api/rest_v1/page/summary/${encoded}`, {
        headers: { Accept: 'application/json' }
      }).then(r => (r.ok ? r.json() : null))
    ]);

    if (requestId !== wikiState.requestId) return;

    if (parseSettled.status === 'rejected') {
      const reason = parseSettled.reason;
      console.error('Wikipedia parse failed:', reason);
      setWikiStatus('Článek se nepodařilo načíst. Zkontrolujte připojení k internetu a zkuste to znovu.', 'error');
      return;
    }

    const parseData = parseSettled.value;
    if (parseData?.error) {
      const info = parseData.error.info || '';
      setWikiStatus(`Článek se nepodařilo načíst${info ? ` (${info})` : ''}. Zkuste jiný výsledek.`, 'error');
      return;
    }

    const page = parseData?.parse;
    if (!page?.text) {
      setWikiStatus('Článek nemá žádný obsah. Zkuste jiný výsledek.', 'error');
      return;
    }

    const summary = summarySettled.status === 'fulfilled' ? summarySettled.value : null;
    wikiState.articleTitle = page.title || title;

    const image = summary?.originalimage?.source || summary?.thumbnail?.source || '';
    if (image) {
      articleImageEl.src = image.startsWith('//') ? `https:${image}` : image;
      articleImageEl.alt = summary?.description ? page.title : (page.title || title);
      articleImageEl.hidden = false;
    } else {
      articleImageEl.removeAttribute('src');
      articleImageEl.alt = '';
      articleImageEl.hidden = true;
    }

    articleTitleEl.textContent = page.title || title;
    const description = summary?.description || '';
    articleDescEl.textContent = description;
    articleDescEl.hidden = !description;

    const articleUrl = `https://${wikiState.lang}.wikipedia.org/wiki/${encodeURIComponent((page.title || title).replace(/ /g, '_'))}`;
    articleSourceEl.href = articleUrl;
    articleSourceLinkEl.href = articleUrl;

    articleBodyEl.innerHTML = sanitizeWikiHtml(page.text);
    articleEl.hidden = false;
    setWikiStatus('');
    setWikiLoading(false);
  } catch (error) {
    if (requestId !== wikiState.requestId) return;
    console.error('Wikipedia article failed:', error);
    setWikiStatus('Chyba sítě: článek se nepodařilo načíst. Zkontrolujte připojení k internetu.', 'error');
    setWikiLoading(false);
  }
}

/* ---- bezpečné vyčištění HTML z Wikipedie ---- */
const FORBIDDEN_TAGS = 'script,style,link,meta,base,iframe,frame,frameset,object,embed,form,input,button,textarea,select,option,svg,math,noscript,template,audio,video,canvas,source,track,map,area,applet,marquee';

function sanitizeWikiHtml(html) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');

  doc.querySelectorAll(FORBIDDEN_TAGS).forEach(el => el.remove());

  doc.querySelectorAll('*').forEach(el => {
    Array.from(el.attributes).forEach(attr => {
      const name = attr.name.toLowerCase();
      const value = attr.value;

      if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction' || name === 'action' || name === 'style') {
        el.removeAttribute(attr.name);
        return;
      }
      if ((name === 'href' || name === 'xlink:href' || name === 'src') &&
          /^\s*(javascript|vbscript|data):/i.test(value)) {
        el.removeAttribute(attr.name);
        return;
      }
      if (name === 'src' || name === 'poster') {
        if (value.startsWith('//')) el.setAttribute(attr.name, `https:${value}`);
        else if (!/^https?:\/\//i.test(value)) el.removeAttribute(attr.name);
      }
    });

    if (el.tagName === 'IMG') {
      el.loading = 'lazy';
      el.decoding = 'async';
      el.setAttribute('referrerpolicy', 'no-referrer');
      if (el.hasAttribute('srcset')) {
        const fixed = el.getAttribute('srcset').split(',').map(part => {
          const trimmed = part.trim();
          if (trimmed.startsWith('//')) return `https:${trimmed}`;
          return trimmed;
        }).join(', ');
        el.setAttribute('srcset', fixed);
      }
    }

    if (el.tagName === 'A') {
      const href = el.getAttribute('href');
      if (!href) return;
      if (href.startsWith('#')) {
        el.removeAttribute('target');
        return;
      }
      const title = wikiLinkTitle(href);
      if (title) {
        el.setAttribute('data-wiki-title', title);
        el.removeAttribute('target');
        el.removeAttribute('rel');
      } else {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    }
  });

  return doc.body.innerHTML;
}

/* Vrátí název článku, pokud odkaz směřuje na článek Wikipedie, jinak null. */
function wikiLinkTitle(href) {
  try {
    const base = `https://${wikiState.lang}.wikipedia.org/wiki/`;
    const url = new URL(href, base);
    if (!/(^|\.)wikipedia\.org$/i.test(url.hostname)) return null;

    if (url.pathname.startsWith('/wiki/')) {
      const title = decodeURIComponent(url.pathname.slice('/wiki/'.length)).replace(/_/g, ' ');
      if (!title || /^(Soubor|File|Speciální|Special|Nápověda|Help|Kategorie|Category|Šablona|Template|Portál|Portal|Wikipedie|Wikipedia):/i.test(title)) {
        return null;
      }
      return title;
    }
    if (url.pathname === '/w/index.php') {
      const title = url.searchParams.get('title');
      return title ? title.replace(/_/g, ' ') : null;
    }
    return null;
  } catch (_) {
    return null;
  }
}

/* kliknutí na odkaz uvnitř článku → načíst ve stejné aplikaci */
articleBodyEl.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link) return;

  const href = link.getAttribute('href');
  if (!href) return;

  if (href.startsWith('#')) {
    let target = null;
    try { target = articleBodyEl.querySelector(href); } catch (_) { /* neplatný selektor */ }
    if (!target) target = document.getElementById(href.slice(1));
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }

  const title = link.dataset.wikiTitle || wikiLinkTitle(href);
  if (title) {
    event.preventDefault();
    openArticle(title);
  }
});

$('#article-back').addEventListener('click', () => {
  wikiState.articleTitle = '';
  articleEl.hidden = true;
  const results = wikiState.results || [];
  if (results.length) {
    showResults(true);
    setWikiStatus('');
  } else {
    showResults(false);
    setWikiStatus('');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

wikiForm.addEventListener('submit', event => {
  event.preventDefault();
  searchWiki(wikiInput.value);
});

wikiLang.addEventListener('change', () => {
  wikiState.lang = wikiLang.value === 'en' ? 'en' : 'cs';
  store.set(K.lang, wikiState.lang);

  if (wikiState.articleTitle) {
    openArticle(wikiState.articleTitle, { keepScroll: true });
  } else if (wikiState.query) {
    searchWiki(wikiState.query);
  }
});

/* ============================================================
   AI CHAT
   ============================================================ */
const chatLog = $('#chat-log');
const chatForm = $('#chat-form');
const chatInput = $('#chat-input');
const chatSend = $('#chat-send');
const demoBanner = $('#demo-banner');
const liveBanner = $('#live-banner');
const liveDetail = $('#live-detail');

const chatState = {
  messages: loadChat(),
  busy: false,
  shared: { loading: true, available: false, model: '' }
};
let sharedStatusPromise = null;

function loadChat() {
  try {
    const parsed = JSON.parse(store.get(K.chat, '[]'));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(m => m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant'))
      .map(m => ({ role: m.role, content: m.content, error: Boolean(m.error) }))
      .slice(-200);
  } catch (_) {
    return [];
  }
}

function saveChat() {
  store.set(K.chat, JSON.stringify(chatState.messages.slice(-200)));
}

function getConfig() {
  return {
    key: store.get(K.key, '') || '',
    model: store.get(K.model, '') || DEFAULT_MODEL
  };
}

function hasKey() {
  return Boolean(getConfig().key);
}

function updateModeBanners() {
  const own = hasKey();
  const sharedReady = chatState.shared.available;
  demoBanner.hidden = own || sharedReady || chatState.shared.loading;
  liveBanner.hidden = !own && !sharedReady;

  if (own) {
    liveDetail.textContent = `Odpovědi poskytuje tvůj vlastní klíč Groq (model ${getConfig().model}). Klíč zůstává jen v tomto prohlížeči.`;
  } else if (sharedReady) {
    const model = chatState.shared.model ? ` (model ${chatState.shared.model})` : '';
    liveDetail.textContent = `Odpovědi poskytuje sdílený klíč Groq${model}.`;
  }
}

async function refreshSharedStatus() {
  try {
    const response = await fetch(SHARED_CHAT_ENDPOINT, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });
    if (!response.ok) throw new Error('bad status');
    const data = await response.json();
    chatState.shared = {
      loading: false,
      available: Boolean(data && data.available === true),
      model: data && typeof data.model === 'string' ? data.model : ''
    };
  } catch (_) {
    chatState.shared = { loading: false, available: false, model: '' };
  }
  updateModeBanners();
  renderChat();
}

function renderChat() {
  chatLog.innerHTML = '';

  if (!chatState.messages.length) {
    const empty = document.createElement('div');
    empty.className = 'chat-empty';
    if (hasKey()) {
      empty.innerHTML = '<strong>Začněte konverzaci</strong>Napište zprávu a stiskněte Enter. Odpovídá tvůj vlastní klíč Groq.';
    } else if (chatState.shared.available) {
      empty.innerHTML = '<strong>Zeptejte se na cokoli</strong>Napište zprávu a stiskněte Enter. Odpovídá sdílený klíč Groq.';
    } else {
      empty.innerHTML = '<strong>AI chat teď není dostupný</strong>Na serveru chybí klíč Groq. Zkus to později, nebo vlož vlastní klíč v nastavení.';
    }
    chatLog.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  chatState.messages.forEach(message => fragment.appendChild(createMessageEl(message)));
  chatLog.appendChild(fragment);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function createMessageEl(message) {
  const isUser = message.role === 'user';

  const wrapper = document.createElement('div');
  wrapper.className = `msg ${isUser ? 'user' : 'assistant'}`;

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = isUser ? 'Vy' : 'AI';

  const bubble = document.createElement('div');
  bubble.className = 'bubble' + (message.error ? ' error' : '');
  bubble.textContent = message.content;

  wrapper.append(avatar, bubble);
  return wrapper;
}

function showTyping() {
  const wrapper = document.createElement('div');
  wrapper.className = 'msg assistant';
  wrapper.id = 'typing-msg';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = 'AI';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  const typing = document.createElement('span');
  typing.className = 'typing';
  typing.setAttribute('aria-label', 'Asistent píše');
  typing.innerHTML = '<span></span><span></span><span></span>';
  bubble.appendChild(typing);

  wrapper.append(avatar, bubble);
  chatLog.appendChild(wrapper);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function hideTyping() {
  const typing = document.getElementById('typing-msg');
  if (typing) typing.remove();
}

function setChatBusy(busy) {
  chatState.busy = busy;
  chatSend.disabled = busy;
  chatInput.disabled = busy;
}

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text || chatState.busy) return;

  chatState.messages.push({ role: 'user', content: text });
  chatInput.value = '';
  autoResize();
  saveChat();
  renderChat();

  setChatBusy(true);
  showTyping();

  try {
    if (!hasKey() && chatState.shared.loading && sharedStatusPromise) {
      await sharedStatusPromise;
    }

    let reply;
    if (hasKey()) {
      reply = await callOwnKeyApi();
    } else if (!chatState.shared.available) {
      throw new Error('AI chat teď není dostupný. Na serveru chybí klíč Groq. Zkus to později, nebo vlož vlastní klíč v nastavení.');
    } else {
      reply = await callSharedChatApi();
    }
    chatState.messages.push({ role: 'assistant', content: reply });
    saveChat();
  } catch (error) {
    const message = error && typeof error.message === 'string' && error.message
      ? error.message
      : 'Zprávu se nepodařilo odeslat. Zkus to za chvíli.';
    chatState.messages.push({ role: 'assistant', content: message, error: true });
    saveChat();
  } finally {
    hideTyping();
    setChatBusy(false);
    renderChat();
    chatInput.focus({ preventScroll: true });
  }
}

function apiErrorText(status, detail = '') {
  if (status === 401 || status === 403) {
    return 'Vlastní klíč Groq je neplatný nebo nemá přístup k tomuto modelu. Zkontroluj ho v nastavení.';
  }
  if (status === 429) {
    return 'Zkus to za chvíli. Příliš mnoho požadavků nebo vyčerpaný limit.';
  }
  if (status === 404) {
    return 'Model Groq nebyl nalezen (404). Zkontroluj jeho název v nastavení.';
  }
  if (status === 400) {
    return `Groq odmítl požadavek (400). Zkontroluj název modelu.${detail ? ` ${detail}` : ''}`;
  }
  return `AI služba vrátila chybu ${status}.${detail ? ` ${detail}` : ''}`;
}

function chatHistory() {
  return chatState.messages
    .filter(message => !message.error)
    .slice(-20)
    .map(message => ({ role: message.role, content: message.content }));
}

/* Vlastní klíč: volá se přímo Groq, klíč neopustí prohlížeč směrem na náš server. */
async function callOwnKeyApi() {
  const config = getConfig();
  const payload = {
    model: config.model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...chatHistory()
    ],
    max_tokens: 1024,
    temperature: 0.6
  };

  let response;
  try {
    response = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.key}`
      },
      body: JSON.stringify(payload)
    });
  } catch (_) {
    throw new Error('Nepodařilo se připojit ke Groq. Zkontroluj připojení k internetu.');
  }

  if (!response.ok) {
    let detail = '';
    try {
      const data = await response.json();
      detail = data?.error?.message || '';
    } catch (_) { /* odpověď není JSON */ }
    throw new Error(apiErrorText(response.status, detail));
  }

  let data;
  try {
    data = await response.json();
  } catch (_) {
    throw new Error('Groq vrátil odpověď, které nerozumím. Zkus to znovu.');
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('Groq nevrátil žádný text. Zkus to znovu nebo zkontroluj název modelu.');
  }
  return content.trim();
}

/* Sdílený klíč: klíč je jen na serveru, prohlížeč posílá zprávy na /api/chat. */
async function callSharedChatApi() {
  let response;
  try {
    response = await fetch(SHARED_CHAT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: chatHistory() })
    });
  } catch (_) {
    throw new Error('Nepodařilo se připojit k serveru webu. Zkontroluj připojení k internetu a zkus to znovu.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch (_) { /* odpověď není JSON */ }

  if (!response.ok) {
    const serverMessage = data && typeof data.error === 'string' ? data.error : '';
    if (response.status === 503) {
      chatState.shared = { loading: false, available: false, model: chatState.shared.model };
      updateModeBanners();
      throw new Error(serverMessage || 'AI chat teď není dostupný. Na serveru chybí klíč Groq. Zkus to později.');
    }
    if (response.status === 429) {
      throw new Error(serverMessage || 'Zkus to za chvíli. Limit zpráv byl vyčerpán.');
    }
    throw new Error(serverMessage || `Server vrátil chybu ${response.status}. Zkus to za chvíli.`);
  }

  if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('Server nevrátil žádný text. Zkus to znovu.');
  }

  chatState.shared.available = true;
  if (typeof data.model === 'string' && data.model) chatState.shared.model = data.model;
  updateModeBanners();
  return data.reply.trim();
}

/* ---- formulář chatu ---- */
function autoResize() {
  chatInput.style.height = 'auto';
  chatInput.style.height = `${Math.min(chatInput.scrollHeight, 160)}px`;
}

chatForm.addEventListener('submit', event => {
  event.preventDefault();
  sendMessage();
});

chatInput.addEventListener('input', autoResize);
chatInput.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendMessage();
  }
});

$('#chat-clear').addEventListener('click', () => {
  if (!chatState.messages.length) return;
  if (!window.confirm('Smazat celou historii chatu? Tuto akci nelze vrátit.')) return;
  chatState.messages = [];
  saveChat();
  renderChat();
  chatInput.focus();
});

/* ============================================================
   NASTAVENÍ
   ============================================================ */
const settingsModal = $('#settings-modal');
const settingsForm = $('#settings-form');
const setKey = $('#set-key');
const setModel = $('#set-model');
const setShowKey = $('#set-show-key');
const settingsError = $('#settings-error');
const settingsModeNote = $('#settings-mode-note');
const testButton = $('#set-test');
const testResult = $('#test-result');

function currentModel() {
  return setModel.value.trim() || DEFAULT_MODEL;
}

function setTestResult(message, type = '') {
  testResult.textContent = message;
  testResult.className = 'test-result' + (type ? ` ${type}` : '');
}

function refreshSettingsModeNote() {
  settingsModeNote.textContent = hasKey()
    ? 'Používá se tvůj vlastní klíč Groq. Když ho smažeš, chat se vrátí ke sdílenému klíči.'
    : 'Bez vlastního klíče používá chat sdílený serverový klíč Groq.';
}

function openSettings() {
  renderAccentPicker();
  const config = getConfig();
  setKey.value = config.key;
  setModel.value = config.model;
  setKey.type = 'password';
  setShowKey.checked = false;
  settingsError.hidden = true;
  setTestResult('');
  refreshSettingsModeNote();
  settingsModal.hidden = false;
  document.body.style.overflow = 'hidden';
  $('.modal-box').scrollTop = 0;
}

function closeSettings() {
  settingsModal.hidden = true;
  document.body.style.overflow = '';
}

function showSettingsError(message) {
  settingsError.textContent = message;
  settingsError.hidden = false;
}

$('#btn-settings').addEventListener('click', openSettings);
$('#demo-open-settings').addEventListener('click', openSettings);
$('#settings-close').addEventListener('click', closeSettings);
$('[data-close-settings]').addEventListener('click', closeSettings);

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !settingsModal.hidden) closeSettings();
});

setShowKey.addEventListener('change', () => {
  setKey.type = setShowKey.checked ? 'text' : 'password';
});

testButton.addEventListener('click', async () => {
  if (testButton.disabled) return;

  const key = setKey.value.trim();
  const model = currentModel();

  if (!key) {
    setTestResult('Nejprve vložte svůj Groq klíč. Bez něj použijte sdílený chat tlačítkem Odeslat.', 'bad');
    setKey.focus();
    return;
  }
  if (/\s/.test(key)) {
    setTestResult('Klíč nesmí obsahovat mezery ani jiné bílé znaky.', 'bad');
    return;
  }
  if (/\s/.test(model)) {
    setTestResult('Název modelu nesmí obsahovat mezery.', 'bad');
    return;
  }

  testButton.disabled = true;
  testButton.textContent = 'Testuji…';
  setTestResult('Posílám krátký testovací dotaz přímo na Groq…', 'pending');

  try {
    const response = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'Odpověz jedním slovem: ahoj' }],
        max_tokens: 16,
        temperature: 0.2
      })
    });

    if (!response.ok) {
      let detail = '';
      try {
        const data = await response.json();
        detail = data?.error?.message || '';
      } catch (_) { /* není JSON */ }
      throw new Error(apiErrorText(response.status, detail));
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      throw new Error('Odpověď neobsahuje text. Zkontrolujte, zda model podporuje chat completions.');
    }
    const sample = content.trim().slice(0, 60);
    setTestResult(`Připojení funguje. Model odpověděl: „${sample || '(prázdná odpověď)'}“`, 'ok');
  } catch (error) {
    const message = error instanceof TypeError
      ? 'Nepodařilo se připojit ke Groq. Zkontrolujte internet.'
      : error.message;
    setTestResult(message, 'bad');
  } finally {
    testButton.disabled = false;
    testButton.textContent = 'Otestovat můj klíč';
  }
});

settingsForm.addEventListener('submit', event => {
  event.preventDefault();
  settingsError.hidden = true;

  const key = setKey.value.trim();
  const model = currentModel();

  if (/\s/.test(key)) {
    showSettingsError('Klíč nesmí obsahovat mezery ani jiné bílé znaky.');
    return;
  }
  if (/\s/.test(model)) {
    showSettingsError('Název modelu nesmí obsahovat mezery.');
    return;
  }

  if (key) store.set(K.key, key);
  else store.remove(K.key);
  store.set(K.model, model);

  updateModeBanners();
  renderChat();
  closeSettings();
});

$('#settings-forget').addEventListener('click', () => {
  store.remove(K.key);
  setKey.value = '';
  setKey.type = 'password';
  setShowKey.checked = false;
  settingsError.hidden = true;
  updateModeBanners();
  renderChat();
  refreshSettingsModeNote();
  setTestResult('Vlastní klíč byl smazán. Chat teď používá sdílený klíč přes server.', 'ok');
});

/* ============================================================
   ZPRÁVY
   ============================================================ */
const NEWS_LIMIT = 8;
const NEWS_RELOAD_AFTER = 5 * 60 * 1000;
const RSS2JSON_API = 'https://api.rss2json.com/v1/api.json';

const NEWS_SECTIONS = [
  {
    id: 'cz',
    name: 'Česko',
    list: $('#news-cz'),
    status: $('#news-cz-status'),
    sources: [
      { name: 'iRozhlas', url: 'https://www.irozhlas.cz/rss/irozhlas' },
      { name: 'ČT24', url: 'https://ct24.ceskatelevize.cz/rss/hlavni-zpravy' }
    ]
  },
  {
    id: 'world',
    name: 'Svět',
    list: $('#news-world'),
    status: $('#news-world-status'),
    sources: [
      { name: 'BBC News', url: 'http://feeds.bbci.co.uk/news/world/rss.xml' },
      { name: 'ČT24', url: 'https://ct24.ceskatelevize.cz/rss/svet' }
    ]
  }
];

const newsState = { loading: false, loadedAt: 0 };
const newsStatusEl = $('#news-status');
const newsRefreshBtn = $('#news-refresh');

function setNewsStatus(message, type = '') {
  if (!message) {
    newsStatusEl.hidden = true;
    newsStatusEl.textContent = '';
    return;
  }
  newsStatusEl.hidden = false;
  newsStatusEl.className = 'status' + (type === 'error' ? ' status-error' : '');
  newsStatusEl.textContent = message;
}

function stripNewsHtml(html) {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(String(html), 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  } catch (_) {
    return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

function shortenNewsText(text, max = 170) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).replace(/[,;:.\s]+$/, '')}…`;
}

function parseNewsDate(raw) {
  if (!raw) return null;
  const value = String(raw).trim();
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : value.replace(' ', 'T') + 'Z';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

function newsTimeLabel(date) {
  if (!date) return '';
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'právě teď';
  if (minutes < 60) return `před ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `před ${hours} h`;
  return date.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });
}

async function fetchNewsSource(source) {
  const url = `${RSS2JSON_API}?rss_url=${encodeURIComponent(source.url)}&count=${NEWS_LIMIT}&_=${Date.now()}`;
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (data.status && data.status !== 'ok') throw new Error(data.message || 'RSS se nepodařilo přečíst');
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) throw new Error('kanál nevrátil žádné zprávy');

  return items.map(item => ({
    title: stripNewsHtml(item.title || ''),
    description: shortenNewsText(stripNewsHtml(item.description || item.content || '')),
    link: item.link || '',
    source: source.name,
    date: parseNewsDate(item.pubDate)
  })).filter(item => item.title && /^https?:\/\//i.test(item.link));
}

function renderNewsCard(item) {
  const card = document.createElement('article');
  const link = document.createElement('a');
  link.className = 'news-card';
  link.href = item.link;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const title = document.createElement('h3');
  title.className = 'news-title';
  title.textContent = item.title;

  const desc = document.createElement('p');
  desc.className = 'news-desc';
  desc.textContent = item.description || 'Přečtěte si celou zprávu na původním webu.';

  const meta = document.createElement('div');
  meta.className = 'news-meta';

  const source = document.createElement('span');
  source.className = 'news-source';
  source.textContent = item.source;

  const time = document.createElement('time');
  time.className = 'news-time';
  time.textContent = newsTimeLabel(item.date);
  if (item.date) {
    time.dateTime = item.date.toISOString();
    time.title = item.date.toLocaleString('cs-CZ');
  }

  meta.append(source, time);
  link.append(title, desc, meta);
  card.appendChild(link);
  return card;
}

function renderNewsSection(section, items, failedSources) {
  if (items.length) {
    const fragment = document.createDocumentFragment();
    items.forEach(item => fragment.appendChild(renderNewsCard(item)));
    section.list.replaceChildren(fragment);
  }

  if (failedSources.length && !items.length) {
    section.status.hidden = false;
    section.status.textContent = `Zprávy se nepodařilo načíst (${failedSources.join(', ')}). Zkontrolujte připojení k internetu.`;
  } else if (failedSources.length) {
    section.status.hidden = false;
    section.status.textContent = `Nepodařilo se načíst: ${failedSources.join(', ')}. Ostatní zdroje jsou zobrazené.`;
  } else if (!section.list.children.length) {
    section.status.hidden = false;
    section.status.textContent = 'Zatím tu nejsou žádné zprávy.';
  } else {
    section.status.hidden = true;
    section.status.textContent = '';
  }
}

async function loadNews(force = false) {
  if (newsState.loading) return;
  if (!force && newsState.loadedAt && Date.now() - newsState.loadedAt < NEWS_RELOAD_AFTER) return;

  newsState.loading = true;
  newsRefreshBtn.disabled = true;
  setNewsStatus('Načítám zprávy…');

  try {
    const results = await Promise.all(NEWS_SECTIONS.map(section =>
      Promise.allSettled(section.sources.map(fetchNewsSource))
    ));

    let loadedCount = 0;

    results.forEach((sourceResults, index) => {
      const section = NEWS_SECTIONS[index];
      const items = [];
      const failed = [];

      sourceResults.forEach((result, i) => {
        if (result.status === 'fulfilled') {
          items.push(...result.value.slice(0, Math.ceil(NEWS_LIMIT / section.sources.length)));
          loadedCount += 1;
        } else {
          failed.push(section.sources[i].name);
        }
      });

      items.sort((a, b) => (b.date ? b.date.getTime() : 0) - (a.date ? a.date.getTime() : 0));
      renderNewsSection(section, items.slice(0, NEWS_LIMIT), failed);
    });

    if (loadedCount) {
      newsState.loadedAt = Date.now();
      setNewsStatus('');
    } else {
      setNewsStatus('Zprávy se nepodařilo načíst. Zkontrolujte připojení k internetu a zkuste to znovu.', 'error');
    }
  } finally {
    newsState.loading = false;
    newsRefreshBtn.disabled = false;
  }
}

newsRefreshBtn.addEventListener('click', () => loadNews(true));

/* ============================================================
   POČASÍ (Open-Meteo, bez API klíče)
   ============================================================ */
const WEATHER_FALLBACK = { lat: 50.08, lon: 14.44, name: 'Praha' };
const WEATHER_RELOAD_AFTER = 10 * 60 * 1000;

const WEATHER_CODES = {
  0: 'Jasno',
  1: 'Skoro jasno',
  2: 'Polojasno',
  3: 'Zataženo',
  45: 'Mlha',
  48: 'Mlha s jinovatkou',
  51: 'Slabé mrholení',
  53: 'Mrholení',
  55: 'Silné mrholení',
  56: 'Mrznoucí mrholení',
  57: 'Silné mrznoucí mrholení',
  61: 'Slabý déšť',
  63: 'Déšť',
  65: 'Silný déšť',
  66: 'Mrznoucí déšť',
  67: 'Silný mrznoucí déšť',
  71: 'Slabé sněžení',
  73: 'Sněžení',
  75: 'Silné sněžení',
  77: 'Sněhové krupky',
  80: 'Slabé přeháňky',
  81: 'Přeháňky',
  82: 'Silné přeháňky',
  85: 'Sněhové přeháňky',
  86: 'Silné sněhové přeháňky',
  95: 'Bouřka',
  96: 'Bouřka s kroupami',
  99: 'Silná bouřka s kroupami'
};

const weatherState = { loading: false, loadedAt: 0 };
const CITY_KEY = 'uw.city';

function loadSavedCity() {
  try {
    const raw = JSON.parse(store.get(CITY_KEY, 'null'));
    if (!raw || typeof raw !== 'object') return null;
    const lat = Number(raw.lat);
    const lon = Number(raw.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    return {
      name: typeof raw.name === 'string' && raw.name ? raw.name : 'Vybrané město',
      country: typeof raw.country === 'string' ? raw.country : '',
      admin1: typeof raw.admin1 === 'string' ? raw.admin1 : '',
      lat,
      lon
    };
  } catch (_) {
    return null;
  }
}

const weatherCity = { saved: loadSavedCity(), searchId: 0, timer: 0 };
const cityLabel = $('#weather-city');
const cityPicker = $('#weather-picker');
const cityInput = $('#weather-city-input');
const cityResults = $('#weather-city-results');
const cityStatus = $('#weather-city-status');
const cityChangeBtn = $('#weather-city-change');
const weatherStatus = $('#weather-status');
const weatherRefreshBtn = $('#weather-refresh');
const weatherCard = $('#weather-card');
const weatherForecast = $('#weather-forecast');

function setWeatherStatus(message, type = '') {
  if (!message) {
    weatherStatus.hidden = true;
    weatherStatus.textContent = '';
    return;
  }
  weatherStatus.hidden = false;
  weatherStatus.className = 'status' + (type === 'error' ? ' status-error' : '');
  weatherStatus.textContent = message;
}

function weatherLabel(code) {
  if (Object.prototype.hasOwnProperty.call(WEATHER_CODES, code)) return WEATHER_CODES[code];
  return 'Počasí bez popisu';
}

function getWeatherPosition() {
  return new Promise(resolve => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    let finished = false;
    const finish = value => {
      if (finished) return;
      finished = true;
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 9000);
    navigator.geolocation.getCurrentPosition(
      position => {
        clearTimeout(timer);
        finish({ lat: position.coords.latitude, lon: position.coords.longitude });
      },
      () => {
        clearTimeout(timer);
        finish(null);
      },
      { timeout: 9000, maximumAge: 10 * 60 * 1000, enableHighAccuracy: false }
    );
  });
}

function weatherDayLabel(dateText) {
  const date = new Date(`${dateText}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateText;
  const days = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];
  return `${days[date.getDay()]} ${date.getDate()}. ${date.getMonth() + 1}.`;
}

function renderWeatherForecast(daily) {
  weatherForecast.innerHTML = '';
  const times = Array.isArray(daily?.time) ? daily.time : [];
  const fragment = document.createDocumentFragment();

  times.slice(1, 4).forEach((time, index) => {
    const i = index + 1;
    const max = daily.temperature_2m_max?.[i];
    const min = daily.temperature_2m_min?.[i];
    if (typeof max !== 'number' || typeof min !== 'number') return;

    const day = document.createElement('div');
    day.className = 'weather-day';

    const name = document.createElement('span');
    name.className = 'weather-day-name';
    name.textContent = weatherDayLabel(time);

    const temps = document.createElement('strong');
    temps.className = 'weather-day-temps';
    temps.innerHTML = `${Math.round(max)}° <span>${Math.round(min)}°</span>`;

    const desc = document.createElement('span');
    desc.className = 'weather-day-desc';
    desc.textContent = weatherLabel(daily.weather_code?.[i]);

    day.append(name, temps, desc);
    fragment.appendChild(day);
  });

  weatherForecast.appendChild(fragment);
}

async function loadWeather(force = false) {
  if (weatherState.loading) return;
  if (!force && weatherState.loadedAt && Date.now() - weatherState.loadedAt < WEATHER_RELOAD_AFTER) return;

  weatherState.loading = true;
  weatherRefreshBtn.disabled = true;
  setWeatherStatus('Načítám počasí…');

  try {
    let lat;
    let lon;
    let place;

    if (weatherCity.saved) {
      lat = weatherCity.saved.lat;
      lon = weatherCity.saved.lon;
      const area = [weatherCity.saved.country, weatherCity.saved.admin1].filter(Boolean).join(' · ');
      place = area || 'Vybrané město';
    } else {
      const position = await getWeatherPosition();
      lat = position ? position.lat : WEATHER_FALLBACK.lat;
      lon = position ? position.lon : WEATHER_FALLBACK.lon;
      place = position ? 'Vaše poloha z prohlížeče' : 'Poloha není dostupná – ukazuji Prahu';
    }

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
      daily: 'temperature_2m_max,temperature_2m_min,weather_code',
      timezone: 'auto',
      forecast_days: '4'
    });

    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    const current = data?.current;
    if (!current || typeof current.temperature_2m !== 'number') {
      throw new Error('odpověď neobsahuje aktuální teplotu');
    }

    const code = Number(current.weather_code);
    $('#weather-temp').textContent = `${Math.round(current.temperature_2m)}°`;
    $('#weather-desc').textContent = weatherLabel(code);
    $('#weather-place').textContent = place;
    $('#weather-feels').textContent = `${Math.round(current.apparent_temperature)} °C`;
    $('#weather-humidity').textContent = `${Math.round(current.relative_humidity_2m)} %`;
    $('#weather-wind').textContent = `${Math.round(current.wind_speed_10m)} km/h`;

    renderWeatherForecast(data.daily);
    weatherCard.hidden = false;
    weatherState.loadedAt = Date.now();
    setWeatherStatus('');
  } catch (error) {
    console.error('Weather load failed:', error);
    const ok = weatherCard.hidden;
    if (ok) {
      setWeatherStatus('Počasí se nepodařilo načíst. Zkontrolujte připojení k internetu a zkuste to znovu.', 'error');
    } else {
      setWeatherStatus('Aktuální údaje se nepodařilo obnovit. Zobrazená data mohou být starší.', 'error');
    }
  } finally {
    weatherState.loading = false;
    weatherRefreshBtn.disabled = false;
  }
}

weatherRefreshBtn.addEventListener('click', () => loadWeather(true));

/* ---- výběr města ---- */
const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';

function cityTitle(city) {
  return city ? `${city.name}${city.country ? `, ${city.country}` : ''}` : 'Moje poloha';
}

function renderCityBar() {
  if (cityLabel) cityLabel.textContent = cityTitle(weatherCity.saved);
}

function setCityStatus(message, type = '') {
  if (!message) {
    cityStatus.hidden = true;
    cityStatus.textContent = '';
    return;
  }
  cityStatus.hidden = false;
  cityStatus.className = 'status' + (type === 'error' ? ' status-error' : '');
  cityStatus.textContent = message;
}

function setCityPicker(open) {
  cityPicker.hidden = !open;
  cityChangeBtn.setAttribute('aria-expanded', String(open));
  cityChangeBtn.textContent = open ? 'Zavřít hledání' : 'Změnit město';
  if (open) {
    cityInput.focus({ preventScroll: true });
    searchCities(cityInput.value);
  } else {
    cityInput.value = '';
    cityResults.innerHTML = '';
    setCityStatus('');
  }
}

function renderCityResults(results) {
  cityResults.innerHTML = '';
  const fragment = document.createDocumentFragment();

  results.forEach(item => {
    if (!item || typeof item.name !== 'string') return;
    const lat = Number(item.latitude);
    const lon = Number(item.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'weather-result';

    const name = document.createElement('strong');
    name.textContent = item.name;

    const detail = document.createElement('span');
    const parts = [];
    if (item.country) parts.push(item.country);
    if (item.admin1 && item.admin1 !== item.name) parts.push(`(${item.admin1})`);
    detail.textContent = parts.join(' ');
    detail.hidden = !parts.length;

    button.append(name, detail);
    button.addEventListener('click', () => chooseCity(item));
    fragment.appendChild(button);
  });

  cityResults.appendChild(fragment);
}

async function searchCities(rawQuery) {
  const query = String(rawQuery || '').trim();
  const requestId = ++weatherCity.searchId;

  if (query.length < 2) {
    cityResults.innerHTML = '';
    setCityStatus('');
    return;
  }

  setCityStatus('Hledám město…');
  try {
    const params = new URLSearchParams({ name: query, count: '8', language: 'cs', format: 'json' });
    const response = await fetch(`${GEOCODING_API}?${params.toString()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (requestId !== weatherCity.searchId) return;

    const results = Array.isArray(data?.results) ? data.results : [];
    renderCityResults(results);
    setCityStatus(results.length ? '' : `Město „${query}“ jsme nenašli. Zkuste jiný název.`, results.length ? '' : 'error');
  } catch (error) {
    if (requestId !== weatherCity.searchId) return;
    console.error('City search failed:', error);
    cityResults.innerHTML = '';
    setCityStatus('Hledání města se nepodařilo. Zkontrolujte připojení k internetu.', 'error');
  }
}

function chooseCity(result) {
  const city = {
    name: result.name,
    country: result.country || '',
    admin1: result.admin1 || '',
    lat: Number(result.latitude),
    lon: Number(result.longitude)
  };
  weatherCity.saved = city;
  store.set(CITY_KEY, JSON.stringify(city));
  renderCityBar();
  setCityPicker(false);
  weatherState.loadedAt = 0;
  loadWeather(true);
}

cityChangeBtn.addEventListener('click', () => setCityPicker(cityPicker.hidden));

$('#weather-locate').addEventListener('click', () => {
  weatherCity.saved = null;
  store.remove(CITY_KEY);
  renderCityBar();
  setCityPicker(false);
  weatherState.loadedAt = 0;
  loadWeather(true);
});

cityInput.addEventListener('input', () => {
  clearTimeout(weatherCity.timer);
  weatherCity.timer = setTimeout(() => searchCities(cityInput.value), 320);
});

cityInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    clearTimeout(weatherCity.timer);
    searchCities(cityInput.value);
  }
  if (event.key === 'Escape') setCityPicker(false);
});

/* ============================================================
   XP SYSTÉM A OBCHOD
   ============================================================ */
const XP_KEY = 'uw.xp';
const ACCENT_KEY = 'uw.accent';
const XP_PER_MINUTE = 5;

const ACCENTS = [
  { id: 'purple', name: 'Fialová', price: 0 },
  { id: 'pink', name: 'Růžová', price: 120 },
  { id: 'blue', name: 'Modrá', price: 120 },
  { id: 'green', name: 'Zelená', price: 120 },
  { id: 'turquoise', name: 'Tyrkysová', price: 100 },
  { id: 'orange', name: 'Oranžová', price: 100 }
];

const BADGES = [
  { id: 'badge-novacek', label: 'Nováček', price: 150 },
  { id: 'badge-hrac', label: 'Hráč', price: 180 },
  { id: 'badge-legenda', label: 'Legenda', price: 400 },
  { id: 'badge-sova', label: 'Noční sova', price: 150 },
  { id: 'badge-sachista', label: 'Šachista', price: 180 },
  { id: 'badge-zpravy', label: 'Lovec zpráv', price: 200 },
  { id: 'badge-pocasi', label: 'Počasník', price: 220 },
  { id: 'badge-video', label: 'Video fanoušek', price: 250 }
];

const FRAMES = [
  { id: 'frame-gold', name: 'Zlatý rámeček', price: 300 },
  { id: 'frame-rainbow', name: 'Duhový rámeček', price: 400 },
  { id: 'frame-flame', name: 'Plamenný rámeček', price: 500 }
];

function todayKey() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function xpDefaults() {
  return {
    level: 1, xp: 0, total: 0, activeSec: 0, acc: 0,
    day: '', tabs: [], gameDay: '', games: [],
    owned: [], badge: '', frame: '', coins: 0, claimed: [],
    name: '', effectOn: false, soundOn: false
  };
}

function loadXpState() {
  const base = xpDefaults();
  let raw = null;
  try { raw = JSON.parse(store.get(XP_KEY, 'null')); } catch (_) { raw = null; }
  if (!raw || typeof raw !== 'object') return base;

  const num = (value, fallback = 0) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  const strings = value => (Array.isArray(value) ? value.filter(item => typeof item === 'string') : []);

  return {
    level: Math.max(1, Math.floor(num(raw.level, 1)) || 1),
    xp: Math.floor(num(raw.xp)),
    total: Math.floor(num(raw.total)),
    activeSec: Math.floor(num(raw.activeSec)),
    acc: Math.min(59, Math.floor(num(raw.acc))),
    day: typeof raw.day === 'string' ? raw.day : '',
    tabs: strings(raw.tabs),
    gameDay: typeof raw.gameDay === 'string' ? raw.gameDay : '',
    games: strings(raw.games),
    owned: strings(raw.owned),
    badge: typeof raw.badge === 'string' ? raw.badge : '',
    frame: typeof raw.frame === 'string' ? raw.frame : '',
    coins: Math.floor(num(raw.coins)),
    claimed: strings(raw.claimed),
    name: (typeof raw.name === 'string' ? raw.name : '').replace(/\s+/g, ' ').trim().slice(0, 16),
    effectOn: raw.effectOn === true,
    soundOn: raw.soundOn === true
  };
}

const xpState = loadXpState();

function saveXp() {
  store.set(XP_KEY, JSON.stringify(xpState));
}

/* Jméno v Passu. Vlastní přezdívka platí jen po zakoupení položky name-custom. */
function playerName() {
  if (xpState.owned.includes('name-custom') && xpState.name) return xpState.name;
  return 'Hráč';
}

/* 1. úroveň = 50 XP, každá další +50 XP. */
function levelNeed(level = xpState.level) {
  return 50 + (level - 1) * 50;
}

/* Poškozená nebo ručně upravená data srovná do platných úrovní. */
function normalizeXp() {
  let guard = 0;
  while (xpState.xp >= levelNeed() && guard < 100) {
    xpState.xp -= levelNeed();
    xpState.level += 1;
    guard += 1;
  }
  if (guard) saveXp();
}

function toast(message, type = '') {
  const host = $('#toasts');
  if (!host) return;
  while (host.children.length >= 3) host.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ` toast-${type}` : '');
  el.textContent = message;
  host.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 260);
  }, 4200);
}

function renderXp() {
  const need = levelNeed();
  const levelEl = $('#xp-level');
  const badgeEl = $('#xp-badge');
  const track = $('#xp-track');
  const fill = $('#xp-fill');
  if (!levelEl || !badgeEl || !track || !fill) return;

  levelEl.textContent = `Lv ${xpState.level}`;
  const badge = BADGES.find(item => item.id === xpState.badge);
  badgeEl.hidden = !badge;
  badgeEl.textContent = badge ? badge.label : '';

  fill.style.width = `${Math.min(100, Math.round((xpState.xp / need) * 100))}%`;
  track.setAttribute('aria-valuenow', String(xpState.xp));
  track.setAttribute('aria-valuemax', String(need));

  $('#xp-text').textContent = `${xpState.xp} / ${need} XP`;
  $('#xp-total').textContent = `Celkem ${xpState.total} XP`;
  renderPassSummary();
  const balance = $('#shop-balance');
  if (balance) balance.textContent = `${xpState.coins} mincí`;
  renderShop();
  renderPass();
}

function spendCoins(amount) {
  if (xpState.coins < amount) {
    toast(`Nemáte dost mincí. Chybí ${amount - xpState.coins} mincí.`, 'error');
    return false;
  }
  xpState.coins -= amount;
  saveXp();
  renderXp();
  return true;
}

function addXp(amount, options = {}) {
  if (!amount) return;
  xpState.xp += amount;
  xpState.total += amount;

  let leveled = 0;
  while (xpState.xp >= levelNeed() && leveled < 50) {
    xpState.xp -= levelNeed();
    xpState.level += 1;
    leveled += 1;
  }

  saveXp();
  renderXp();

  if (leveled) {
    toast(`Nová úroveň ${xpState.level}!`, 'success');
  } else if (!options.silent) {
    toast(`+${amount} XP`, 'success');
  }
}



function grantDailyReward() {
  const today = todayKey();
  if (xpState.day === today) return;
  xpState.day = today;
  addXp(5, { silent: true });
  toast('Denní odměna: +5 XP', 'success');
}

function awardTabVisit(name) {
  if (!name || xpState.tabs.includes(name)) return;
  xpState.tabs.push(name);
  addXp(2, { silent: true });
}

function awardGamePlay(id) {
  if (!id) return;
  const today = todayKey();
  if (xpState.gameDay !== today) {
    xpState.gameDay = today;
    xpState.games = [];
  }
  if (xpState.games.includes(id)) return;
  xpState.games.push(id);
  addXp(8, { silent: true });
  toast('Odehráno: +8 XP', 'success');
}

$$('.game-card').forEach(card => {
  card.addEventListener('pointerdown', () => awardGamePlay(card.dataset.game), { passive: true });
});

/* ---- čas na webu: 5 XP za každou celou aktivní minutu ---- */
let xpSavedAt = 0;
const IDLE_LIMIT_MS = 60000;
let lastActivityAt = Date.now();

function isPageActive() {
  const focused = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
  return !document.hidden && focused;
}

function isIdle() {
  return Date.now() - lastActivityAt > IDLE_LIMIT_MS;
}

['mousemove', 'pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'].forEach(name => {
  window.addEventListener(name, () => { lastActivityAt = Date.now(); }, { passive: true });
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) lastActivityAt = Date.now();
});

setInterval(() => {
  if (!isPageActive() || isIdle()) return;
  xpState.acc += 1;
  if (xpState.acc >= 60) {
    xpState.acc -= 60;
    xpState.activeSec += 60;
    addXp(XP_PER_MINUTE, { silent: true });
  }
  if (Date.now() - xpSavedAt > 5000) {
    xpSavedAt = Date.now();
    saveXp();
  }
}, 1000);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveXp();
});
window.addEventListener('pagehide', saveXp);

/* ---- barvy zvýraznění ---- */
const accentPicker = $('#accent-picker');

function accentOwned(id) {
  return id === 'purple' || xpState.owned.includes(`theme-${id}`);
}

function applyAccent(id) {
  const valid = ACCENTS.some(item => item.id === id) && accentOwned(id) ? id : 'purple';
  document.documentElement.setAttribute('data-accent', valid);
  return valid;
}

function initAccent() {
  const saved = store.get(ACCENT_KEY, 'purple');
  const applied = applyAccent(saved);
  if (saved !== applied) store.set(ACCENT_KEY, applied);
}

function setAccent(id) {
  if (!accentOwned(id)) return;
  store.set(ACCENT_KEY, id);
  applyAccent(id);
  renderAccentPicker();
  const accent = ACCENTS.find(item => item.id === id);
  if (accent) toast(`Barva zvýraznění: ${accent.name}`, 'success');
}

function renderAccentPicker() {
  if (!accentPicker) return;
  accentPicker.innerHTML = '';
  const current = document.documentElement.getAttribute('data-accent') || 'purple';

  ACCENTS.forEach(accent => {
    const owned = accentOwned(accent.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'accent-swatch' + (accent.id === current ? ' is-active' : '');
    button.disabled = !owned;
    button.title = owned ? accent.name : `${accent.name} – odemknete v Obchodě`;

    const dot = document.createElement('span');
    dot.className = `accent-dot accent-${accent.id}`;
    dot.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.textContent = accent.name;

    button.append(dot, label);
    if (!owned) {
      const lock = document.createElement('span');
      lock.className = 'accent-lock';
      lock.textContent = 'Zamčeno';
      button.appendChild(lock);
    }

    button.addEventListener('click', () => {
      if (!accentOwned(accent.id)) {
        toast('Tuto barvu nejdřív odemkněte v Obchodě.', 'error');
        return;
      }
      setAccent(accent.id);
    });

    accentPicker.appendChild(button);
  });
}

/* ---- Pass: odměny za úrovně ---- */
const PASS_MAX = 30;
const PASS_BADGES = { 5: 'badge-novacek', 15: 'badge-hrac', 30: 'badge-legenda' };
const passList = $('#pass-list');

const PASS_ICONS = {
  coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h5M9.5 14h5"/></svg>',
  medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="5"/><path d="M8 3h8l-2 5h-4L8 3Z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
};

/* Odměna zdarma pro každou úroveň passu. */
function passReward(level) {
  const badgeId = PASS_BADGES[level];
  if (badgeId) {
    const badge = BADGES.find(item => item.id === badgeId);
    return { kind: 'badge', badge: badgeId, label: `Odznak ${badge ? badge.label : ''}`.trim() };
  }
  const coins = 10 + level * 2;
  return { kind: 'coins', amount: coins, label: `${coins} mincí` };
}

function passClaimed(level) {
  return xpState.claimed.includes(`pass-${level}`);
}

function renderPassSummary() {
  const levelEl = $('#pass-level');
  if (!levelEl) return;
  const need = levelNeed();
  levelEl.textContent = `Úroveň ${xpState.level}`;
  $('#pass-xp').textContent = `${xpState.xp} / ${need} XP`;
  $('#pass-coins').textContent = `${xpState.coins} mincí`;
  const card = $('#player-card');
  if (card) {
    const frame = FRAMES.find(item => item.id === xpState.frame && xpState.owned.includes(item.id));
    card.className = 'player-card' + (frame ? ` ${frame.id}` : '');
    const displayName = playerName();
    const avatar = $('#player-avatar');
    if (avatar) avatar.textContent = displayName.charAt(0).toUpperCase();
    const nameEl = $('#player-name');
    if (nameEl) nameEl.textContent = displayName;
    const badgeEl = $('#player-badge');
    if (badgeEl) {
      const badge = BADGES.find(item => item.id === xpState.badge);
      badgeEl.hidden = !badge;
      badgeEl.textContent = badge ? badge.label : '';
    }
    const levelEl = $('#player-level');
    if (levelEl) levelEl.textContent = `Úroveň ${xpState.level}`;
  }
  const fill = $('#pass-fill');
  if (fill) fill.style.width = `${Math.min(100, Math.round((xpState.xp / need) * 100))}%`;
  const track = $('#pass-track');
  if (track) {
    track.setAttribute('aria-valuenow', String(xpState.xp));
    track.setAttribute('aria-valuemax', String(need));
  }
  const next = xpState.level + 1;
  let pending = 0;
  for (let level = 1; level <= Math.min(PASS_MAX, xpState.level); level += 1) {
    if (!passClaimed(level)) { pending = level; break; }
  }
  let text;
  if (xpState.level >= PASS_MAX) {
    text = 'Máte nejvyšší úroveň passu.';
  } else {
    text = `Do další úrovně chybí ${need - xpState.xp} XP. Odměna na úrovni ${next}.`;
  }
  if (pending) text += ` Na úrovni ${pending} čeká odměna k vyzvednutí.`;
  $('#pass-next').textContent = text;
}

function renderPass() {
  if (!passList) return;
  passList.innerHTML = '';
  const fragment = document.createDocumentFragment();
  for (let level = 1; level <= PASS_MAX; level += 1) {
    fragment.appendChild(renderPassRow(level));
  }
  passList.appendChild(fragment);
}

function renderPassRow(level) {
  const reward = passReward(level);
  const reached = xpState.level >= level;
  const claimed = passClaimed(level);

  const row = document.createElement('article');
  row.className = 'pass-row' + (reached ? ' is-reached' : '') + (claimed ? ' is-claimed' : '');
  row.id = `pass-row-${level}`;

  const head = document.createElement('div');
  head.className = 'pass-row-head';

  const badge = document.createElement('span');
  badge.className = 'pass-level';
  badge.textContent = `Úroveň ${level}`;

  head.append(badge);
  if (!reached) {
    const lock = document.createElement('span');
    lock.className = 'pass-lock';
    lock.innerHTML = PASS_ICONS.lock;
    lock.setAttribute('title', `Odemkne se na úrovni ${level}`);
    head.appendChild(lock);
  }

  const branches = document.createElement('div');
  branches.className = 'pass-branches';

  /* zdarma */
  const free = document.createElement('div');
  free.className = 'pass-branch';

  const freeIcon = document.createElement('span');
  freeIcon.className = 'pass-icon';
  freeIcon.setAttribute('aria-hidden', 'true');
  freeIcon.innerHTML = reward.kind === 'badge' ? PASS_ICONS.medal : PASS_ICONS.coin;

  const freeText = document.createElement('div');
  freeText.className = 'pass-branch-text';
  const freeName = document.createElement('strong');
  freeName.textContent = reward.label;
  const freeTag = document.createElement('span');
  freeTag.className = 'pass-tag pass-tag-free';
  freeTag.textContent = 'Zdarma';
  freeText.append(freeName, freeTag);

  const claim = document.createElement('button');
  claim.type = 'button';
  claim.className = 'btn pass-claim';
  claim.dataset.level = String(level);
  if (claimed) {
    claim.textContent = 'Vyzvednuto';
    claim.disabled = true;
    claim.classList.add('is-claimed');
  } else if (reached) {
    claim.textContent = 'Vyzvednout';
    claim.classList.add('btn-primary');
    claim.addEventListener('click', () => claimPassLevel(level));
  } else {
    claim.textContent = 'Zamčeno';
    claim.disabled = true;
    claim.classList.add('btn-ghost');
  }

  free.append(freeIcon, freeText, claim);

  /* placená – jen ukázka, nic k zakoupení */
  const paid = document.createElement('div');
  paid.className = 'pass-branch pass-branch-paid';

  const paidIcon = document.createElement('span');
  paidIcon.className = 'pass-icon pass-icon-paid';
  paidIcon.setAttribute('aria-hidden', 'true');
  paidIcon.innerHTML = PASS_ICONS.lock;

  const paidText = document.createElement('div');
  paidText.className = 'pass-branch-text';
  const paidName = document.createElement('strong');
  paidName.textContent = 'Připravujeme';
  const paidTag = document.createElement('span');
  paidTag.className = 'pass-tag pass-tag-paid';
  paidTag.textContent = 'Placená větev';
  paidText.append(paidName, paidTag);

  paid.append(paidIcon, paidText);
  branches.append(free, paid);
  row.append(head, branches);
  return row;
}

function claimPassLevel(level) {
  const row = $(`#pass-row-${level}`);
  if (!row) return;
  if (level > xpState.level) {
    toast(`Úroveň ${level} ještě není dosažená.`, 'error');
    return;
  }
  if (passClaimed(level)) return;

  const reward = passReward(level);
  xpState.claimed.push(`pass-${level}`);
  if (reward.kind === 'badge') {
    if (!xpState.owned.includes(reward.badge)) xpState.owned.push(reward.badge);
    if (!xpState.badge) xpState.badge = reward.badge;
  } else {
    xpState.coins += reward.amount;
  }
  saveXp();
  renderXp();
  renderAccentPicker();

  if (reward.kind === 'badge') {
    toast(`Vyzvednuto: ${reward.label}`, 'success');
  } else {
    toast(`Vyzvednuto: ${reward.label}`, 'success');
  }
  row.classList.add('is-claimed');
  const button = row.querySelector('.pass-claim');
  if (button) {
    button.textContent = 'Vyzvednuto';
    button.disabled = true;
    button.classList.remove('btn-primary');
    button.classList.add('is-claimed');
  }
}

/* ---- obchod ---- */
const shopGrid = $('#shop-grid');
const shopStatus = $('#shop-status');

function setShopStatus(message, type = '') {
  if (!shopStatus) return;
  if (!message) {
    shopStatus.hidden = true;
    shopStatus.textContent = '';
    return;
  }
  shopStatus.hidden = false;
  shopStatus.className = 'status' + (type === 'error' ? ' status-error' : '');
  shopStatus.textContent = message;
}

const SHOP_ICONS = {
  palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="8" r="1"/><circle cx="16" cy="10" r="1"/><path d="M12 21a3 3 0 0 0 0-6 3 3 0 0 1 0-6"/></svg>',
  medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="5"/><path d="M8 3h8l-2 5h-4L8 3Z"/></svg>',
  frame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9v6h4l5 4V5L9 9H5Z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>',
  name: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
};

function toggleOn(item) {
  return item.toggle === 'effect' ? xpState.effectOn : xpState.soundOn;
}

function setToggle(item, on) {
  if (item.toggle === 'effect') xpState.effectOn = on;
  else xpState.soundOn = on;
}

function shopItems() {
  const themes = ACCENTS.filter(item => item.id !== 'purple').map(accent => ({
    id: `theme-${accent.id}`,
    kind: 'theme',
    accent: accent.id,
    name: `${accent.name} vzhled`,
    price: accent.price,
    desc: 'Změní hlavní barvu neónů a zvýraznění po celém webu. Po koupi se hned zapne.',
    icon: 'palette'
  }));

  const badges = BADGES.map(badge => ({
    id: badge.id,
    kind: 'badge',
    badge: badge.id,
    name: `Odznak ${badge.label}`,
    price: badge.price,
    desc: 'Zobrazí se u jména v Passu. Můžete ho kdykoli vyměnit za jiný.',
    icon: 'medal'
  }));

  const frames = FRAMES.map(frame => ({
    id: frame.id,
    kind: 'frame',
    frame: frame.id,
    name: frame.name,
    price: frame.price,
    desc: 'Rámeček kolem karty hráče v Passu. Můžete ho kdykoli vyměnit za jiný.',
    icon: 'frame'
  }));

  const extras = [
    {
      id: 'effect-sparks',
      kind: 'toggle',
      toggle: 'effect',
      name: 'Efekt jisker',
      price: 250,
      desc: 'Po kliknutí kdekoli na webu vyskočí jiskry. Efekt jde kdykoli zapnout a vypnout.',
      icon: 'spark'
    },
    {
      id: 'sound-click',
      kind: 'toggle',
      toggle: 'sound',
      name: 'Zvuky tlačítek',
      price: 100,
      desc: 'Jemné cvaknutí po kliknutí na tlačítko. Zvuk jde kdykoli zapnout a vypnout.',
      icon: 'sound'
    },
    {
      id: 'name-custom',
      kind: 'name',
      name: 'Vlastní jméno v Passu',
      price: 150,
      desc: 'Vlastní přezdívka u karty hráče v Passu. Uloží se jen v tomto prohlížeči a jde kdykoli změnit.',
      icon: 'name'
    }
  ];

  return [...themes, ...badges, ...frames, ...extras];
}

function renderShop() {
  if (!shopGrid) return;
  shopGrid.innerHTML = '';
  const fragment = document.createDocumentFragment();
  shopItems().forEach(item => fragment.appendChild(renderShopItem(item)));
  shopGrid.appendChild(fragment);
}

function renderShopItem(item) {
  const owned = xpState.owned.includes(item.id);
  const currentAccent = document.documentElement.getAttribute('data-accent') || 'purple';

  const card = document.createElement('article');
  card.className = 'shop-item';
  card.dataset.item = item.id;

  const head = document.createElement('div');
  head.className = 'shop-item-head';

  const icon = document.createElement('span');
  icon.className = 'shop-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = SHOP_ICONS[item.icon] || '';

  const name = document.createElement('h3');
  name.className = 'shop-name';
  name.textContent = item.name;

  const price = document.createElement('span');
  price.className = 'shop-price';
  price.textContent = `${item.price} mincí`;

  head.append(icon, name, price);

  const desc = document.createElement('p');
  desc.className = 'shop-desc';
  desc.textContent = item.desc;

  card.append(head, desc);

  if (!owned) {
    if (xpState.coins < item.price) {
      const missing = document.createElement('span');
      missing.className = 'shop-missing';
      missing.textContent = `Chybí ${item.price - xpState.coins} mincí`;
      card.appendChild(missing);
    }
    const buy = document.createElement('button');
    buy.type = 'button';
    buy.className = 'btn btn-primary';
    buy.textContent = 'Koupit';
    buy.addEventListener('click', () => buyShopItem(item));
    card.appendChild(buy);
    return card;
  }

  const state = document.createElement('span');
  state.className = 'shop-state';
  state.textContent = 'Koupeno';
  card.appendChild(state);

  if (item.kind === 'name') {
    const edit = document.createElement('div');
    edit.className = 'shop-name-edit';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 16;
    input.value = xpState.name;
    input.placeholder = 'Vaše přezdívka';
    input.setAttribute('aria-label', 'Přezdívka v Passu');
    input.autocomplete = 'off';
    input.spellcheck = false;
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'btn btn-primary';
    save.textContent = 'Uložit';
    const submit = () => savePlayerName(input.value);
    save.addEventListener('click', submit);
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      }
    });
    edit.append(input, save);
    card.appendChild(edit);
    return card;
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn';

  if (item.kind === 'theme') {
    if (currentAccent === item.accent) {
      button.textContent = 'Vybráno';
      button.disabled = true;
      button.classList.add('btn-ghost');
    } else {
      button.textContent = 'Vybrat';
      button.classList.add('btn-ghost');
      button.addEventListener('click', () => {
        setAccent(item.accent);
        renderXp();
        setShopStatus(`Barva „${item.name}“ je zapnutá.`);
      });
    }
  } else if (item.kind === 'badge') {
    const label = item.name.replace(/^Odznak /, '');
    if (xpState.badge === item.badge) {
      button.textContent = 'Vybráno';
      button.disabled = true;
      button.classList.add('btn-ghost');
    } else {
      button.textContent = 'Vybrat';
      button.classList.add('btn-ghost');
      button.addEventListener('click', () => {
        xpState.badge = item.badge;
        saveXp();
        renderXp();
        toast(`Odznak „${label}“ vybrán.`, 'success');
        setShopStatus(`Odznak „${label}“ je u jména v Passu.`);
      });
    }
  } else if (item.kind === 'frame') {
    if (xpState.frame === item.frame) {
      button.textContent = 'Vybráno';
      button.disabled = true;
      button.classList.add('btn-ghost');
    } else {
      button.textContent = 'Vybrat';
      button.classList.add('btn-ghost');
      button.addEventListener('click', () => {
        xpState.frame = item.frame;
        saveXp();
        renderXp();
        toast(`${item.name} vybrán.`, 'success');
        setShopStatus(`${item.name} je kolem karty hráče v Passu.`);
      });
    }
  } else if (item.kind === 'toggle') {
    const on = toggleOn(item);
    button.textContent = on ? 'Zapnuto' : 'Vypnuto';
    button.classList.add(on ? 'btn-primary' : 'btn-ghost');
    button.setAttribute('aria-pressed', String(on));
    button.addEventListener('click', () => {
      const next = !toggleOn(item);
      setToggle(item, next);
      saveXp();
      renderXp();
      toast(`${item.name}: ${next ? 'zapnuto' : 'vypnuto'}`, 'success');
      setShopStatus(`${item.name}: ${next ? 'zapnuto' : 'vypnuto'}.`);
    });
  }

  card.appendChild(button);
  return card;
}

function buyShopItem(item) {
  if (xpState.owned.includes(item.id)) return;
  if (xpState.coins < item.price) {
    const missing = item.price - xpState.coins;
    toast(`Nemáte dost mincí. Chybí ${missing} mincí.`, 'error');
    setShopStatus(`Na „${item.name}“ nemáte dost mincí. Chybí ${missing} mincí.`, 'error');
    return;
  }

  xpState.coins -= item.price;
  xpState.owned.push(item.id);
  if (item.kind === 'badge') xpState.badge = item.badge;
  if (item.kind === 'frame') xpState.frame = item.frame;
  if (item.kind === 'toggle') setToggle(item, true);
  if (item.kind === 'theme') {
    store.set(ACCENT_KEY, item.accent);
    applyAccent(item.accent);
    renderAccentPicker();
  }
  saveXp();
  renderXp();

  let message = `„${item.name}“ zakoupeno.`;
  if (item.kind === 'theme') message = `„${item.name}“ zakoupen a zapnut.`;
  else if (item.kind === 'badge') message = `„${item.name}“ zakoupen a nasazen u jména v Passu.`;
  else if (item.kind === 'frame') message = `„${item.name}“ zakoupen a nasazen kolem karty hráče.`;
  else if (item.kind === 'toggle') message = `„${item.name}“ zakoupen a zapnut.`;
  else if (item.kind === 'name') message = `„${item.name}“ zakoupen. Zadejte přezdívku a klikněte na Uložit.`;
  setShopStatus(message);
  toast(`Zakoupeno: ${item.name}`, 'success');
}

function savePlayerName(value) {
  if (!xpState.owned.includes('name-custom')) return false;
  const clean = String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!clean) {
    toast('Zadejte přezdívku.', 'error');
    setShopStatus('Přezdívka nesmí být prázdná.', 'error');
    return false;
  }
  xpState.name = clean;
  saveXp();
  renderXp();
  toast(`Přezdívka uložena: ${clean}`, 'success');
  setShopStatus(`Přezdívka v Passu: ${clean}`);
  return true;
}

/* ---- efekt jisker a zvuky tlačítek ---- */
const FX_COLORS = ['#7c5cff', '#2fd4b5', '#ffd43b', '#ff6b9d', '#4dabf7', '#ff922b'];
let clickAudio = null;

function spawnSparks(layer, x, y) {
  if (!layer) return;
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement('span');
    spark.className = 'fx-spark';
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 34 + Math.random() * 38;
    const size = 5 + Math.floor(Math.random() * 5);
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.width = `${size}px`;
    spark.style.height = `${size}px`;
    spark.style.background = FX_COLORS[i % FX_COLORS.length];
    spark.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    layer.appendChild(spark);
    setTimeout(() => spark.remove(), 750);
  }
}

function playClickSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    clickAudio = clickAudio || new Ctx();
    if (clickAudio.state === 'suspended') {
      const res = clickAudio.resume();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    }
    const now = clickAudio.currentTime;
    const osc = clickAudio.createOscillator();
    const gain = clickAudio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain).connect(clickAudio.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  } catch (_) { /* zvuk není povinný */ }
}

function initClickEffects() {
  const layer = $('#fx-layer');
  document.addEventListener('click', event => {
    let x = event.clientX;
    let y = event.clientY;
    if (!x && !y && event.target instanceof Element) {
      const rect = event.target.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
    if (layer && xpState.owned.includes('effect-sparks') && xpState.effectOn) {
      spawnSparks(layer, x, y);
    }
    if (xpState.owned.includes('sound-click') && xpState.soundOn) {
      const target = event.target instanceof Element ? event.target.closest('button, .tile') : null;
      if (target) playClickSound();
    }
  });
}

/* ============================================================
   START
   ============================================================ */
initTheme();
initAccent();
updateModeBanners();
renderChat();
sharedStatusPromise = refreshSharedStatus();
wikiInput.value = '';
normalizeXp();
renderXp();
renderAccentPicker();
initClickEffects();
renderCityBar();
grantDailyReward();
awardTabVisit('home');
if (gameIdFromHash()) {
  setTab('games');
  openGame(gameIdFromHash());
} else {
  setTab('home');
}
