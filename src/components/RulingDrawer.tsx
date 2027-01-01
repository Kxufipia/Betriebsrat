import { useEffect } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileWarning,
  MessageSquareQuote,
  Scale,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { Ruling } from '../types';
import { formatDateDe } from '../utils/format';

interface RulingDrawerProps {
  ruling: Ruling | null;
  isSaved: boolean;
  copiedId: string | null;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onCopyProtocol: (ruling: Ruling) => void;
}

export function RulingDrawer({
  ruling,
  isSaved,
  copiedId,
  onClose,
  onToggleSave,
  onCopyProtocol,
}: RulingDrawerProps) {
  useEffect(() => {
    if (!ruling) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [ruling, onClose]);

  if (!ruling) return null;

  const isCopied = copiedId === ruling.id;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[2px] dark:bg-black/70"
      onClick={onClose}
    >
      <aside
        className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl dark:border-l dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
        aria-label="Urteilsdetails"
      >
        {/* Sticky Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded bg-indigo-950 px-2 py-0.5 font-semibold text-white dark:bg-indigo-600">
                <Scale className="h-3 w-3" /> {ruling.court}
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                {ruling.aktenzeichen}
              </span>
              <span className="text-slate-500 dark:text-slate-400">{formatDateDe(ruling.date)}</span>
              {ruling.ecli && (
                <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">{ruling.ecli}</span>
              )}
            </div>
            <h2 className="mt-2 text-xl font-bold leading-snug text-slate-900 dark:text-slate-100">
              {ruling.headline}
            </h2>
            {ruling.industries && ruling.industries.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ruling.industries.map((ind) => (
                  <span
                    key={ind}
                    className="inline-flex items-center gap-1 rounded-md border border-teal-200/90 bg-teal-50/70 px-2 py-0.5 text-[11px] font-medium text-teal-800 dark:border-teal-800/70 dark:bg-teal-950/50 dark:text-teal-300"
                  >
                    <Building2 className="h-3 w-3 opacity-75" />
                    {ind}
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={ruling.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              Originalentscheidung ({ruling.sourceName})
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => onToggleSave(ruling.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                isSaved
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-500/60 dark:bg-indigo-950/70 dark:text-indigo-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              {isSaved ? 'Für BR-Sitzung gemerkt' : 'Für BR-Sitzung merken'}
            </button>

            <button
              type="button"
              onClick={() => onCopyProtocol(ruling)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {isCopied ? 'Protokoll-Baustein kopiert' : 'Protokoll-Baustein kopieren'}
            </button>
          </div>

          {/* 1. Klartext-Zusammenfassung */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Worum ging es? (Klartext)
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">{ruling.summary}</p>
          </section>

          {/* 2. BR-Bedeutung */}
          <section className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-800/70 dark:bg-indigo-950/50">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-300">
              Was bedeutet das für den Betriebsrat?
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100">{ruling.brImpact}</p>
          </section>

          {/* 3. Handlungsempfehlungen */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Konkrete Handlungsempfehlungen / Checkliste
            </h3>
            <ul className="mt-2 space-y-2">
              {ruling.actionItems.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-sm text-slate-800 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 4. Betroffene BetrVG-Paragraphen */}
          {ruling.betrvgRefs.length > 0 && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Betroffene BetrVG-Paragraphen
              </h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {ruling.betrvgRefs.map((ref) => (
                  <a
                    key={ref.paragraph}
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/40"
                  >
                    <div>
                      <div className="text-sm font-bold text-indigo-800 dark:text-indigo-300">{ref.paragraph}</div>
                      <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{ref.title}</div>
                    </div>
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* 5. BV-Radar */}
          {ruling.affectedBVs.length > 0 && (
            <section>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <FileWarning className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                BV-Radar: Mögliche betroffene Betriebsvereinbarungen
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {ruling.affectedBVs.map((bv) => (
                  <span
                    key={bv}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200"
                  >
                    {bv}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* 6. Argumentationshilfe */}
          <section className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/40">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
              Argumentationshilfe fürs Monatsgespräch
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-emerald-950 dark:text-emerald-100">
              {ruling.argumentationTip}
            </p>
          </section>

          {/* 7. Wörtliches Kernzitat */}
          {ruling.keyQuote && (
            <section>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <MessageSquareQuote className="h-3.5 w-3.5" />
                Auszug aus dem Originaltext
              </h3>
              <blockquote className="mt-2 border-l-4 border-slate-300 bg-slate-50 py-2.5 pl-4 pr-3 text-sm italic leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
                „{ruling.keyQuote}“
              </blockquote>
            </section>
          )}

          {/* Metadata & Disclaimer */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <div className="space-y-1">
                <p>
                  <strong className="text-slate-700 dark:text-slate-200">Hinweis:</strong> Automatisierte Aufbereitung (
                  {ruling.analysisMode === 'llm'
                    ? `KI-Analyse via ${ruling.analysisModel || 'LLM'}`
                    : 'Basis-Analyse via BetrVG-Regelwerk – für KI-Tiefenanalyse GEMINI_API_KEY setzen'}
                  ). Dies ist eine Informations- und Arbeitshilfe für Betriebsräte und ersetzt keine
                  Rechtsberatung im Sinne des RDG.
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Originaltitel: {ruling.originalTitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
