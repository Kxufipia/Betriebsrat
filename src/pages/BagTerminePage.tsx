import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  Clock,
  ExternalLink,
  Gavel,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';
import type { BagTermin } from '../types';
import { FilterSelect } from '../components/FilterSelect';
import { copyToClipboard } from '../utils/clipboard';
import { formatDateDe } from '../utils/format';

const TERMINE_PAGE_SIZE = 20;

interface BagTerminePageProps {
  termine: BagTermin[];
  loading: boolean;
}

function daysUntil(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${isoDate}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function buildTerminResearchPrompt(t: BagTermin): string {
  const refs = t.betrvgRefs.map((b) => b.paragraph).join(', ') || '§ 80 BetrVG';
  return [
    'Du bist Fachreferent für deutsches Arbeits- und Betriebsverfassungsrecht.',
    'Beim Bundesarbeitsgericht (BAG) steht folgender Verhandlungstermin an:',
    `- Aktenzeichen: ${t.aktenzeichen} (${t.senat})`,
    `- Termin: ${formatDateDe(t.hearingDate)}, ${t.hearingTime}`,
    `- Gegenstand: ${t.subject}`,
    t.vorinstanz ? `- Vorinstanz: ${t.vorinstanz}` : '',
    `- Relevante Normen: ${refs}`,
    `- Offizielle BAG-Terminseite: ${t.sourceUrl}`,
    '',
    'Bitte recherchiere für unseren Betriebsrat:',
    '1. Worum geht es voraussichtlich in der Vorinstanz und welche offene Grundsatzfrage klärt das BAG?',
    '2. Welche möglichen Auswirkungen hat das Urteil auf bestehende Betriebsvereinbarungen oder unsere Mitbestimmung?',
    '3. Sollten wir bestimmte Verhandlungen oder Maßnahmen im Betrieb bis zur Entscheidung im Blick behalten?',
    'Hinweis: Nenne nur verifizierbare Fakten und kennzeichne offene Punkte transparent.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function BagTerminePage({ termine, loading }: BagTerminePageProps) {
  const [search, setSearch] = useState('');
  const [senatFilter, setSenatFilter] = useState('ALL');
  const [onlyBetrVG, setOnlyBetrVG] = useState(false);
  const [visibleCount, setVisibleCount] = useState(TERMINE_PAGE_SIZE);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setVisibleCount(TERMINE_PAGE_SIZE);
  }, [search, senatFilter, onlyBetrVG]);

  const senates = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of termine) {
      counts.set(t.senat, (counts.get(t.senat) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => {
      const na = parseInt(a[0], 10) || 99;
      const nb = parseInt(b[0], 10) || 99;
      return na - nb;
    });
  }, [termine]);

  const directCount = useMemo(() => termine.filter((t) => t.isDirectBetrVG).length, [termine]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return termine.filter((t) => {
      if (onlyBetrVG && !t.isDirectBetrVG) return false;
      if (senatFilter !== 'ALL' && t.senat !== senatFilter) return false;
      if (q) {
        const hay = `${t.aktenzeichen} ${t.subject} ${t.vorinstanz || ''} ${t.senat} ${t.topics.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [termine, search, senatFilter, onlyBetrVG]);

  const copyPrompt = async (t: BagTermin) => {
    await copyToClipboard(buildTerminResearchPrompt(t));
    setCopiedId(t.id);
    setTimeout(() => setCopiedId((cur) => (cur === t.id ? null : cur)), 2000);
  };

  const visibleTermine = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const remainingCount = Math.max(0, filtered.length - visibleTermine.length);

  return (
    <div className="space-y-4">
      {/* Intro Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              <CalendarClock className="h-4 w-4" />
              Frühwarn-Radar · Offizieller BAG-Terminfeed
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              BAG-Terminvorschau: Was bald entschieden wird
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
              Anstehende mündliche Verhandlungen vor dem Bundesarbeitsgericht in Erfurt – ideal, um
              kommende Grundsatzurteile (insbesondere <strong>ABR-Beschlussverfahren</strong>) schon
              bei laufenden BV-Verhandlungen im Blick zu behalten.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-center dark:border-slate-800 dark:bg-slate-950">
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">{termine.length}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Termine gesamt</div>
            </div>
            <button
              type="button"
              onClick={() => setOnlyBetrVG((v) => !v)}
              className={`rounded-xl border px-3.5 py-2 text-center transition-all ${
                onlyBetrVG
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-indigo-200 bg-indigo-50/70 text-indigo-900 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200'
              }`}
            >
              <div className="text-lg font-extrabold">{directCount}</div>
              <div className="text-[11px] opacity-90">Direkt BetrVG / ABR</div>
            </button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Suche nach Thema, Aktenzeichen (z. B. 1 ABR), Vorinstanz ..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500 dark:focus:bg-slate-950"
            />
          </div>
          <div className="w-full sm:w-[190px]">
            <FilterSelect
              label="Senat filtern"
              icon={Gavel}
              align="right"
              value={senatFilter}
              isActive={senatFilter !== 'ALL'}
              onChange={setSenatFilter}
              options={[
                { value: 'ALL', label: 'Alle Senate', count: termine.length },
                ...senates.map(([s, c]) => ({ value: s, label: s, count: c })),
              ]}
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyBetrVG((v) => !v)}
            className={`h-9 shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              onlyBetrVG
                ? 'border-indigo-500 bg-indigo-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
            }`}
          >
            {onlyBetrVG ? '✓ Nur BetrVG / ABR' : 'Nur BetrVG / ABR'}
          </button>
        </div>
      </section>

      {/* Termine List */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Lade anstehende BAG-Termine …
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Keine anstehenden Termine für diese Filterauswahl gefunden.
        </div>
      ) : (
        <>
          <div className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
            Zeige <strong className="text-slate-800 dark:text-slate-200">{visibleTermine.length}</strong> von{' '}
            <strong className="text-slate-800 dark:text-slate-200">{filtered.length}</strong> anstehenden Terminen
          </div>
          <div className="grid grid-cols-1 gap-3">
            {visibleTermine.map((t) => {
            const diff = daysUntil(t.hearingDate);
            const countdown =
              diff === 0 ? 'Heute' : diff === 1 ? 'Morgen' : diff > 1 ? `In ${diff} Tagen` : 'Kürzlich';
            const isCopied = copiedId === t.id;

            return (
              <article
                key={t.id}
                className={`rounded-2xl border bg-white p-4 shadow-xs transition-all hover:border-indigo-300 dark:bg-slate-900 dark:hover:border-indigo-500/60 ${
                  t.isDirectBetrVG
                    ? 'border-indigo-300/90 ring-1 ring-indigo-200/70 dark:border-indigo-800 dark:ring-indigo-900/50'
                    : 'border-slate-200/90 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-950 px-2 py-0.5 font-semibold text-white dark:bg-indigo-600">
                    <Scale className="h-3 w-3" />
                    {t.senat}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    {t.aktenzeichen}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-indigo-500" />
                    {formatDateDe(t.hearingDate)} · {t.hearingTime}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      diff <= 14
                        ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {countdown}
                  </span>
                  {t.isDirectBetrVG && (
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                      Direktes BetrVG-Verfahren
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.subject}
                </h3>

                {t.vorinstanz && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <strong>Vorinstanz:</strong> {t.vorinstanz}
                  </p>
                )}

                <p className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:border-indigo-900/70 dark:bg-indigo-950/35 dark:text-slate-300">
                  <strong className="text-indigo-800 dark:text-indigo-300">BR-Voreinschätzung:</strong>{' '}
                  {t.brPreview}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {t.betrvgRefs.map((ref) => (
                      <a
                        key={ref.paragraph}
                        href={ref.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-950 dark:text-indigo-300"
                      >
                        {ref.paragraph}
                        <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                      </a>
                    ))}
                    {t.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyPrompt(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" /> Prompt kopiert
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-indigo-500" /> KI-Prompt
                        </>
                      )}
                    </button>
                    {t.sourceUrl && (
                      <a
                        href={t.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                      >
                        BAG-Termin
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          </div>

          {remainingCount > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + TERMINE_PAGE_SIZE)}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 shadow-xs transition-all hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/50"
              >
                Weitere {Math.min(TERMINE_PAGE_SIZE, remainingCount)} Termine laden (noch {remainingCount})
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filtered.length)}
                className="rounded-xl px-4 py-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                Alle {filtered.length} anzeigen
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
