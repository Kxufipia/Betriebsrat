import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  Search,
  Sparkles,
} from 'lucide-react';
import type { Ruling } from '../types';

interface BvTopic {
  id: string;
  title: string;
  lawBasis: string;
  mustHaves: string[];
  pitfalls: string[];
  matchRuling: (r: Ruling) => boolean;
}

const BV_TOPICS: BvTopic[] = [
  {
    id: 'it-ki',
    title: 'Rahmen-BV IT-Systeme & KI-Einsatz',
    lawBasis: '§ 87 Abs. 1 Nr. 6 BetrVG · DSGVO · EU AI Act',
    mustHaves: [
      'Verbindlicher Zustimmungsvorbehalt vor Einführung & wesentlichen Cloud-/KI-Updates',
      'Klares Verbot geheimer Leistungs- und Verhaltenskontrolle + Beweisverwertungsverbot',
      'Regelung zu Trainingsdaten, Transparenzpflichten & menschlicher Kontrolle bei KI-Tools',
      'Löschfristen, Zugriffsrechte & jährlicher System-Steckbrief für den BR',
    ],
    pitfalls: [
      'Dynamische Cloud-Updates (z. B. M365 Copilot) hebeln statische Alt-BVs aus',
      'Fehlende Regelung zu automatisierten Kennzahlen/Dashboards',
    ],
    matchRuling: (r) =>
      r.topics.includes('KI, IT & Datenschutz') ||
      r.affectedBVs.some((b) => /it|ki|datenschutz|zeiterfassung/i.test(b)) ||
      /online-zugriff|zeiterfassung|datenschutz|software|überwachung/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'arbeitszeit-schicht',
    title: 'BV Arbeitszeit, Gleitzeit & Schichtplanung',
    lawBasis: '§ 87 Abs. 1 Nr. 2 & 3 BetrVG · ArbZG',
    mustHaves: [
      'Klare Rahmenarbeitszeiten, Kern-/Funktionszeiten & Pausenkorridore',
      'Ampelkonten-Modell mit verbindlichen Ausgleichsmechanismen statt Verfall',
      'Ankündigungsfristen & Änderungsregeln für Schicht-/Personaleinsatzpläne (PEP)',
      'Klare Regeln für Überstunden, Zuschläge & kurzfristiges Einspringen',
    ],
    pitfalls: [
      'Unklare Kappungsgrenzen ohne reale Ausgleichsmöglichkeit (Verfallsrisiko)',
      'Eigenmächtige Plan-Abweichungen im Betrieb ohne klare Prozess-Regel',
    ],
    matchRuling: (r) =>
      r.topics.includes('Arbeitszeit & Urlaub') ||
      r.affectedBVs.some((b) => /arbeitszeit|schicht|gleitzeit|pep/i.test(b)),
  },
  {
    id: 'mobiles-arbeiten',
    title: 'BV Mobiles Arbeiten & Homeoffice',
    lawBasis: '§ 87 Abs. 1 Nr. 14, Nr. 6 & Nr. 7 BetrVG',
    mustHaves: [
      'Transparente Kriterien für berechtigte Stellen & Antrags-/Ablehnungsverfahren',
      'Klare Grenzen für Erreichbarkeit („Recht auf Nichterreichbarkeit“) & Arbeitszeit',
      'Ausstattung, IT-Sicherheit, Datenschutz & ergonomische Unterweisung',
      'Widerrufsgründe & angemessene Ankündigungsfristen bei Rückkehr ins Büro',
    ],
    pitfalls: [
      'Zuständigkeitskonflikt zwischen Gesamtbetriebsrat (§ 50 BetrVG) und örtlichem BR',
      'Versteckte Anwesenheitskontrolle über Chat-Status/Aktivitätsdaten',
    ],
    matchRuling: (r) =>
      r.affectedBVs.some((b) => /mobil|homeoffice|remote/i.test(b)) ||
      /mobiles arbeiten|homeoffice/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'zeiterfassung',
    title: 'BV Arbeitszeiterfassung',
    lawBasis: '§ 87 Abs. 1 Nr. 6 & Nr. 7 BetrVG · § 3 Abs. 2 Nr. 1 ArbSchG',
    mustHaves: [
      'Lückenlose, manipulationssichere Erfassung von Beginn, Ende & Dauer (inkl. Vertrauensarbeitszeit)',
      'Einfache Korrektur- und Nachtragungsprozesse ohne Sanktionsdruck',
      'Strenge Zugriffsbeschränkung für Führungskräfte & HR (kein Live-Tracking)',
      'Umgang mit Reise-, Wege-, Rüst- und Umkleidezeiten klar definieren',
    ],
    pitfalls: [
      'Permanenter Online-Zugriff des AG oder ungeschützter Zugriff auf Detaildaten',
      'Unklare Bewertung von Fahrzeiten bei wechselnden Einsatzorten (EuGH-Rechtsprechung)',
    ],
    matchRuling: (r) =>
      r.affectedBVs.some((b) => /zeiterfassung/i.test(b)) ||
      /zeiterfassung|fahrzeit/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'urlaub',
    title: 'BV Urlaubsgrundsätze & Urlaubsplanung',
    lawBasis: '§ 87 Abs. 1 Nr. 5 BetrVG · BUrlG',
    mustHaves: [
      'Verbindliche Genehmigungsfristen für Urlaubsanträge (z. B. 14 Tage)',
      'Faire soziale Kriterien bei zeitlichen Überschneidungen',
      'Jährliche schriftliche Mitwirkungs- & Hinweispflicht des AG auf Resturlaub',
      'Klare Regelungen zu Betriebsferien, Urlaubssperren & Übertragung',
    ],
    pitfalls: [
      'Fehlende Frist für Genehmigung lässt Beschäftigte monatelang im Unklaren',
      'Automatische Verfallsklauseln verstoßen oft gegen EuGH-/BAG-Urlaubsrecht',
    ],
    matchRuling: (r) =>
      r.affectedBVs.some((b) => /urlaub/i.test(b)) || /urlaub/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'bem',
    title: 'BV Betriebliches Eingliederungsmanagement (BEM)',
    lawBasis: '§ 87 Abs. 1 Nr. 7 BetrVG · § 167 Abs. 2 SGB IX',
    mustHaves: [
      'Datenschutzkonformes Einladungsschreiben mit klarem Hinweis auf Freiwilligkeit',
      'Beteiligung von BR, SBV (bei Schwerbehinderung) & optional Betriebsarzt',
      'Strenge Trennung von BEM-Akte und Personalakte (Löschfristen!)',
      'Strukturierter Maßnahmenkatalog (stufenweise Wiedereingliederung, Arbeitsplatzanpassung)',
    ],
    pitfalls: [
      'Weitergabe von AU-Daten oder Diagnosen ohne klare Rechtsgrundlage',
      'BEM-Gespräche als verdeckte „Krankenrückkehr-Druckgespräche“',
    ],
    matchRuling: (r) =>
      r.topics.includes('Arbeitsschutz & Gesundheit') ||
      r.affectedBVs.some((b) => /bem|gesundheit|eingliederung/i.test(b)) ||
      /au-bescheinigung|schwerbehind|arbeitsunfall/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'leiharbeit',
    title: 'BV Fremdpersonal, Leiharbeit & Befristungen',
    lawBasis: '§ 99, § 92, § 80 BetrVG · AÜG · TzBfG',
    mustHaves: [
      'Regelmäßige Auskunftspflicht des AG über Einsatzdauer, Quoten & Befristungen',
      'Überwachung der Überlassungshöchstdauer (18 Monate bzw. TV-Abweichung) & Equal Pay',
      'Regeln zu Übernahmeangeboten & interner Stellenausschreibung (§ 93 BetrVG)',
      'Klare Abgrenzung von Werk-/Dienstverträgen zur Arbeitnehmerüberlassung',
    ],
    pitfalls: [
      'Unklare Anrechnung von Vor-Einsatzzeiten und Unterbrechungsfristen (3 Monate + 1 Tag)',
      'Verdeckte Arbeitnehmerüberlassung bei IT-/Service-Werkverträgen',
    ],
    matchRuling: (r) =>
      r.topics.includes('Leiharbeit & Befristung') ||
      r.affectedBVs.some((b) => /leiharbeit|fremdpersonal|befrist/i.test(b)),
  },
  {
    id: 'verguetung-praemien',
    title: 'BV Betriebliche Lohngestaltung, Prämien & Zulagen',
    lawBasis: '§ 87 Abs. 1 Nr. 10 & 11 BetrVG · EntgTranspG',
    mustHaves: [
      'Nachvollziehbare, objektive Ziel- und Bemessungskriterien (keine Willkür)',
      'Transparenz über Berechnung, Auszahlungszeitpunkt & Teilzeit-/Krankheitsregeln',
      'Beachtung des Tarifvorrangs (§ 77 Abs. 3 BetrVG) & Gleichbehandlungsgrundsatzes',
      'Einblicksrechte des BR zur Kontrolle der fairen Umsetzung',
    ],
    pitfalls: [
      'Unklare Normenklarheit bei Zulagen-/Stichtagsklauseln führt zu Unwirksamkeit',
      'Diskriminierung von Teilzeitkräften oder befristet Beschäftigten',
    ],
    matchRuling: (r) =>
      r.topics.includes('Vergütung & Tarif') ||
      r.affectedBVs.some((b) => /lohn|prämie|vergütung|eingruppierung|zulage/i.test(b)),
  },
  {
    id: 'sozialplan',
    title: 'Interessenausgleich & Sozialplan',
    lawBasis: '§ 111, § 112, § 112a BetrVG',
    mustHaves: [
      'Abfindungsformel mit sozialen Faktoren (Betriebszugehörigkeit, Alter, Unterhalt, Schwerbehinderung)',
      'Regelungen zu Transfergesellschaft, Qualifizierung & Outplacement',
      'Härtefallfonds für besondere soziale Belastungen',
      'Fahrtkosten-/Umzugsausgleich bei Versetzungen statt Kündigung',
    ],
    pitfalls: [
      'Altersdiskriminierende Stichtags- oder Rentennähe-Kürzungen (AGG / EuGH!)',
      'Zu späte Einschaltung von Sachverständigen bei Umstrukturierungen',
    ],
    matchRuling: (r) =>
      r.betrvgRefs.some((b) => /§\s*(111|112)\b/i.test(b.paragraph)) ||
      r.affectedBVs.some((b) => /sozialplan|interessenausgleich/i.test(b)) ||
      /sozialplan|interessenausgleich/i.test(`${r.headline} ${r.summary}`),
  },
  {
    id: 'agg-gleichbehandlung',
    title: 'BV Gleichbehandlung, AGG-Beschwerdestelle & Kultur',
    lawBasis: '§ 75, § 80 Abs. 1 Nr. 7, § 87 Abs. 1 Nr. 1 BetrVG · AGG',
    mustHaves: [
      'Klar benannte, erreichbare Beschwerdestelle nach § 13 AGG mit festen Abläufen',
      'Schutz vor Maßregelung für Hinweisgeber & Betroffene',
      'Regelmäßige Sensibilisierung von Führungskräften & Auswahlrichtlinien (§ 95 BetrVG)',
      'Diskriminierungsfreie Stellenausschreibungen & Bewerbungsprozesse',
    ],
    pitfalls: [
      'AGG-Schadensersatz bei Diskriminierung kennt keine pauschale zeitliche Obergrenze (BAG!)',
      'Veraltete Auswahlkriterien oder fehlende SBV-Beteiligung bei Bewerbungen',
    ],
    matchRuling: (r) =>
      r.topics.includes('Gleichbehandlung & AGG') ||
      r.affectedBVs.some((b) => /agg|gleichbehandlung|auswahl/i.test(b)),
  },
];

function buildBvAuditPrompt(bv: BvTopic, linkedRulings: Ruling[]): string {
  const rulingsList =
    linkedRulings.length > 0
      ? linkedRulings
          .map((r) => `- ${r.courtLevel} ${r.aktenzeichen} (${r.date}): ${r.headline} – ${r.brImpact}`)
          .join('\n')
      : '- Bitte aktuelle BAG- und EuGH-Rechtsprechung zu diesem Themenfeld heranziehen.';

  return [
    `Du bist Fachreferent für deutsches Betriebsverfassungs- und Arbeitsrecht. Ich möchte unsere anonymisierte Betriebsvereinbarung zum Thema „${bv.title}“ (${bv.lawBasis}) prüfen lassen.`,
    '',
    '=== AKTUELLE RECHTSPRECHUNG & PRÜF-MASSSTÄBE ===',
    rulingsList,
    '',
    'Typische Muss-Inhalte:',
    ...bv.mustHaves.map((m) => `- ${m}`),
    '',
    'Typische rechtliche Stolperfallen:',
    ...bv.pitfalls.map((p) => `- ${p}`),
    '',
    '=== DEINE AUFGABE ===',
    'Prüfe den folgenden (anonymisierten!) Text unserer Betriebsvereinbarung systematisch:',
    '1. Welche wichtigen Schutz- oder Mitbestimmungsregelungen fehlen oder sind zu vage (Normenklarheit)?',
    '2. Wo gibt es Widersprüche zur aktuellen BAG-/LAG-/EuGH-Rechtsprechung oder zu Gesetzen (BetrVG, ArbZG, DSGVO, AGG)?',
    '3. Mache konkrete, ausgewogene Formulierungsvorschläge für Nachverhandlungen mit dem Arbeitgeber.',
    '',
    'HINWEIS: Bitte vor dem Einfügen Firmennamen, Personen- und interne Daten vollständig anonymisieren!',
    '',
    '=== HIER ANONYMISIERTEN BV-TEXT EINFÜGEN ===',
    '[Text deiner Betriebsvereinbarung hier einfügen]',
  ].join('\n');
}

interface BvRadarPageProps {
  rulings: Ruling[];
  onSelectRuling: (ruling: Ruling) => void;
}

export function BvRadarPage({ rulings, onSelectRuling }: BvRadarPageProps) {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return BV_TOPICS;
    return BV_TOPICS.filter((bv) =>
      `${bv.title} ${bv.lawBasis} ${bv.mustHaves.join(' ')} ${bv.pitfalls.join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [search]);

  const handleCopyAuditPrompt = async (bv: BvTopic, linked: Ruling[]) => {
    const text = buildBvAuditPrompt(bv, linked);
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
    setCopiedId(bv.id);
    setTimeout(() => setCopiedId((cur) => (cur === bv.id ? null : cur)), 2200);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
          <FileCheck2 className="h-4 w-4" />
          Top-10-Betriebsvereinbarungen · Verknüpft mit Live-Urteilen
        </div>
        <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
          BV-Radar & Betriebsvereinbarungs-Checklisten
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
          Die 10 wichtigsten Betriebsvereinbarungen im Überblick – mit Muss-Inhalten, typischen
          Stolperfallen, automatisch zugeordneten aktuellen Urteilen und einem fertigen{' '}
          <strong>Copy-Paste KI-Prüf-Prompt</strong> für eure anonymisierte BV.
        </p>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="BV-Thema durchsuchen (z. B. KI, Arbeitszeit, BEM, Urlaub, Sozialplan, Leiharbeit) ..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </section>

      <div className="grid gap-4">
        {filtered.map((bv) => {
          const linked = rulings.filter(bv.matchRuling).slice(0, 4);
          const isCopied = copiedId === bv.id;

          return (
            <article
              key={bv.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                    {bv.lawBasis}
                  </div>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                    {bv.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyAuditPrompt(bv, linked)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> KI-Prüf-Prompt kopiert!
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" /> KI-Prüf-Prompt für eigene BV
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Muss-Inhalte & Checkpunkte
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {bv.mustHaves.map((m, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 dark:border-amber-900/70 dark:bg-amber-950/30">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Typische Stolperfallen
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {bv.pitfalls.map((p, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {linked.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Betroffene aktuelle Urteile im Radar ({linked.length})
                  </div>
                  <div className="grid gap-1.5">
                    {linked.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onSelectRuling(r)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-indigo-500/60"
                      >
                        <span className="min-w-0 truncate font-semibold text-slate-800 dark:text-slate-200">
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
