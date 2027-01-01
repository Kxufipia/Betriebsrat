import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronRight,
  Copy,
  GraduationCap,
  MapPin,
  RotateCcw,
  Square,
  Users,
} from 'lucide-react';
import type { Ruling } from '../types';
import { FilterSelect } from '../components/FilterSelect';
import { copyToClipboard } from '../utils/clipboard';
import {
  BUNDESLAENDER,
  calculateBetrVGDeadline,
  calculateBrSize,
  calculateFreistellungen,
  formatLongDateDe,
} from '../utils/holidays';

interface RechnerPageProps {
  rulings: Ruling[];
  onSelectRuling: (ruling: Ruling) => void;
}

const TRAINING_CHECKLIST = [
  {
    id: 'ladungsfrist',
    label: 'Ordnungsgemäße Ladung zur BR-Sitzung inkl. konkretem Tagesordnungspunkt „Schulungsbeschluss § 37 Abs. 6 BetrVG“',
  },
  {
    id: 'erforderlichkeit',
    label: 'Erforderlichkeit begründet (Grundlagenseminar ODER konkreter betrieblicher Anlass für Spezialschulung dokumentiert)',
  },
  {
    id: 'verhaeltnismaessigkeit',
    label: 'Verhältnismäßigkeit der Kosten geprüft (Vergleichbare, ggf. ortsnahe/Online-Anbieter abgewogen)',
  },
  {
    id: 'zeitliche-lage',
    label: 'Betriebliche Notwendigkeiten bei der zeitlichen Lage berücksichtigt (§ 37 Abs. 6 S. 3 BetrVG)',
  },
  {
    id: 'mitteilung',
    label: 'Rechtzeitige schriftliche Mitteilung von Termin, Teilnehmer & Kosten an den Arbeitgeber beschlossen',
  },
  {
    id: 'beschluss',
    label: 'Förmlicher Mehrheitsbeschluss des Gremiums im Sitzungsprotokoll (§ 34 BetrVG) festgehalten',
  },
];

export function RechnerPage({ rulings, onSelectRuling }: RechnerPageProps) {
  // 1. Fristenrechner state
  const [receivedDate, setReceivedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [stateCode, setStateCode] = useState<string>('NW');

  // 2. BR-Größenrechner state
  const [employees, setEmployees] = useState<number>(250);

  // 3. Schulungsbeschluss Checkliste state
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const [copiedResolution, setCopiedResolution] = useState(false);

  const deadlines = useMemo(() => {
    return {
      extraordinary: calculateBetrVGDeadline(receivedDate, 3, stateCode),
      ordinary: calculateBetrVGDeadline(receivedDate, 7, stateCode),
      section99: calculateBetrVGDeadline(receivedDate, 7, stateCode),
    };
  }, [receivedDate, stateCode]);

  const brSize = calculateBrSize(employees);
  const freistellungen = calculateFreistellungen(employees);
  const hasBetriebsausschuss = brSize >= 9;
  const hasWirtschaftsausschuss = employees > 100;
  const hasSection99 = employees > 20;
  const electionType =
    employees < 5
      ? 'Kein BR (mind. 5 ständig Wahlberechtigte nötig)'
      : employees <= 100
        ? 'Vereinfachtes Wahlverfahren (§ 14a BetrVG, zwingend)'
        : employees <= 200
          ? 'Normales Wahlverfahren (vereinfachtes Verfahren per Vereinbarung mit AG möglich)'
          : 'Normales Wahlverfahren';

  const trainingRulings = useMemo(
    () =>
      rulings
        .filter((r) =>
          /schulung|37\s*abs\.\s*6|seminar|fortbildung|anwalt|fahrtkosten/i.test(
            `${r.headline} ${r.summary} ${r.betrvgRefs.map((b) => b.paragraph).join(' ')}`
          )
        )
        .slice(0, 3),
    [rulings]
  );

  const toggleCheck = (id: string) => {
    setCheckedItems((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const copyTrainingResolution = async () => {
    const text = [
      'MUSTER-BESCHLUSS: Entsendung zu einer Schulungsveranstaltung gem. § 37 Abs. 6 BetrVG',
      '',
      'TOP [NR]: Beschluss über die Teilnahme an der Schulung „[SEMINARTITEL]“',
      '',
      'Beschluss:',
      'Der Betriebsrat beschließt, das Betriebsratsmitglied [NAME] in der Zeit vom [VON] bis [BIS] zum Seminar „[SEMINARTITEL]“ (Anbieter: [ANBIETER], Ort/Online: [ORT], Seminargebühr: [BETRAG] € zzgl. etwaiger Reise-/Übernachtungskosten) gemäß § 37 Abs. 6 i. V. m. § 40 Abs. 1 BetrVG zu entsenden.',
      '',
      'Begründung der Erforderlichkeit:',
      '[Grundlagenwissen für die BR-Arbeit / Konkreter betrieblicher Anlass: z. B. anstehende Verhandlung einer BV zu ...]. Die betrieblichen Notwendigkeiten hinsichtlich der zeitlichen Lage sowie die Verhältnismäßigkeit der Kosten wurden im Gremium erörtert und berücksichtigt.',
      '',
      'Der/die Betriebsratsvorsitzende wird beauftragt, den Arbeitgeber unverzüglich schriftlich über Teilnahme, zeitliche Lage und voraussichtliche Kosten zu informieren.',
      '',
      'Abstimmungsergebnis: [JA] Ja-Stimmen, [NEIN] Nein-Stimmen, [ENTH] Enthaltungen.',
    ].join('\n');

    await copyToClipboard(text);
    setCopiedResolution(true);
    setTimeout(() => setCopiedResolution(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* 1. Anhörungsfristen-Rechner (§ 99 & § 102 BetrVG) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
          <CalendarDays className="h-4 w-4" />
          § 99 & § 102 BetrVG · inkl. § 193 BGB & Bundesland-Feiertage
        </div>
        <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
          Anhörungsfristen-Rechner
        </h2>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-400">
          Wähle das Zugangsdatum der <strong>vollständigen</strong> Anhörung beim Betriebsrat und
          dein Bundesland. Wochenenden und gesetzliche Feiertage am Fristende werden automatisch nach
          § 193 BGB auf den nächsten Werktag verschoben.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="hearing-received-date"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Zugang der vollständigen Anhörung
            </label>
            <input
              id="hearing-received-date"
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-indigo-500 dark:focus:bg-slate-950"
            />
          </div>

          <div>
            <span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Bundesland (für gesetzliche Feiertage)
            </span>
            <FilterSelect
              label="Bundesland wählen"
              icon={MapPin}
              value={stateCode}
              onChange={setStateCode}
              options={BUNDESLAENDER.map((b) => ({ value: b.code, label: b.name }))}
            />
          </div>
        </div>

        {/* Calculated Deadlines */}
        {deadlines.ordinary && deadlines.extraordinary && deadlines.section99 && (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/70 dark:bg-rose-950/40">
              <div className="text-[11px] font-bold uppercase tracking-wide text-rose-800 dark:text-rose-300">
                Außerordentliche Kündigung (3 Tage)
              </div>
              <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                {formatLongDateDe(deadlines.extraordinary.finalEnd)}
              </div>
              <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                § 102 Abs. 2 S. 3 BetrVG · Ablauf 24:00 Uhr
              </div>
              {deadlines.extraordinary.shiftedReason && (
                <div className="mt-2 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-medium text-rose-900 dark:bg-slate-950/70 dark:text-rose-200">
                  {deadlines.extraordinary.shiftedReason}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/70 dark:bg-indigo-950/40">
              <div className="text-[11px] font-bold uppercase tracking-wide text-indigo-800 dark:text-indigo-300">
                Ordentliche Kündigung (1 Woche)
              </div>
              <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                {formatLongDateDe(deadlines.ordinary.finalEnd)}
              </div>
              <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                § 102 Abs. 2 S. 1 BetrVG · Ablauf 24:00 Uhr
              </div>
              {deadlines.ordinary.shiftedReason && (
                <div className="mt-2 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-medium text-indigo-900 dark:bg-slate-950/70 dark:text-indigo-200">
                  {deadlines.ordinary.shiftedReason}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/70 dark:bg-amber-950/40">
              <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                Personelle Maßnahme § 99 (1 Woche)
              </div>
              <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                {formatLongDateDe(deadlines.section99.finalEnd)}
              </div>
              <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                § 99 Abs. 3 S. 1 BetrVG · Einstellung, Versetzung, Eingruppierung
              </div>
              {deadlines.section99.shiftedReason && (
                <div className="mt-2 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-medium text-amber-900 dark:bg-slate-950/70 dark:text-amber-200">
                  {deadlines.section99.shiftedReason}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span>
            Praxis-Tipp: Die Frist beginnt erst bei <strong>vollständiger</strong> Unterrichtung.
            Stellungnahmen dennoch möglichst vor Dienstschluss (mit 1 Tag Puffer) schriftlich gegen
            Empfangsbestätigung einreichen. Regionale Sonderfeiertage (z. B. Augsburger Friedensfest)
            gesondert prüfen.
          </span>
        </div>
      </section>

      {/* 2. BR-Größen- & Freistellungs-Rechner (§ 9 & § 38 BetrVG) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
          <Calculator className="h-4 w-4" />
          § 9, § 27, § 38, § 99, § 106 BetrVG
        </div>
        <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
          BR-Größen- & Freistellungs-Rechner
        </h2>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label
              htmlFor="employee-count-range"
              className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-indigo-500" />
                Regelmäßig beschäftigte Arbeitnehmer im Betrieb
              </span>
              <span className="font-mono text-sm font-bold text-indigo-700 dark:text-indigo-400">
                {employees.toLocaleString('de-DE')} AN
              </span>
            </label>
            <input
              id="employee-count-range"
              type="range"
              min={1}
              max={3000}
              step={1}
              value={Math.min(3000, employees)}
              onChange={(e) => setEmployees(Math.max(0, Number(e.target.value)))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div className="w-full sm:w-36">
            <label htmlFor="employee-count-num" className="sr-only">
              Anzahl Beschäftigte
            </label>
            <input
              id="employee-count-num"
              type="number"
              min={0}
              max={50000}
              value={employees}
              onChange={(e) => setEmployees(Math.max(0, Math.min(50000, Number(e.target.value) || 0)))}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-indigo-500 dark:focus:bg-slate-950"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-900/70 dark:bg-indigo-950/40">
            <div className="text-[11px] font-bold uppercase text-indigo-800 dark:text-indigo-300">
              BR-Mitglieder (§ 9)
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{brSize}</div>
            <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
              {brSize === 0 ? 'Erst ab 5 Wahlberechtigten' : 'Ordentliche Sitze'}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/70 dark:bg-emerald-950/40">
            <div className="text-[11px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
              Freistellungen (§ 38)
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
              {freistellungen}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
              {freistellungen === 0 ? 'Ab 200 AN (sonst § 37 Abs. 2)' : 'Voll freigestellte Sitze'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] font-bold uppercase text-slate-600 dark:text-slate-400">
              Ausschüsse (§ 27 / § 106)
            </div>
            <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white">
              Betriebsausschuss: {hasBetriebsausschuss ? 'Pflicht (ab 9 BR)' : 'Optional'}
            </div>
            <div className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
              Wirtschaftsausschuss: {hasWirtschaftsausschuss ? 'Pflicht (>100 AN)' : 'Nein (≤100 AN)'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] font-bold uppercase text-slate-600 dark:text-slate-400">
              Schwellen & Wahl
            </div>
            <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
              § 99 / § 111: {hasSection99 ? 'Anwendbar (>20 AN)' : 'Unter Schwelle (≤20 AN)'}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{electionType}</div>
          </div>
        </div>
      </section>

      {/* 3. Interaktive Schulungsbeschluss-Checkliste (§ 37 Abs. 6 BetrVG) */}
      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              <GraduationCap className="h-4 w-4" />
              § 37 Abs. 6 & § 40 BetrVG
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              Schulungsbeschluss-Checkliste ({checkedItems.length}/{TRAINING_CHECKLIST.length})
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {checkedItems.length > 0 && (
              <button
                type="button"
                onClick={() => setCheckedItems([])}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Zurücksetzen
              </button>
            )}
            <button
              type="button"
              onClick={copyTrainingResolution}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {copiedResolution ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Musterbeschluss kopiert!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Musterbeschluss kopieren
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {TRAINING_CHECKLIST.map((item) => {
            const done = checkedItems.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleCheck(item.id)}
                className={`flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors sm:text-sm ${
                  done
                    ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200'
                }`}
              >
                {done ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span className={done ? 'line-through opacity-80' : ''}>{item.label}</span>
              </button>
            );
          })}
        </div>

        {trainingRulings.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Aktuelle Urteile zu BR-Schulungen & Kosten (§ 37 / § 40 BetrVG)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {trainingRulings.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRuling(r)}
                  className="flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-indigo-500/60"
                >
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-800 dark:text-slate-200">
                    <span className="mr-1.5 font-mono text-indigo-700 dark:text-indigo-400">
                      {r.courtLevel} {r.aktenzeichen}
                    </span>
                    {r.headline}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
