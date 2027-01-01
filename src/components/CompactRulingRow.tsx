import {
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronRight,
  Link2,
  Scale,
  StickyNote,
} from 'lucide-react';
import type { Ruling } from '../types';
import { formatDateDe } from '../utils/format';

interface CompactRulingRowProps {
  ruling: Ruling;
  isSaved: boolean;
  isNew: boolean;
  note?: string;
  copiedLinkId: string | null;
  onToggleSave: (id: string) => void;
  onCopyLink: (ruling: Ruling) => void;
  onSelect: (ruling: Ruling) => void;
}

const COURT_BADGE: Record<Ruling['courtLevel'], string> = {
  BAG: 'bg-indigo-950 text-white dark:bg-indigo-600',
  EuGH: 'bg-blue-700 text-white dark:bg-blue-600',
  LAG: 'bg-slate-800 text-white dark:bg-slate-700',
  ArbG: 'bg-teal-700 text-white dark:bg-teal-600',
};

const REL_DOT: Record<Ruling['relevance'], string> = {
  hoch: 'bg-rose-500 text-rose-700 dark:text-rose-300',
  mittel: 'bg-amber-500 text-amber-700 dark:text-amber-300',
  gering: 'bg-slate-400 text-slate-600 dark:text-slate-400',
};

export function CompactRulingRow({
  ruling,
  isSaved,
  isNew,
  note,
  copiedLinkId,
  onToggleSave,
  onCopyLink,
  onSelect,
}: CompactRulingRowProps) {
  const hasNote = Boolean(note && note.trim());
  const linkCopied = copiedLinkId === ruling.id;

  return (
    <article
      className={`group flex min-w-0 flex-col gap-2 overflow-hidden rounded-xl border bg-white px-4 py-3 transition-all hover:border-indigo-300 hover:shadow-xs sm:flex-row sm:items-center sm:gap-3 dark:bg-slate-900 dark:hover:border-indigo-500/60 ${
        isNew
          ? 'border-emerald-300/90 dark:border-emerald-800/80'
          : 'border-slate-200/90 dark:border-slate-800'
      }`}
    >
      {/* Left Meta */}
      <div className="flex shrink-0 items-center gap-2 text-xs">
        <span
          className={`h-2 w-2 rounded-full ${REL_DOT[ruling.relevance].split(' ')[0]}`}
          title={`Relevanz: ${ruling.relevance} (${ruling.relevanceScore}/5)`}
        />
        <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${COURT_BADGE[ruling.courtLevel]}`}>
          <Scale className="h-2.5 w-2.5" />
          {ruling.courtLevel}
        </span>
        <span className="w-[104px] truncate font-mono text-[11px] text-slate-600 dark:text-slate-400">
          {ruling.aktenzeichen}
        </span>
        <span className="hidden w-[74px] text-[11px] text-slate-400 md:inline">
          {formatDateDe(ruling.date)}
        </span>
      </div>

      {/* Center Headline + Badges */}
      <button
        type="button"
        onClick={() => onSelect(ruling)}
        className="min-w-0 flex-1 overflow-hidden text-left focus:outline-none"
      >
        <div className="flex min-w-0 items-center gap-2">
          {isNew && (
            <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-emerald-500 dark:text-slate-950">
              NEU
            </span>
          )}
          <span className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
            {ruling.headline}
          </span>
          {hasNote && (
            <span
              title={`Eigene BR-Notiz: ${note}`}
              className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
            >
              <StickyNote className="h-2.5 w-2.5" />
              Notiz
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="md:hidden">{formatDateDe(ruling.date)} ·</span>
          <span>Relevanz {ruling.relevanceScore}/5</span>
          {ruling.betrvgRefs[0] && <span>· {ruling.betrvgRefs[0].paragraph}</span>}
          {ruling.topics[0] && <span>· {ruling.topics[0]}</span>}
        </div>
      </button>

      {/* Right Actions */}
      <div className="flex shrink-0 items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => onCopyLink(ruling)}
          title="Direktlink kopieren"
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {linkCopied ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Link2 className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleSave(ruling.id)}
          title={isSaved ? 'Von Merkliste entfernen' : 'Für Sitzung merken'}
          className={`rounded-lg p-1.5 transition-colors ${
            isSaved
              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
          }`}
        >
          {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => onSelect(ruling)}
          className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-indigo-600 hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-indigo-600 dark:hover:text-white"
        >
          Details
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
