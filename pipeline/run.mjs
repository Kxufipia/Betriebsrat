import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchBagRulings } from './sources/bag.mjs';
import { fetchBagTermine } from './sources/bagTermine.mjs';
import { fetchOldpLaborRulings } from './sources/oldp.mjs';
import { fetchEurlexRulings } from './sources/eurlex.mjs';
import { analyzeRuling, generateWeeklyBriefing } from './analyzer.mjs';
import { generateRssXml, sleep } from './utils.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const RULINGS_FILE = path.join(DATA_DIR, 'rulings.json');
const META_FILE = path.join(DATA_DIR, 'meta.json');
const WEEKLY_FILE = path.join(DATA_DIR, 'weekly.json');
const TERMINE_FILE = path.join(DATA_DIR, 'termine.json');
const RSS_FILE = path.join(ROOT, 'public', 'rss.xml');

// Simple .env loader (zero dependencies)
function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) process.env[key] = val;
  }
}

function readExistingRulings() {
  if (!fs.existsSync(RULINGS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(RULINGS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function readExistingMeta() {
  if (!fs.existsSync(META_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function hasLlmKey() {
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  if (provider === 'gemini') return Boolean(process.env.GEMINI_API_KEY);
  if (provider === 'openai') return Boolean(process.env.OPENAI_API_KEY);
  return false;
}

async function main() {
  loadEnv();
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const cliArgs = new Set(process.argv.slice(2));
  const forceHeuristic = cliArgs.has('--heuristic');

  const maxPerSource = Number(process.env.MAX_NEW_PER_SOURCE || 10);
  const maxAnalyze = Number(process.env.MAX_ANALYZE_PER_RUN || 30);
  const llmActive = !forceHeuristic && hasLlmKey();

  console.log('=== BR-Rechtsprechungs-Radar Pipeline ===');
  console.log(
    `Analyse-Modus: ${llmActive ? `LLM (${process.env.LLM_PROVIDER || 'gemini'})` : forceHeuristic ? 'Basis-Heuristik (--heuristic)' : 'Basis-Heuristik (kein API-Key in .env gesetzt)'}`
  );

  // 1. Fetch live from all sources in parallel
  console.log('\n[1/4] Rufe aktuelle Entscheidungen & BAG-Termine von BAG, allen 18 LAGs + ArbGs und EuGH ab...');
  const [bagRes, oldpRes, eurlexRes, termineRes] = await Promise.all([
    fetchBagRulings({ maxPerFeed: Math.min(maxPerSource, 6) }),
    fetchOldpLaborRulings({
      maxLag: Math.min(maxPerSource, 10),
      maxArbg: 4,
      apiToken: process.env.OLDP_API_TOKEN || '',
    }),
    fetchEurlexRulings({ maxItems: Math.min(maxPerSource, 6) }),
    fetchBagTermine({ maxDetailFetch: 24 }),
  ]);

  const sourceSummaries = [
    {
      name: 'Bundesarbeitsgericht (BAG RSS)',
      status: bagRes.items.length > 0 ? (bagRes.errors.length ? 'partial' : 'ok') : 'error',
      fetchedCount: bagRes.items.length,
      note: bagRes.errors[0],
    },
    {
      name: '18 LAGs & ArbG (Open Legal Data)',
      status: oldpRes.items.length > 0 ? (oldpRes.errors.length ? 'partial' : 'ok') : 'error',
      fetchedCount: oldpRes.items.length,
      note: oldpRes.errors[0],
    },
    {
      name: 'EuGH (EUR-Lex RSS)',
      status: eurlexRes.items.length > 0 ? (eurlexRes.errors.length ? 'partial' : 'ok') : 'error',
      fetchedCount: eurlexRes.items.length,
      note: eurlexRes.errors[0] || (eurlexRes.items.length === 0 ? 'Aktuell keine neuen Arbeitsrechts-Urteile im RSS-Fenster' : undefined),
    },
  ];

  for (const s of sourceSummaries) {
    console.log(`  - ${s.name}: ${s.fetchedCount} Einträge (${s.status})${s.note ? ` — ${s.note}` : ''}`);
  }

  const fetched = [...bagRes.items, ...oldpRes.items, ...eurlexRes.items];

  // 2. Merge & deduplicate (upgrade pressemitteilung -> volltext when same Aktenzeichen appears!)
  const existing = readExistingRulings();
  const prevMeta = readExistingMeta();
  const ignoredIds = new Set(Array.isArray(prevMeta?.ignoredIds) ? prevMeta.ignoredIds : []);
  const byId = new Map(existing.map((r) => [r.id, r]));
  const byAz = new Map(existing.map((r) => [`${r.courtLevel}:${r.aktenzeichen.toLowerCase()}`, r]));

  const toAnalyze = [];
  const seenQueued = new Set();
  for (const raw of fetched) {
    if (ignoredIds.has(raw.id)) continue;
    const azKey = `${raw.courtLevel}:${raw.aktenzeichen.toLowerCase()}`;
    const prev = byId.get(raw.id) || byAz.get(azKey);

    if (!prev) {
      if (!seenQueued.has(raw.id)) {
        toAnalyze.push({ ...raw, firstSeenAt: new Date().toISOString() });
        seenQueued.add(raw.id);
      }
    } else if (prev.documentStage === 'pressemitteilung' && raw.documentStage === 'volltext') {
      // Upgrade Press Release -> Full Text!
      console.log(`  ↑ Upgrade Pressemitteilung -> Volltext: ${raw.aktenzeichen}`);
      toAnalyze.push({ ...raw, id: prev.id, firstSeenAt: prev.firstSeenAt || prev.publishedAt });
      seenQueued.add(prev.id);
    } else if (llmActive && (prev.analysisMode === 'heuristic' || !Array.isArray(prev.industries) || prev.industries.length === 0)) {
      // Upgrade previous heuristic analysis or backfill missing industries via LLM
      toAnalyze.push({ ...raw, id: prev.id, firstSeenAt: prev.firstSeenAt || prev.publishedAt });
      seenQueued.add(prev.id);
    }
  }

  // Also backfill existing stored rulings not in the latest fetch window that lack industries
  for (const prev of existing) {
    if (seenQueued.has(prev.id)) continue;
    if (!Array.isArray(prev.industries) || prev.industries.length === 0) {
      toAnalyze.push({
        ...prev,
        fullText: `${prev.originalTitle}\n${prev.leitsatz || ''}\n${prev.summary}\n${prev.brImpact}\n${prev.rawExcerpt}`,
        firstSeenAt: prev.firstSeenAt || prev.publishedAt,
      });
      seenQueued.add(prev.id);
    }
  }

  console.log(`\n[2/3] Analysiere ${Math.min(toAnalyze.length, maxAnalyze)} neue/aktualisierte Entscheidungen...`);
  let analyzedCount = 0;

  for (const raw of toAnalyze.slice(0, maxAnalyze)) {
    try {
      const analyzed = await analyzeRuling(raw, forceHeuristic ? { provider: 'heuristic' } : {});
      byId.set(analyzed.id, analyzed);
      analyzedCount++;
      console.log(
        `  ✓ [${analyzed.courtLevel}] ${analyzed.aktenzeichen} | Relevanz: ${analyzed.relevance} (${analyzed.relevanceScore}/5) | ${analyzed.headline.slice(0, 65)}`
      );
      if (llmActive) await sleep(1500); // Respect free-tier rate limits
    } catch (err) {
      console.warn(`  ✗ Fehler bei ${raw.aktenzeichen}: ${err.message} — nutze Fallback`);
      const fallback = await analyzeRuling(raw, { provider: 'heuristic' });
      byId.set(fallback.id, fallback);
      analyzedCount++;
    }
  }

  // 3. Sort newest first, remember & drop non-relevant noise (brRelevant=false & score<=1), & save outputs
  const allRulings = [...byId.values()]
    .filter((r) => {
      if (r.analysisMode === 'llm' && r.brRelevant === false && r.relevanceScore <= 1) {
        ignoredIds.add(r.id);
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dateDiff = (b.date || '').localeCompare(a.date || '');
      if (dateDiff !== 0) return dateDiff;
      return (b.relevanceScore || 0) - (a.relevanceScore || 0);
    });

  const modes = new Set(allRulings.map((r) => r.analysisMode));
  const analysisMode = modes.size > 1 ? 'mixed' : modes.has('llm') ? 'llm' : 'heuristic';

  // Ensure header source counts match the actual deduplicated rulings stored per court group
  const bagCount = allRulings.filter((r) => r.courtLevel === 'BAG').length;
  const lagArbgCount = allRulings.filter((r) => r.courtLevel === 'LAG' || r.courtLevel === 'ArbG').length;
  const eughCount = allRulings.filter((r) => r.courtLevel === 'EuGH').length;
  const normalizedSources = [
    { ...sourceSummaries[0], fetchedCount: bagCount },
    { ...sourceSummaries[1], fetchedCount: lagArbgCount },
    {
      ...sourceSummaries[2],
      fetchedCount: eughCount,
      status: eurlexRes.errors.length > 0 ? 'error' : 'ok',
    },
  ];

  const meta = {
    lastUpdated: new Date().toISOString(),
    totalRulings: allRulings.length,
    sources: normalizedSources,
    analysisMode,
    ignoredIds: [...ignoredIds].slice(-200),
  };

  fs.writeFileSync(RULINGS_FILE, JSON.stringify(allRulings, null, 2), 'utf8');
  fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2), 'utf8');
  fs.writeFileSync(RSS_FILE, generateRssXml(allRulings), 'utf8');

  if (termineRes.items.length > 0) {
    fs.writeFileSync(TERMINE_FILE, JSON.stringify(termineRes.items, null, 2), 'utf8');
    console.log(`  ✓ BAG-Terminvorschau gespeichert: ${termineRes.items.length} anstehende Termine`);
  } else if (termineRes.errors.length > 0) {
    console.warn(`  ⚠ BAG-Termine: ${termineRes.errors[0]}`);
  }

  // Generate or refresh BR-Wochenrückblick (if missing, stale > 24h, or new rulings arrived)
  let shouldRefreshWeekly = !fs.existsSync(WEEKLY_FILE) || analyzedCount > 0;
  if (!shouldRefreshWeekly) {
    try {
      const existingWeekly = JSON.parse(fs.readFileSync(WEEKLY_FILE, 'utf8'));
      const ageMs = Date.now() - new Date(existingWeekly.generatedAt || 0).getTime();
      if (ageMs > 24 * 60 * 60 * 1000) shouldRefreshWeekly = true;
    } catch {
      shouldRefreshWeekly = true;
    }
  }
  if (shouldRefreshWeekly && allRulings.length > 0) {
    console.log('\n[3/3] Aktualisiere BR-Wochenrückblick (Top 5)...');
    const weekly = await generateWeeklyBriefing(allRulings, forceHeuristic ? { provider: 'heuristic' } : {});
    fs.writeFileSync(WEEKLY_FILE, JSON.stringify(weekly, null, 2), 'utf8');
    console.log(`  ✓ Wochenrückblick erstellt (${weekly.mode}): ${weekly.title}`);
  }

  console.log(`\nFertig! ${analyzedCount} neu analysiert, insgesamt ${allRulings.length} Urteile gespeichert.`);
  console.log(`  → ${path.relative(ROOT, RULINGS_FILE)}`);
  console.log(`  → ${path.relative(ROOT, META_FILE)}`);
  console.log(`  → ${path.relative(ROOT, WEEKLY_FILE)}`);
  console.log(`  → ${path.relative(ROOT, RSS_FILE)}`);
}

main().catch((err) => {
  console.error('Pipeline fehlgeschlagen:', err);
  process.exit(1);
});
