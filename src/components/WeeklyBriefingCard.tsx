import { useState } from 'react';
import { CalendarDays, ChevronDown, ChevronRight, Lightbulb, Sparkles, TrendingUp } from 'lucide-react';
import type { Ruling, WeeklyBriefing } from '../types';

interface WeeklyBriefingCardProps {
  weekly: WeeklyBriefing;
  rulingsById: Map<string, Ruling>;
  onSelectRuling: (ruling: Ruling) => void;
}

export function WeeklyBriefingCard({
  weekly,
  rulingsById,
  onSelectRuling,
}: WeeklyBriefingCardProps) {
  const [expanded, setExpanded] = useState(false);

  const topRulings = weekly.topRulingIds
    .map((id) => rulingsById.get(id))
    .filter((r): r is Ruling => Boolean(r));

  if (topRulings.length === 0) return null;

  return (
    <section className="mb-3 overflow-hidden rounded-xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/90 via-white to-slate-50 shadow-xs dark:border-indigo-900/80 dark:from-indigo-950/45 dark:via-slate-900 dark:to-slate-900">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full flex-col items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-indigo-50/50 sm:flex-row sm:items-center sm:justify-between sm:gap-4 dark:hover:bg-indigo-950/30"
        aria-expanded={expanded}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              BR-Wochenrückblick (Top {topRulings.length})
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100/80 px-2 py-0.5 font-semibold normal-case text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
              <CalendarDays className="h-3 w-3" />
              {weekly.periodLabel}
            </span>
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
            {weekly.title}
          </h2>
          {!expanded && (
            <p className="mt-0.5 line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
              {weekly.intro}
            </p>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-800 dark:border-indigo-800 dark:bg-slate-950 dark:text-indigo-200">
          {expanded ? 'Einklappen' : 'Top 5 ansehen'}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-indigo-100 px-5 py-4 dark:border-indigo-900/60">
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {weekly.intro}
          </p>

          {/* Key Trends */}
          {weekly.keyTrends.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
                Trends:
              </span>
              {weekly.keyTrends.map((trend, idx) => (
                <span
                  key={idx}
                  className="rounded-lg border border-indigo-200/80 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-indigo-900 dark:bg-slate-950 dark:text-slate-200"
                >
                  {trend}
                </span>
              ))}
            </div>
          )}

          {/* Top 5 Clickable Rulings */}
          <ol className="space-y-2">
            {topRulings.map((r, idx) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onSelectRuling(r)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-left transition-all hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {r.headline}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {r.courtLevel} · {r.aktenzeichen} · Relevanz {r.relevanceScore}/5
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </li>
            ))}
          </ol>

          {/* Weekly Focus Tip */}
          {weekly.focusTip && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <strong>Sitzungs-Fokus:</strong> {weekly.focusTip}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
