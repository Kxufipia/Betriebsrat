import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Filter,
  Info,
  Moon,
  Rss,
  Scale,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { CourtLevel, PipelineMeta, RelevanceLevel, Ruling } from './types';
import { RulingCard, formatDateDe } from './components/RulingCard';
import { RulingDrawer } from './components/RulingDrawer';

const SAVED_STORAGE_KEY = 'br-radar-saved-ids-v1';
const THEME_STORAGE_KEY = 'br-radar-theme-v1';

function buildProtocolSnippet(r: Ruling) {
  const refs = r.betrvgRefs.map((b) => b.paragraph).join(', ') || '§ 80 BetrVG';
  return [
    `### Rechtsprechungs-Update: ${r.headline}`,
    `- **Gericht & Az.:** ${r.court}, ${r.aktenzeichen} (${formatDateDe(r.date)})`,
    `- **BR-Relevanz:** ${r.relevance.toUpperCase()} (${r.relevanceScore}/5) | **Normen:** ${refs}`,
    `- **Kurzfassung:** ${r.summary}`,
    `- **Bedeutung für den BR:** ${r.brImpact}`,
    `- **To-dos:**`,
    ...r.actionItems.map((a) => `  - ${a}`),
    `- **Quelle:** ${r.sourceUrl}`,
  ].join('\n');
}

export default function App() {
  const [rulings, setRulings] = useState<Ruling[]>([]);
  const [meta, setMeta] = useState<PipelineMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dark Mode state (persisted + system preference fallback)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  // Filters
  const [search, setSearch] = useState('');
  const [courtFilter, setCourtFilter] = useState<CourtLevel | 'ALL'>('ALL');
  const [relevanceFilter, setRelevanceFilter] = useState<RelevanceLevel | 'ALL'>('ALL');
  const [topicFilter, setTopicFilter] = useState<string>('ALL');
  const [onlySaved, setOnlySaved] = useState(false);

  // Interactive UI state
  const [selectedRuling, setSelectedRuling] = useState<Ruling | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    const base = import.meta.env.BASE_URL || '/';
    Promise.all([
      fetch(`${base}data/rulings.json`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      fetch(`${base}data/meta.json`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([rulingsData, metaData]) => {
        setRulings(Array.isArray(rulingsData) ? rulingsData : []);
        setMeta(metaData);
      })
      .catch((err) => {
        setError(`Daten konnten nicht geladen werden: ${err.message}`);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [savedIds]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCopyProtocol = async (ruling: Ruling) => {
    const text = buildProtocolSnippet(ruling);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(ruling.id);
    setTimeout(() => setCopiedId((cur) => (cur === ruling.id ? null : cur)), 2000);
  };

  const allTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rulings) {
      for (const t of r.topics) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [rulings]);

  const stats = useMemo(() => {
    return {
      total: rulings.length,
      high: rulings.filter((r) => r.relevance === 'hoch').length,
      bag: rulings.filter((r) => r.courtLevel === 'BAG').length,
      lag: rulings.filter((r) => r.courtLevel === 'LAG' || r.courtLevel === 'ArbG').length,
      eugh: rulings.filter((r) => r.courtLevel === 'EuGH').length,
    };
  }, [rulings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rulings.filter((r) => {
      if (onlySaved && !savedIds.includes(r.id)) return false;
      if (courtFilter !== 'ALL' && r.courtLevel !== courtFilter) return false;
      if (relevanceFilter !== 'ALL' && r.relevance !== relevanceFilter) return false;
      if (topicFilter !== 'ALL' && !r.topics.includes(topicFilter)) return false;
      if (q) {
        const hay = [
          r.headline,
          r.originalTitle,
          r.aktenzeichen,
          r.court,
          r.summary,
          r.brImpact,
          ...r.topics,
          ...r.betrvgRefs.map((b) => `${b.paragraph} ${b.title}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rulings, search, courtFilter, relevanceFilter, topicFilter, onlySaved, savedIds]);

  const hasActiveFilters =
    search !== '' || courtFilter !== 'ALL' || relevanceFilter !== 'ALL' || topicFilter !== 'ALL' || onlySaved;

  const resetFilters = () => {
    setSearch('');
    setCourtFilter('ALL');
    setRelevanceFilter('ALL');
    setTopicFilter('ALL');
    setOnlySaved(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-slate-950 text-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
                <Scale className="h-3.5 w-3.5" />
                Tägliches Rechtsprechungs-Briefing
              </div>
              <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                BR-Rechtsprechungs-Radar
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
                Aktuelle Urteile & Beschlüsse von <strong>BAG</strong>, <strong>LAG / ArbG</strong>{' '}
                und <strong>EuGH</strong> – täglich abgerufen und aufbereitet für die Betriebsrats-Praxis.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDarkMode((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700"
                aria-label={darkMode ? 'In den Hellmodus wechseln' : 'In den Dark Mode wechseln'}
                title={darkMode ? 'Hellmodus aktivieren' : 'Dark Mode aktivieren'}
              >
                {darkMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    Hellmodus
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-indigo-300" />
                    Dark Mode
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setOnlySaved((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  onlySaved
                    ? 'bg-indigo-500 text-white'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Sitzungs-Merkliste
                <span className="ml-0.5 rounded-full bg-white/15 px-1.5 py-0.5 text-[11px]">
                  {savedIds.length}
                </span>
              </button>

              <a
                href={`${import.meta.env.BASE_URL || '/'}rss.xml`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700"
              >
                <Rss className="h-3.5 w-3.5 text-amber-400" />
                RSS-Feed
              </a>
            </div>
          </div>

          {/* Pipeline Status Strip */}
          {meta && (
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-800 pt-4 text-xs text-slate-400">
              <span>
                Letzter Abruf:{' '}
                <strong className="text-slate-200">
                  {new Date(meta.lastUpdated).toLocaleString('de-DE', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Analyse:{' '}
                <strong className="text-slate-200">
                  {meta.analysisMode === 'llm'
                    ? 'KI-Tiefenanalyse aktiv'
                    : meta.analysisMode === 'mixed'
                      ? 'KI-Analyse aktiv (teilweise Basis)'
                      : 'Basis-Modus (BetrVG-Regelwerk)'}
                </strong>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {meta.sources.map((s) => (
                  <span
                    key={s.name}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 ring-1 ring-slate-800 dark:bg-slate-950"
                  >
                    <CheckCircle2
                      className={`h-3 w-3 ${
                        s.status === 'ok'
                          ? 'text-emerald-400'
                          : s.status === 'partial'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }`}
                    />
                    {s.name.split(' ')[0]} ({s.fetchedCount})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Heuristic info banner when running without LLM API key */}
        {meta?.analysisMode === 'heuristic' && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950 dark:border-indigo-900/80 dark:bg-indigo-950/40 dark:text-indigo-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div>
              <strong>Live-Daten aktiv (Basis-Modus):</strong> Die Urteile wurden live von BAG, Open
              Legal Data (LAG) und EUR-Lex (EuGH) abgerufen und regelbasiert nach BetrVG-Bezügen
              ausgewertet. Sobald du einen kostenlosen{' '}
              <code className="rounded bg-white px-1 py-0.5 font-mono dark:bg-slate-900 dark:text-indigo-300">
                GEMINI_API_KEY
              </code>{' '}
              (oder{' '}
              <code className="rounded bg-white px-1 py-0.5 font-mono dark:bg-slate-900 dark:text-indigo-300">
                OPENAI_API_KEY
              </code>
              ) in{' '}
              <code className="rounded bg-white px-1 py-0.5 font-mono dark:bg-slate-900 dark:text-indigo-300">
                .env
              </code>{' '}
              oder als GitHub-Secret hinterlegst, erstellt die Pipeline automatisch noch präzisere
              KI-Klartext-Analysen.
            </div>
          </div>
        )}

        {/* Stats Cards (clickable filters) */}
        <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setCourtFilter('ALL');
              setRelevanceFilter(relevanceFilter === 'hoch' ? 'ALL' : 'hoch');
            }}
            className={`rounded-2xl border p-4 text-left transition-all ${
              relevanceFilter === 'hoch'
                ? 'border-rose-400 bg-rose-50 ring-2 ring-rose-200 dark:border-rose-500 dark:bg-rose-950/50 dark:ring-rose-900/60'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-400">
              Hohe BR-Relevanz
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{stats.high}</div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Sofort für BR prüfen</div>
          </button>

          <button
            type="button"
            onClick={() => setCourtFilter(courtFilter === 'BAG' ? 'ALL' : 'BAG')}
            className={`rounded-2xl border p-4 text-left transition-all ${
              courtFilter === 'BAG'
                ? 'border-indigo-400 bg-indigo-50 ring-2 ring-indigo-200 dark:border-indigo-500 dark:bg-indigo-950/50 dark:ring-indigo-900/60'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">
              Bundesarbeitsgericht
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{stats.bag}</div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Presse & Volltexte</div>
          </button>

          <button
            type="button"
            onClick={() => setCourtFilter(courtFilter === 'LAG' ? 'ALL' : 'LAG')}
            className={`rounded-2xl border p-4 text-left transition-all ${
              courtFilter === 'LAG'
                ? 'border-slate-500 bg-slate-100 ring-2 ring-slate-200 dark:border-slate-500 dark:bg-slate-800 dark:ring-slate-700'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              LAG / Arbeitsgerichte
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{stats.lag}</div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Open Legal Data</div>
          </button>

          <button
            type="button"
            onClick={() => setCourtFilter(courtFilter === 'EuGH' ? 'ALL' : 'EuGH')}
            className={`rounded-2xl border p-4 text-left transition-all ${
              courtFilter === 'EuGH'
                ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-200 dark:border-blue-500 dark:bg-blue-950/50 dark:ring-blue-900/60'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
              EuGH (EU-Recht)
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{stats.eugh}</div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">EUR-Lex Arbeitsrecht</div>
          </button>
        </section>

        {/* Search & Filter Controls */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Suche nach Thema, Aktenzeichen (z. B. 1 ABR 4/26), § 87 BetrVG, Kündigung ..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500 dark:focus:bg-slate-950 dark:focus:ring-indigo-900/50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Filter className="h-3.5 w-3.5" />
              </div>

              <select
                value={courtFilter}
                onChange={(e) => setCourtFilter(e.target.value as CourtLevel | 'ALL')}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                aria-label="Gerichtsebene filtern"
              >
                <option value="ALL">Alle Gerichte</option>
                <option value="BAG">BAG</option>
                <option value="LAG">LAG</option>
                <option value="ArbG">ArbG</option>
                <option value="EuGH">EuGH</option>
              </select>

              <select
                value={relevanceFilter}
                onChange={(e) => setRelevanceFilter(e.target.value as RelevanceLevel | 'ALL')}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                aria-label="Relevanz filtern"
              >
                <option value="ALL">Alle Relevanzen</option>
                <option value="hoch">Hohe BR-Relevanz</option>
                <option value="mittel">Mittlere Relevanz</option>
                <option value="gering">Zur Kenntnis</option>
              </select>

              <select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                aria-label="Thema filtern"
              >
                <option value="ALL">Alle Themen</option>
                {allTopics.map(([topic, count]) => (
                  <option key={topic} value={topic}>
                    {topic} ({count})
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <X className="h-3.5 w-3.5" /> Zurücksetzen
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Results Count */}
        <div className="mb-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            Zeige <strong className="text-slate-800 dark:text-slate-200">{filtered.length}</strong> von{' '}
            <strong className="text-slate-800 dark:text-slate-200">{rulings.length}</strong> Entscheidungen
            {onlySaved ? ' (nur Sitzungs-Merkliste)' : ''}
          </span>
        </div>

        {/* Feed */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Lade aktuelle Entscheidungen …
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Keine Entscheidungen für die gewählten Filter gefunden.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                Filter zurücksetzen
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4">
            {filtered.map((ruling) => (
              <RulingCard
                key={ruling.id}
                ruling={ruling}
                isSaved={savedIds.includes(ruling.id)}
                copiedId={copiedId}
                onToggleSave={toggleSave}
                onCopyProtocol={handleCopyProtocol}
                onSelect={setSelectedRuling}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-4">
          <p>
            <strong className="text-slate-700 dark:text-slate-200">BR-Rechtsprechungs-Radar</strong> · Amtliche
            Quellen: Bundesarbeitsgericht (BAG), Open Legal Data (LAG/ArbG), EUR-Lex (EuGH) ·
            Gemeinfreie Entscheidungen (§ 5 UrhG).
          </p>
          <p className="mt-1 text-slate-400 dark:text-slate-500">
            Automatisierte Aufbereitung zur Unterstützung der Betriebsratsarbeit – keine
            Rechtsberatung nach RDG. Im Einzelfall Fachanwalt, Gewerkschaft oder Sachverständigen
            (§ 80 Abs. 3 BetrVG) hinzuziehen.
          </p>
        </div>
      </footer>

      {/* Detail Slide-Over Drawer */}
      <RulingDrawer
        ruling={selectedRuling}
        isSaved={selectedRuling ? savedIds.includes(selectedRuling.id) : false}
        copiedId={copiedId}
        onClose={() => setSelectedRuling(null)}
        onToggleSave={toggleSave}
        onCopyProtocol={handleCopyProtocol}
      />
    </div>
  );
}
