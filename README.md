# BR-Rechtsprechungs-Radar (Betriebsrat)

Tägliches Rechtsprechungs-Briefing für Betriebsräte: Ruft einmal täglich aktuelle Entscheidungen von **Bundesarbeitsgericht (BAG)**, **Landesarbeitsgerichten / Arbeitsgerichten (via Open Legal Data)** und **EuGH (via EUR-Lex)** ab, bewertet sie aus Betriebsrats-Perspektive und stellt sie als schnelle, kostenlos hostbare statische Webseite bereit.

## Architektur (0 € Hosting)

- **Datenquellen (amtlich / Open Data, § 5 UrhG):**
  - **BAG:** Offizielle RSS-Feeds (`bundesarbeitsgericht.de/feed/presse/neueste` & `.../feed/entscheidung/neueste`) inkl. Volltext-Extraktion & automatischem Upgrade von *Pressemitteilung → Volltext*.
  - **LAG / ArbG:** [Open Legal Data REST-API](https://de.openlegaldata.io/) (18 deutsche Landesarbeitsgerichte & Arbeitsgerichte).
  - **EuGH:** Offizieller [EUR-Lex RSS-Feed](https://eur-lex.europa.eu/DE/display-feed.rss?rssId=164) gefiltert auf Arbeitsrecht & Sozialpolitik.
- **Tägliche Pipeline:** GitHub Actions (`.github/workflows/daily-update.yml`, täglich 06:00 Uhr MEZ) → `node pipeline/run.mjs` → aktualisiert `public/data/rulings.json`, `public/data/meta.json` und `public/rss.xml`.
- **KI-Aufbereitung (optional, ~0–2 €/Monat):**
  - **Google Gemini API** (`gemini-3.5-flash-lite`, kostenloser Free Tier verfügbar) oder jede **OpenAI-kompatible API** (`OPENAI_API_KEY`).
  - Ohne API-Key greift automatisch das integrierte **BetrVG-Regelwerk (Basis-Modus)**, sodass die Seite sofort lauffähig ist. Sobald ein API-Key hinterlegt wird, wertet die Pipeline Basis-Einträge automatisch auf KI-Analysen auf.
- **Frontend & Hosting:** React + Vite + Tailwind CSS → statischer Build (`dist/`) für **GitHub Pages** oder **Cloudflare Pages** (0 €/Monat).

## Lokal starten

```bash
npm install
npm run pipeline   # Live-Abruf & Analyse (ohne API-Key im Basis-Modus)
npm run dev        # Lokale Vorschau unter http://localhost:5173
```

## KI-Analyse aktivieren (Gemini Free Tier oder OpenAI)

1. `.env.example` nach `.env` kopieren:
   ```env
   LLM_PROVIDER=gemini
   GEMINI_API_KEY=dein-key-aus-aistudio
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
2. `npm run pipeline` ausführen — bestehende Basis-Analysen werden automatisch per KI neu bewertet.

## Kostenlos auf GitHub Pages deployen

1. Neues GitHub-Repo `Betriebsrat` erstellen und lokalen Stand pushen.
2. In GitHub unter **Settings → Pages → Source** auf **GitHub Actions** umstellen.
3. Optional unter **Settings → Secrets and variables → Actions → Secrets** `GEMINI_API_KEY` hinterlegen.
4. Unter **Actions → Tägliches Rechtsprechungs-Update & Deploy** einmal manuell starten (danach läuft es automatisch täglich um 06:00 Uhr).

> **Rechtlicher Hinweis:** Automatisierte Informations- und Arbeitshilfe für Betriebsräte – keine Rechtsberatung nach RDG.
