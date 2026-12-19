# ultimateweb

Web na jednom místě: Wikipedie, hledání na webu, hry, zprávy, počasí, Pass, obchod, videa a AI chat.

**Veřejná adresa:** https://ultimateweb-bpuj3z.freebuff.site/

## Co web umí

- **Wikipedie** – hledání a čtení článků v češtině i angličtině.
- **Hledání** – otevře výsledky Googlu, Bingu nebo DuckDuckGo.
- **Hry** – Tycoon, 2D tanky, Had, Piškvorky, Šachy, Světelný obvod, Nádraží, Balon nad Vltavou, Paměť, Slovosběr a Sejf. Hry jdou otevřít i odkazem, např. `#hry/obvod`.
- **Zprávy** – aktuální zprávy z Česka a ze světa z veřejných RSS kanálů.
- **Počasí** – aktuální počasí a předpověď na 3 dny.
- **Pass** – XP za aktivní čas, úrovně, mince a odměny zdarma.
- **Obchod** – barvy vzhledu, odznaky, rámečky, efekty a přezdívka za mince z Passu.
- **Videa** – šest krátkých svislých videí (včetně tří nových animovaných shorts) ke zhlédnutí a stažení.
- **AI chat** – odpovědi přes Groq. Pro všechny návštěvníky funguje sdílený klíč na serveru, v nastavení lze volitelně použít vlastní klíč.

Vše je zdarma a bez registrace. Data z Passu, obchodu a nastavení se ukládají jen v prohlížeči návštěvníka.

## AI chat a serverový klíč

Sdílený AI chat potřebuje serverovou část. Tu zajišťuje `worker.js`, který běží na Freebuff Site a klíč Groq čte ze serverového secretu s názvem:

```text
GROQ_API_KEY
```

Klíč se nikdy neposílá do prohlížeče. Pokud na serveru chybí, chat nespadne a ukáže srozumitelnou hlášku. Sdílený klíč má limit 10 zpráv za minutu a 100 zpráv za den na jednu IP adresu.

Vlastní klíč je volitelný. V nastavení AI chatu ho lze vložit do pole „Můj vlastní Groq klíč“. Uloží se jen v `localStorage` prohlížeče, chat s ním volá Groq přímo a klíč se neposílá na server tohoto webu. Tlačítkem „Smazat můj klíč“ ho lze kdykoli odstranit.

## Hosting

Web zůstává na **Freebuff Site** na adrese https://ultimateweb-bpuj3z.freebuff.site/. Repozitář slouží jako veřejný zdrojový kód.

Na GitHub Pages sdílený AI klíč fungovat nebude, protože ten potřebuje serverovou část (Worker a databázi pro limit zpráv). GitHub Pages umí hostovat jen statické soubory. Statické části webu by na GitHub Pages fungovaly, ale sdílený AI chat by potřeboval vlastní server nebo jiný hosting s Workerem.
