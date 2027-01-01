import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Gavel,
  Scale,
  Search,
} from 'lucide-react';
import type { Ruling } from '../types';

type ParticipationLevel =
  | 'Zwingende Mitbestimmung'
  | 'Zustimmungsverweigerung'
  | 'Anhörung'
  | 'Beratung & Sozialplan'
  | 'Eigenrecht des BR';

interface CompassScenario {
  id: string;
  situation: string;
  keywords: string[];
  level: ParticipationLevel;
  lawLabel: string;
  lawUrl: string;
  deadline: string;
  einigungsstelle: string;
  whatToDo: string[];
  watchOut: string;
  matchRuling: (r: Ruling) => boolean;
}

const SCENARIOS: CompassScenario[] = [
  {
    id: 'it-ki-software',
    situation: 'Neues IT-Tool, KI-System, Software-Update oder Zeiterfassung wird eingeführt',
    keywords: ['IT', 'KI', 'Software', 'Überwachung', 'Microsoft 365', 'Kamera', 'Zeiterfassung', 'Tracking'],
    level: 'Zwingende Mitbestimmung',
    lawLabel: '§ 87 Abs. 1 Nr. 6 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__87.html',
    deadline: 'Keine Frist – Arbeitgeber darf NICHT einseitig einführen!',
    einigungsstelle: 'Ja (§ 87 Abs. 2, § 76 BetrVG) + Unterlassungsanspruch',
    whatToDo: [
      'Vollständige Systembeschreibung, Datenflüsse & Auswertungsmöglichkeiten gem. § 80 Abs. 2 BetrVG anfordern.',
      'Prüfen, ob Verhaltens- oder Leistungsdaten technisch erfassbar sind (objektive Eignung genügt!).',
      'Regelungen zu Zweckbindung, Verwertungsverbot, Zugriffsrechten & KI-Transparenz in Rahmen-BV IT/KI verankern.',
      'Bei Bedarf externen IT-/Datenschutz-Sachverständigen nach § 80 Abs. 3 BetrVG hinzuziehen.',
    ],
    watchOut: 'Bereits die objektive Eignung zur Leistungskontrolle löst Mitbestimmung aus – selbst wenn der AG versichert, Daten nicht auszuwerten.',
    matchRuling: (r) =>
      r.topics.includes('KI, IT & Datenschutz') ||
      r.betrvgRefs.some((b) => /87.*Nr\.\s*6/i.test(b.paragraph)) ||
      /zeiterfassung|online-zugriff|überwachung|datenschutz|software|it-system/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'arbeitszeit-schicht',
    situation: 'Änderung von Arbeitszeiten, Schichtplänen, Dienstplänen oder Gleitzeit',
    keywords: ['Arbeitszeit', 'Schicht', 'Dienstplan', 'Gleitzeit', 'PEP', 'Pausen', 'Verteilung'],
    level: 'Zwingende Mitbestimmung',
    lawLabel: '§ 87 Abs. 1 Nr. 2 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__87.html',
    deadline: 'Keine Frist – ohne Zustimmung/BV keine wirksame Einführung',
    einigungsstelle: 'Ja (§ 87 Abs. 2 BetrVG) + Initiativrecht des BR',
    whatToDo: [
      'Einhaltung des Arbeitszeitgesetzes (ArbZG: Höchstarbeitszeit, 11h Ruhezeit, Pausen) prüfen.',
      'Ankündigungsfristen für Dienst-/Schichtpläne und faire Verteilung verbindlich regeln.',
      'Abweichungen vom mitbestimmten Einsatzplan nur mit BR-Zustimmung zulassen.',
    ],
    watchOut: 'Der BR hat ein eigenes Initiativrecht – ihr könnt auch von euch aus eine BV Arbeitszeit verlangen.',
    matchRuling: (r) =>
      r.betrvgRefs.some((b) => /87.*Nr\.\s*2/i.test(b.paragraph)) ||
      /schicht|personaleinsatz|arbeitszeit|fahrzeit/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'ueberstunden-kurzarbeit',
    situation: 'Überstunden, Mehrarbeit oder Kurzarbeit sollen angeordnet werden',
    keywords: ['Überstunden', 'Mehrarbeit', 'Kurzarbeit', 'Sonderschicht', 'Samstagsarbeit'],
    level: 'Zwingende Mitbestimmung',
    lawLabel: '§ 87 Abs. 1 Nr. 3 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__87.html',
    deadline: 'Vorherige Zustimmung erforderlich (auch bei freiwilligen Überstunden!)',
    einigungsstelle: 'Ja (§ 87 Abs. 2 BetrVG)',
    whatToDo: [
      'Prüfen, ob ein konkreter kollektiver Bedarf besteht und Alternativen (z. B. Neueinstellung) geprüft wurden.',
      'Freizeitausgleich, Zuschläge und Obergrenzen für Arbeitszeitkonten sichern.',
      'Auch „freiwillig“ geleistete Überstunden dürfen ohne BR-Beteiligung nicht geduldet werden.',
    ],
    watchOut: 'Ohne BR-Zustimmung fehlt dem AG die rechtliche Grundlage zur Anordnung von Überstunden oder Kurzarbeit.',
    matchRuling: (r) =>
      r.betrvgRefs.some((b) => /87.*Nr\.\s*3/i.test(b.paragraph)) ||
      /überstunden|mehrarbeit|kurzarbeit/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'mobiles-arbeiten',
    situation: 'Mobiles Arbeiten / Homeoffice einführen, einschränken oder Rückkehr ins Büro',
    keywords: ['Homeoffice', 'Mobiles Arbeiten', 'Remote', 'Return to Office', 'Telearbeit'],
    level: 'Zwingende Mitbestimmung',
    lawLabel: '§ 87 Abs. 1 Nr. 14 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__87.html',
    deadline: 'Vor Ausgestaltung / Änderung der Rahmenbedingungen',
    einigungsstelle: 'Ja für das „Wie“ (Ausgestaltung), nicht für das „Ob“',
    whatToDo: [
      'Klären, ob der AG mobiles Arbeiten grundsätzlich anbietet („Ob“ ist frei, „Wie“ zwingend mitbestimmt!).',
      'Kriterien für berechtigte Tätigkeiten, Tage-Quoten, Erreichbarkeit, Arbeitsschutz & Ausstattung regeln.',
      'Prüfen, ob GBR oder örtlicher BR zuständig ist (§ 50 BetrVG!).',
    ],
    watchOut: 'Bei unternehmensweiten Konzepten genau prüfen, ob der Gesamtbetriebsrat (§ 50 BetrVG) oder der örtliche BR zuständig ist.',
    matchRuling: (r) => /mobiles arbeiten|homeoffice|remote/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'urlaub',
    situation: 'Urlaubsgrundsätze, Betriebsferien oder Streit um einzelne Urlaubsanträge',
    keywords: ['Urlaub', 'Betriebsferien', 'Urlaubsplan', 'Urlaubssperre', 'Resturlaub'],
    level: 'Zwingende Mitbestimmung',
    lawLabel: '§ 87 Abs. 1 Nr. 5 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__87.html',
    deadline: 'Vor Festlegung von Grundsätzen, Sperren oder Betriebsferien',
    einigungsstelle: 'Ja – sogar bei einzelnen strittigen Urlaubsanträgen (§ 87 Abs. 1 Nr. 5 HS 2)',
    whatToDo: [
      'Soziale Auswahlkriterien (z. B. schulpflichtige Kinder, Erholungsbedarf) fair in einer BV Urlaub regeln.',
      'Verfalls- und Hinweispflichten des Arbeitgebers nach EuGH/BAG-Rechtsprechung überwachen.',
      'Bei Einzelfall-Streit zwischen AG und AN rechtzeitig vermitteln (nicht erst rückwirkend!).',
    ],
    watchOut: 'Für bereits abgelaufene Zeiträume (rückwirkende Urlaubsgenehmigung) greift die Einigungsstelle regelmäßig nicht mehr.',
    matchRuling: (r) =>
      r.betrvgRefs.some((b) => /87.*Nr\.\s*5/i.test(b.paragraph)) || /urlaub/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'kuendigung',
    situation: 'Arbeitgeber plant ordentliche oder fristlose Kündigung eines Beschäftigten',
    keywords: ['Kündigung', 'Fristlos', 'Abmahnung', 'Anhörung', 'Widerspruch', 'Sozialauswahl'],
    level: 'Anhörung',
    lawLabel: '§ 102 BetrVG (BR-Mitglieder: § 103 BetrVG)',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__102.html',
    deadline: '1 Woche (ordentlich) · 3 Tage (außerordentlich/fristlos)!',
    einigungsstelle: 'Nein – aber Widerspruch nach § 102 Abs. 3 stärkt Weiterbeschäftigungsanspruch!',
    whatToDo: [
      'Sofort Frist berechnen (siehe Tab „Fristen & Rechner“!) und Vollständigkeit der Anhörung prüfen.',
      'Betroffene Person nach § 102 Abs. 2 S. 4 BetrVG anhören.',
      'Schriftlichen Widerspruch (§ 102 Abs. 3: z. B. Sozialauswahl, Weiterbeschäftigungsmöglichkeit, Umschulung) sauber begründen.',
      'Bei Kündigung eines BR-Mitglieds: vorherige ZUSTIMMUNG nach § 103 BetrVG nötig!',
    ],
    watchOut: 'Eine ohne ordnungsgemäße BR-Anhörung ausgesprochene Kündigung ist nach § 102 Abs. 1 S. 3 BetrVG unwirksam!',
    matchRuling: (r) =>
      r.topics.includes('Kündigung') || r.betrvgRefs.some((b) => /§\s*(102|103)\b/i.test(b.paragraph)),
  },
  {
    id: 'personelle-einzelmassnahmen',
    situation: 'Einstellung, Versetzung, Ein-/Umgruppierung oder Einsatz von Leiharbeitnehmern',
    keywords: ['Einstellung', 'Versetzung', 'Eingruppierung', 'Leiharbeit', 'Zeitarbeit', 'AÜG'],
    level: 'Zustimmungsverweigerung',
    lawLabel: '§ 99 BetrVG (vorläufig: § 100 BetrVG)',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__99.html',
    deadline: '1 Woche ab vollständiger Unterrichtung (§ 99 Abs. 3 BetrVG)!',
    einigungsstelle: 'Nein – Arbeitsgericht (Zustimmungsersetzung § 99 Abs. 4)',
    whatToDo: [
      'Gilt in Betrieben mit in der Regel mehr als 20 wahlberechtigten Arbeitnehmern.',
      'Prüfen, ob alle Bewerbungsunterlagen & Eingruppierungsgrundlagen vollständig vorliegen.',
      'Verweigerungsgründe nach § 99 Abs. 2 (Gesetzes-/Tarifverstoß, fehlende interne Ausschreibung § 93, Benachteiligung, Überlassungshöchstdauer) schriftlich begründen.',
    ],
    watchOut: 'Verstreicht die 1-Wochen-Frist ohne schriftliche Antwort, gilt die Zustimmung automatisch als erteilt (§ 99 Abs. 3 S. 2)!',
    matchRuling: (r) =>
      r.betrvgRefs.some((b) => /§\s*(99|100)\b/i.test(b.paragraph)) ||
      /versetzung|eingruppierung|leiharbeit|überlassung/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'verguetung-praemien',
    situation: 'Lohngestaltung, Boni, Prämien, Zulagen oder neue Gehaltsmodelle',
    keywords: ['Lohn', 'Gehalt', 'Prämie', 'Bonus', 'Zulage', 'Tarif', 'Entgelt'],
    level: 'Zwingende Mitbestimmung',
    lawLabel: '§ 87 Abs. 1 Nr. 10 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__87.html',
    deadline: 'Vor Einführung/Änderung der Verteilungsgrundsätze',
    einigungsstelle: 'Ja für Verteilungsgrundsätze (nicht für die Gesamtdotierung bei freiwilligen Leistungen)',
    whatToDo: [
      'Tarifvorrang (§ 87 Abs. 1 Eingangssatz, § 77 Abs. 3 BetrVG) prüfen.',
      'Verteilungsgerechtigkeit, Transparenz und Diskriminierungsfreiheit (AGG / Entgelttransparenz) sicherstellen.',
      'Einblick in Bruttolohn- und Gehaltslisten nach § 80 Abs. 2 S. 2 BetrVG nutzen.',
    ],
    watchOut: 'Bei freiwilligen Zulagen bestimmt der AG den „Topf“ (Dotierungsrahmen), der BR aber zwingend die faire Verteilung!',
    matchRuling: (r) =>
      r.topics.includes('Vergütung & Tarif') || r.betrvgRefs.some((b) => /87.*Nr\.\s*10/i.test(b.paragraph)),
  },
  {
    id: 'gesundheit-bem',
    situation: 'Gesundheitsschutz, Gefährdungsbeurteilung, psychische Belastung oder BEM',
    keywords: ['Arbeitsschutz', 'Gesundheit', 'BEM', 'Gefährdungsbeurteilung', 'Krankheit', 'Unfall'],
    level: 'Zwingende Mitbestimmung',
    lawLabel: '§ 87 Abs. 1 Nr. 7 BetrVG · § 167 Abs. 2 SGB IX',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__87.html',
    deadline: 'Laufende Mitbestimmung & Initiativrecht',
    einigungsstelle: 'Ja (§ 87 Abs. 2 BetrVG)',
    whatToDo: [
      'Aktualität der Gefährdungsbeurteilung (inkl. psychischer Belastungen nach § 5 ArbSchG) einfordern.',
      'BEM-Prozess gemeinsam mit SBV fair, vertraulich und datenschutzkonform in einer BV regeln.',
      'Themen regelmäßig im Arbeitsschutzausschuss (ASA) einbringen.',
    ],
    watchOut: 'Der BR hat ein starkes Initiativrecht bei Gefährdungsbeurteilungen und Schutzmaßnahmen.',
    matchRuling: (r) =>
      r.topics.includes('Arbeitsschutz & Gesundheit') ||
      r.betrvgRefs.some((b) => /87.*Nr\.\s*7|178/i.test(b.paragraph)),
  },
  {
    id: 'betriebsaenderung',
    situation: 'Personalabbau, Standortschließung, Spaltung oder wesentliche Umstrukturierung',
    keywords: ['Betriebsänderung', 'Sozialplan', 'Interessenausgleich', 'Personalabbau', 'Schließung', 'Outsourcing'],
    level: 'Beratung & Sozialplan',
    lawLabel: '§ 111, § 112 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__111.html',
    deadline: 'Rechtzeitige & umfassende Unterrichtung VOR Umsetzung!',
    einigungsstelle: 'Sozialplan erzwingbar (§ 112 Abs. 4); Interessenausgleich verhandelbar + Nachteilsausgleich (§ 113)',
    whatToDo: [
      'Gilt in Unternehmen mit in der Regel mehr als 20 wahlberechtigten Arbeitnehmern.',
      'Sofort vollständige wirtschaftliche Unterlagen anfordern (ggf. über Wirtschaftsausschuss § 106).',
      'Sachverständigen (§ 111 S. 2 BetrVG ab >300 AN sogar ohne vorherige Zustimmung des AG!) hinzuziehen.',
      'Auf Nachteilsausgleich (§ 113 BetrVG) achten, falls AG ohne Interessenausgleichsversuch handelt.',
    ],
    watchOut: 'Auch ein neu gewählter Betriebsrat kann noch Anspruch auf Sozialplanverhandlungen haben, wenn die Umsetzung erst danach beginnt!',
    matchRuling: (r) =>
      r.betrvgRefs.some((b) => /§\s*(111|112)\b/i.test(b.paragraph)) ||
      /sozialplan|interessenausgleich|betriebsänderung/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'ordnung-verhalten',
    situation: 'Verhaltensregeln, Kleiderordnung, Rauchverbot, Taschenkontrollen, Ethik-Richtlinien',
    keywords: ['Ordnung', 'Kleidung', 'Verhalten', 'Kontrolle', 'Ethik', 'Compliance', 'Whistleblowing'],
    level: 'Zwingende Mitbestimmung',
    lawLabel: '§ 87 Abs. 1 Nr. 1 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__87.html',
    deadline: 'Vor Erlass betrieblicher Verhaltensregeln',
    einigungsstelle: 'Ja (§ 87 Abs. 2 BetrVG)',
    whatToDo: [
      'Unterscheiden zwischen mitbestimmungsfreiem Arbeitsverhalten (was/wie gearbeitet wird) und mitbestimmungspflichtigem Ordnungsverhalten (Zusammenleben im Betrieb).',
      'Hinweisgebersysteme (HinSchG), AGG-Beschwerdestellen und Torkontrollen verbindlich regeln.',
    ],
    watchOut: 'Einseitige Compliance- oder Verhaltens-Richtlinien sind oft ganz oder teilweise unwirksam, wenn der BR nicht beteiligt wurde.',
    matchRuling: (r) =>
      r.betrvgRefs.some((b) => /87.*Nr\.\s*1\b|§\s*75\b/i.test(b.paragraph)) ||
      /diskriminierung|agg|kirchenaustritt/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'br-schulung-wahl',
    situation: 'BR-Schulungen, Sachmittel, Rechtsanwalt, Freistellung oder BR-Wahl',
    keywords: ['Schulung', 'Seminar', 'Anwalt', 'Kosten', 'Wahl', 'Wählerliste', 'Abmahnung BR'],
    level: 'Eigenrecht des BR',
    lawLabel: '§ 37 Abs. 6, § 40, §§ 19–20 BetrVG',
    lawUrl: 'https://www.gesetze-im-internet.de/betrvg/__37.html',
    deadline: 'Ordnungsgemäßer BR-Beschluss VOR Buchung / Beauftragung!',
    einigungsstelle: 'Nein – Durchsetzung über Arbeitsgericht (Beschlussverfahren)',
    whatToDo: [
      'Grundlagenschulungen (BetrVG, Arbeitsrecht) sind für neue BR-Mitglieder regelmäßig ohne Einzelbegründung erforderlich.',
      'Bei Spezialschulungen immer den konkreten betrieblichen Anlass sauber im Beschluss protokollieren!',
      'Bei Kostenübernahme / Anwalt (§ 40 BetrVG): Erforderlichkeit & Verhältnismäßigkeit (inkl. Reisekosten) dokumentieren.',
    ],
    watchOut: 'Ohne ordnungsgemäßen BR-Beschluss auf korrekt geladener Sitzung trägt im Zweifel das einzelne Mitglied das Kostenrisiko!',
    matchRuling: (r) =>
      r.topics.includes('Betriebsrat & Freistellung') ||
      r.betrvgRefs.some((b) => /§\s*(19|20|37|40|78)\b/i.test(b.paragraph)),
  },
];

const LEVEL_BADGE: Record<ParticipationLevel, string> = {
  'Zwingende Mitbestimmung': 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/70',
  Zustimmungsverweigerung: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70',
  Anhörung: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800/70',
  'Beratung & Sozialplan': 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800/70',
  'Eigenrecht des BR': 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70',
};

interface MitbestimmungPageProps {
  rulings: Ruling[];
  onSelectRuling: (ruling: Ruling) => void;
}

export function MitbestimmungPage({ rulings, onSelectRuling }: MitbestimmungPageProps) {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<ParticipationLevel | 'ALL'>('ALL');

  const levels: (ParticipationLevel | 'ALL')[] = [
    'ALL',
    'Zwingende Mitbestimmung',
    'Zustimmungsverweigerung',
    'Anhörung',
    'Beratung & Sozialplan',
    'Eigenrecht des BR',
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SCENARIOS.filter((s) => {
      if (levelFilter !== 'ALL' && s.level !== levelFilter) return false;
      if (q) {
        const hay = `${s.situation} ${s.lawLabel} ${s.keywords.join(' ')} ${s.whatToDo.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [search, levelFilter]);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
          <Compass className="h-4 w-4" />
          Interaktiver BetrVG-Wegweiser
        </div>
        <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
          Mitbestimmungs-Kompass: Was gilt in welcher Situation?
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
          Suche nach einer konkreten Alltagssituation (z. B. <em>KI-Tool</em>, <em>Überstunden</em>,{' '}
          <em>Kündigung</em>, <em>Homeoffice</em>, <em>Schulung</em>) – inklusive Beteiligungsstufe,
          Fristen, Einigungsstelle und automatisch verknüpften Live-Urteilen aus dem Radar.
        </p>

        <div className="mt-4 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Situation oder Stichwort eingeben (z. B. Software, Schichtplan, Leiharbeit, Sozialplan) ..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500 dark:focus:bg-slate-950"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {levels.map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {lvl === 'ALL' ? 'Alle Beteiligungsstufen' : lvl}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4">
        {filtered.map((s) => {
          const matchingRulings = rulings.filter(s.matchRuling).slice(0, 3);
          return (
            <article
              key={s.id}
              className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${LEVEL_BADGE[s.level]}`}>
                  {s.level}
                </span>
                <a
                  href={s.lawUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/70 px-2 py-0.5 font-semibold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  <Scale className="h-3 w-3" />
                  {s.lawLabel}
                  <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                </a>
              </div>

              <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                {s.situation}
              </h3>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="flex items-center gap-1 font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-amber-500" />
                    Frist / Zeitpunkt
                  </div>
                  <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">{s.deadline}</p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="flex items-center gap-1 font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    <Gavel className="h-3.5 w-3.5 text-indigo-500" />
                    Durchsetzung / Einigungsstelle
                  </div>
                  <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">{s.einigungsstelle}</p>
                </div>
              </div>

              <ul className="mt-3 space-y-1.5">
                {s.whatToDo.map((step, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2 text-xs text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/35 dark:text-amber-200">
                <strong>Praxis-Hinweis:</strong> {s.watchOut}
              </div>

              {/* Automatically linked live rulings */}
              {matchingRulings.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Passende aktuelle Urteile im Radar ({matchingRulings.length})
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {matchingRulings.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onSelectRuling(r)}
                        className="flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/40"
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
            </article>
          );
        })}
      </div>
    </div>
  );
}
