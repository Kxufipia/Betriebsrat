import { useEffect, useState } from 'react';
import {
  Check,
  Database,
  ExternalLink,
  FileText,
  Scale,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { LEGAL_CONFIG } from '../config/legal';

export type LegalTab = 'hinweise' | 'datenschutz' | 'barrierefreiheit';

interface LegalModalProps {
  activeTab: LegalTab | null;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
  onClearAllLocalData: () => void;
}

export function LegalModal({
  activeTab,
  onChangeTab,
  onClose,
  onClearAllLocalData,
}: LegalModalProps) {
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    if (!activeTab) return;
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
  }, [activeTab, onClose]);

  if (!activeTab) return null;

  const handleClear = () => {
    onClearAllLocalData();
    setCleared(true);
    setTimeout(() => setCleared(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px] dark:bg-black/75"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          activeTab === 'hinweise'
            ? 'Nutzungshinweise'
            : activeTab === 'datenschutz'
              ? 'Datenschutzhinweise'
              : 'KI-Transparenz, Quellen & Barrierefreiheit'
        }
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header + Tabs */}
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Hinweise & Transparenz
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Hinweise">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hinweise'}
              onClick={() => onChangeTab('hinweise')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'hinweise'
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Nutzungshinweise
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'datenschutz'}
              onClick={() => onChangeTab('datenschutz')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'datenschutz'
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Datenschutz
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'barrierefreiheit'}
              onClick={() => onChangeTab('barrierefreiheit')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'barrierefreiheit'
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              KI-Transparenz, Quellen & Barrierefreiheit
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {activeTab === 'hinweise' && (
            <>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Privates / internes Informationsprojekt
                </h3>
                <p>
                  Diese Webseite ist ein rein privates, nicht-kommerzielles Informations- und
                  Arbeitswerkzeug für den persönlichen bzw. internen Gebrauch im Rahmen der
                  Betriebsratsarbeit. Es bestehen keinerlei geschäftliche, werbliche oder
                  entgeltliche Angebote.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Haftungs- & Rechtsberatungshinweis (RDG)
                </h3>
                <p>
                  Die Zusammenfassungen, Bewertungen, Branchen-Einordnungen und Mustervorlagen auf
                  dieser Seite werden automatisiert mit künstlicher Intelligenz (KI) auf Grundlage
                  amtlicher Gerichtsentscheidungen erstellt. Sie dienen ausschließlich als
                  Arbeitshilfe und stellen ausdrücklich <strong>keine Rechtsberatung</strong> im
                  Sinne des Rechtsdienstleistungsgesetzes (RDG) dar. Es wird keine Gewähr für
                  Vollständigkeit, Aktualität oder rechtliche Richtigkeit übernommen. Ziehen Sie im
                  konkreten Einzelfall stets die Originalentscheidung sowie Fachanwalt, Gewerkschaft
                  oder einen Sachverständigen nach § 80 Abs. 3 BetrVG hinzu.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Externe Links & Urheberrecht
                </h3>
                <p>
                  Diese Webseite verlinkt auf externe amtliche und offene Rechtsportale (u. a.
                  Bundesarbeitsgericht, Open Legal Data, EUR-Lex, gesetze-im-internet.de). Für die
                  Inhalte der verlinkten Seiten sind ausschließlich deren jeweilige Betreiber
                  verantwortlich. Amtliche Gerichtsentscheidungen sind als amtliche Werke gemäß
                  § 5 Abs. 1 UrhG gemeinfrei.
                </p>
              </section>
            </>
          )}

          {activeTab === 'datenschutz' && (
            <>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  1. Hosting über GitHub Pages & Server-Logfiles
                </h3>
                <p>
                  Diese rein statische Webseite wird über <strong>GitHub Pages</strong> bereitgestellt
                  ({LEGAL_CONFIG.hostingProvider}). Beim Aufruf der Webseite erhebt GitHub aus
                  technischen Gründen automatisch Verbindungsdaten in Server-Logfiles (u. a.
                  IP-Adresse, Datum und Uhrzeit des Zugriffs, aufgerufene Datei, Browsertyp/Version
                  und Betriebssystem), um die technische Sicherheit und Auslieferung zu
                  gewährleisten. Weitere Informationen:{' '}
                  <a
                    href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium text-indigo-700 underline dark:text-indigo-400"
                  >
                    GitHub Datenschutzerklärung <ExternalLink className="h-3 w-3" />
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2. Keine Cookies, kein Tracking, keine externen Webfonts
                </h3>
                <p>
                  Diese Webseite setzt <strong>keine Cookies</strong> ein, verwendet{' '}
                  <strong>keine Analyse- oder Marketing-Tools</strong> und lädt{' '}
                  <strong>keine externen Schriftarten</strong> (z. B. Google Fonts) von
                  Drittservern. Es werden zudem{' '}
                  <strong>keine personenbezogenen Daten von Besuchern an KI-Anbieter</strong>{' '}
                  übermittelt – die KI-Aufbereitung erfolgt zeitgesteuert im Hintergrund ausschließlich
                  auf Basis öffentlich zugänglicher, amtlicher Gerichtsentscheidungen.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  3. Lokale Speicherung im Browser (localStorage)
                </h3>
                <p>
                  Für Komfortfunktionen speichert die Webseite Daten ausschließlich lokal in Ihrem
                  Browser (<code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">localStorage</code>).
                  Diese Daten verlassen niemals Ihr Endgerät und werden nicht an Server oder Dritte
                  übertragen:
                </p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    <code>br-radar-theme-v1</code>: Gewähltes Farbschema (Dark Mode / Hellmodus)
                  </li>
                  <li>
                    <code>br-radar-saved-ids-v1</code>: Ihre gemerkten Urteile (Sitzungs-Merkliste)
                  </li>
                  <li>
                    <code>br-radar-notes-v1</code>: Ihre eigenen internen BR-Notizen pro Urteil
                  </li>
                  <li>
                    <code>br-radar-last-visit-v1</code>: Zeitstempel für „Neu seit letztem Besuch“
                  </li>
                  <li>
                    <code>br-radar-view-mode-v1</code> & <code>br-radar-filters-open-v1</code>:
                    Ansicht (Karten/Kompakt) und Zustand des Filter-Panels
                  </li>
                  <li>
                    <code>br-radar-profile-v1</code>: Ihr optional gespeichertes Betriebs-Profil
                  </li>
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Database className="h-4 w-4 shrink-0 text-indigo-500" />
                    <span>Alle lokal gespeicherten Einstellungen, Notizen und Merklisten jederzeit löschen:</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/60"
                  >
                    {cleared ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> Gelöscht!
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-3.5 w-3.5" /> Alle lokalen Daten löschen
                      </>
                    )}
                  </button>
                </div>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  4. Externe Verlinkungen
                </h3>
                <p>
                  Erst wenn Sie aktiv auf einen Link zu einer Originalentscheidung oder einem Gesetz
                  klicken (z. B. bundesarbeitsgericht.de, de.openlegaldata.io, eur-lex.europa.eu,
                  gesetze-im-internet.de), wird Ihre IP-Adresse an den jeweiligen Anbieter übertragen.
                </p>
                <p className="text-[11px] text-slate-400">Stand: {LEGAL_CONFIG.lastReviewed}</p>
              </section>
            </>
          )}

          {activeTab === 'barrierefreiheit' && (
            <>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  KI-Transparenzhinweis (Art. 50 EU AI Act)
                </h3>
                <p>
                  Die Klartext-Zusammenfassungen, Relevanz-Bewertungen, BetrVG-Zuordnungen,
                  Branchen-Tags, Handlungsempfehlungen und der wöchentliche BR-Wochenrückblick werden
                  automatisiert mithilfe eines großen Sprachmodells (aktuell{' '}
                  <strong>Google Gemini</strong>) generiert. Grundlage ist stets der abgerufene
                  amtliche Urteilstext bzw. die amtliche Pressemitteilung. Jedes Urteil verlinkt
                  direkt auf die überprüfbare Originalquelle.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Verwendete amtliche & offene Quellen (§ 5 UrhG)
                </h3>
                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    <strong>Bundesarbeitsgericht (BAG):</strong> Offizielle RSS-Feeds &
                    Veröffentlichungen unter{' '}
                    <a
                      href="https://www.bundesarbeitsgericht.de/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-700 underline dark:text-indigo-400"
                    >
                      bundesarbeitsgericht.de
                    </a>{' '}
                    (amtliche Werke gem. § 5 Abs. 1 UrhG).
                  </li>
                  <li>
                    <strong>Landesarbeitsgerichte (18 LAGs) & Arbeitsgerichte:</strong> Abruf über
                    die offene REST-API von{' '}
                    <a
                      href="https://de.openlegaldata.io/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-700 underline dark:text-indigo-400"
                    >
                      Open Legal Data (de.openlegaldata.io)
                    </a>
                    .
                  </li>
                  <li>
                    <strong>Europäischer Gerichtshof (EuGH):</strong> Offizieller RSS-Feed &
                    Dokumente über EUR-Lex (© Europäische Union,{' '}
                    <a
                      href="https://eur-lex.europa.eu/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-700 underline dark:text-indigo-400"
                    >
                      eur-lex.europa.eu
                    </a>
                    , Weiterverwendung gem. Beschluss 2011/833/EU).
                  </li>
                  <li>
                    <strong>Gesetzestexte:</strong> Verlinkungen zu{' '}
                    <a
                      href="https://www.gesetze-im-internet.de/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-700 underline dark:text-indigo-400"
                    >
                      gesetze-im-internet.de
                    </a>{' '}
                    (Bundesministerium der Justiz / BfJ).
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Hinweis zur Barrierefreiheit (WCAG 2.1 AA)
                </h3>
                <p>
                  Dieses Informationsangebot ist auf gute Tastaturbedienbarkeit (inkl.{' '}
                  <code>/</code>-Such-Shortcut, <code>Escape</code>, Pfeilnavigation in Filtern und
                  Sprunglink zum Hauptinhalt), hohe Farbkontraste im Hell- und Dark Mode sowie
                  semantische ARIA-Rollen für Screenreader ausgelegt.
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
