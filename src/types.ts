export type CourtLevel = 'EuGH' | 'BAG' | 'LAG' | 'ArbG';

export type RelevanceLevel = 'hoch' | 'mittel' | 'gering';

export type DocumentStage = 'volltext' | 'pressemitteilung' | 'sitzungsergebnis';

export interface BetrVGReference {
  paragraph: string; // e.g. "§ 87 Abs. 1 Nr. 6 BetrVG"
  title: string;     // e.g. "Technische Überwachungseinrichtungen"
  url: string;       // e.g. "https://www.gesetze-im-internet.de/betrvg/__87.html"
}

export interface Ruling {
  id: string;                 // normalized unique id (e.g. "bag-8-azr-153-25")
  aktenzeichen: string;       // e.g. "8 AZR 153/25" or "C-123/25"
  ecli?: string;
  court: string;              // e.g. "Bundesarbeitsgericht", "LAG Köln", "EuGH"
  courtLevel: CourtLevel;
  date: string;               // ISO YYYY-MM-DD (Entscheidungs- oder Veröffentlichungsdatum)
  publishedAt: string;        // ISO timestamp
  firstSeenAt?: string;       // ISO timestamp when first added to BR-Radar
  sourceName: string;         // e.g. "BAG Pressemitteilung", "BAG Entscheidungen", "Open Legal Data", "EUR-Lex"
  sourceUrl: string;
  documentStage: DocumentStage;

  // Original / raw metadata
  originalTitle: string;
  leitsatz?: string;
  rawExcerpt: string;

  // BR-Perspektive (KI oder Heuristik)
  analysisMode: 'llm' | 'heuristic';
  analysisModel?: string;
  brRelevant: boolean;
  relevance: RelevanceLevel;
  relevanceScore: number;     // 1-5
  headline: string;           // Klartext-Überschrift für Betriebsräte
  summary: string;            // 2-4 Sätze Klartext ohne Juristendeutsch
  brImpact: string;           // Was bedeutet das konkret für den Betriebsrat?
  topics: string[];           // z. B. ["Kündigung", "Arbeitszeit", "Mitbestimmung", "KI & IT"]
  industries: string[];       // z. B. ["Handel & Retail", "Callcenter & Kundenservice", "Branchenübergreifend"]
  betrvgRefs: BetrVGReference[];
  actionItems: string[];      // Konkrete Handlungsempfehlungen / Checkliste
  affectedBVs: string[];      // Potenziell betroffene Betriebsvereinbarungen
  argumentationTip: string;   // Zitierfähiger Argumentations-Baustein fürs Monatsgespräch
  keyQuote?: string;          // Wörtliches Zitat aus Originaltext/Pressemitteilung
}

export interface PipelineMeta {
  lastUpdated: string;
  totalRulings: number;
  sources: {
    name: string;
    status: 'ok' | 'partial' | 'error';
    fetchedCount: number;
    note?: string;
  }[];
  analysisMode: 'llm' | 'heuristic' | 'mixed';
}

export interface WeeklyBriefing {
  generatedAt: string;
  periodLabel: string;
  title: string;
  intro: string;
  keyTrends: string[];
  topRulingIds: string[];
  focusTip: string;
  mode: 'llm' | 'heuristic';
}

export interface BagTermin {
  id: string;
  aktenzeichen: string;
  senat: string;
  hearingDate: string; // YYYY-MM-DD
  hearingTime: string; // e.g. "10:30 Uhr"
  subject: string;
  vorinstanz?: string;
  sourceUrl: string;
  isDirectBetrVG: boolean; // true for ABR / explicit Betriebsrat proceedings
  relevance: RelevanceLevel;
  brPreview: string;
  topics: string[];
  betrvgRefs: BetrVGReference[];
}
