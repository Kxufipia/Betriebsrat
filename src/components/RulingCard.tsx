import {
  Bookmark,
  BookmarkCheck,
  Building2,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Link2,
  Newspaper,
  Scale,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import type { Ruling } from '../types';
import { formatDateDe } from '../utils/format';

interface RulingCardProps {
  ruling: Ruling;
  isSaved: boolean;
  isNew: boolean;
  note?: string;
  copiedId: string | null;
  copiedLinkId: string | null;
  onToggleSave: (id: string) => void;
  onCopyProtocol: (ruling: Ruling) => void;
  onCopyLink: (ruling: Ruling) => void;
  onSelect: (ruling: Ruling) => void;
  onSelectIndustry?: (industry: string) => void;
}

const RELEVANCE_STYLES: Record<Ruling['relevance'], { badge: string; label: string; dot: string }> = {
  hoch: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/70',
    label: 'Hohe BR-Relevanz',
    dot: 'bg-rose-500 dark:bg-rose-400',
  },
  mittel: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70',
    label: 'Mittlere Relevanz',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  gering: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    label: 'Zur Kenntnis',
    dot: 'bg-slate-400',
  },
};

const COURT_STYLES: Record<Ruling['courtLevel'], string> = {
  BAG: 'bg-indigo-950 text-white dark:bg-indigo-600 dark:text-white',
  EuGH: 'bg-blue-700 text-white dark:bg-blue-600 dark:text-white',
  LAG: 'bg-slate-800 text-white dark:bg-slate-700 dark:text-slate-100',
  ArbG: 'bg-teal-700 text-white dark:bg-teal-600 dark:text-white',
};

export function RulingCard({
  ruling,
  isSaved,
  isNew,
  note,
  copiedId,
  copiedLinkId,
  onToggleSave,
  onCopyProtocol,
  onCopyLink,
  onSelect,
  onSelectIndustry,
}: RulingCardProps) {
  const rel = RELEVANCE_STYLES[ruling.relevance];
  const isCopied = copiedId === ruling.id;
  const isLinkCopied = copiedLinkId === ruling.id;
  const industries = ruling.industries && ruling.industries.length > 0 ? ruling.industries : ['Branchenübergreifend'];
  const trimmedNote = note?.trim();

  return (
    <article
      className={`group rounded-2xl border bg-white p-5 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md dark:bg-slate-900 dark:hover:border-indigo-500/60 dark:hover:shadow-indigo-950/30 ${
        isNew
          ? 'border-emerald-300/90 ring-1 ring-emerald-200/70 dark:border-emerald-700/80 dark:ring-emerald-900/50'
          : 'border-slate-200/90 dark:border-slate-800'
      }`}
    >
      {/* Top Meta Row */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        {isNew && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950">
            <Sparkles className="h-3 w-3" />
            NEU
          </span>
        )}

        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold tracking-wide ${COURT_STYLES[ruling.courtLevel]}`}>
          <Scale className="h-3 w-3" />
          {ruling.courtLevel}
        </span>

        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {ruling.aktenzeichen}
        </span>

        <span className="text-slate-500 dark:text-slate-400">{formatDateDe(ruling.date)}</span>

        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium ${rel.badge}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${rel.dot}`} />
          {rel.label} ({ruling.relevanceScore}/5)
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
            ruling.documentStage === 'volltext'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
          }`}
          title={
            ruling.documentStage === 'volltext'
              ? 'Volltext liegt vor'
              : 'Aktuelle Pressemitteilung – Volltext wird automatisch nachgezogen, sobald veröffentlicht'
          }
        >
          {ruling.documentStage === 'volltext' ? (
            <>
              <FileText className="h-3 w-3" /> Volltext
            </>
          ) : (
            <>
              <Newspaper className="h-3 w-3" /> Pressemitteilung
            </>
          )}
        </span>
      </div>

      {/* Headline */}
      <button
        type="button"
        onClick={() => onSelect(ruling)}
        className="text-left focus:outline-none"
      >
        <h2 className="text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
          {ruling.headline}
        </h2>
      </button>

      {/* Summary */}
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {ruling.summary}
      </p>

      {/* BR-Bedeutung Highlight */}
      <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 dark:border-indigo-900/70 dark:bg-indigo-950/40">
        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
          Bedeutung für den Betriebsrat
        </div>
        <p className="mt-0.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          {ruling.brImpact}
        </p>
      </div>

      {/* Personal BR Note Preview */}
      {trimmedNote && (
        <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
          <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="line-clamp-2">
            <strong>Eigene Notiz:</strong> {trimmedNote}
          </p>
        </div>
      )}

      {/* Tags: BetrVG + Industries + Topics */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        {ruling.betrvgRefs.map((ref) => (
          <a
            key={ref.paragraph}
            href={ref.url}
            target="_blank"
            rel="noreferrer"
            title={`${ref.paragraph}: ${ref.title} (gesetze-im-internet.de)`}
            className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800/80 dark:bg-slate-950 dark:text-indigo-300 dark:hover:bg-indigo-950/70"
          >
            {ref.paragraph}
            <ExternalLink className="h-2.5 w-2.5 opacity-60" />
          </a>
        ))}

        {industries.map((ind) => (
          <button
            key={ind}
            type="button"
            onClick={() => onSelectIndustry?.(ind)}
            title={`Nach Branche "${ind}" filtern`}
            className="inline-flex items-center gap-1 rounded-md border border-teal-200/90 bg-teal-50/70 px-2 py-0.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100 dark:border-teal-800/70 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:bg-teal-950/80"
          >
            <Building2 className="h-3 w-3 opacity-75" />
            {ind}
          </button>
        ))}

        {ruling.topics.map((topic) => (
          <span
            key={topic}
            className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          >
            {topic}
          </span>
        ))}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleSave(ruling.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isSaved
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-500/60 dark:bg-indigo-950/70 dark:text-indigo-200'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5" /> Für Sitzung gemerkt
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" /> Merken
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onCopyProtocol(ruling)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Kopiert!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Protokoll-Text
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onCopyLink(ruling)}
            title="Direktlink zu diesem Urteil kopieren"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isLinkCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Link kopiert
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" /> Teilen
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelect(ruling)}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          BR-Analyse & Vorlagen
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
