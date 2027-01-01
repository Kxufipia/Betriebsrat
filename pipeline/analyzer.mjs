import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildLawUrl, truncateAtWord } from './utils.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STANDARD_INDUSTRIES = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '..', 'shared', 'industries.json'), 'utf8')
);

const STANDARD_TOPICS = [
  'Mitbestimmung',
  'Kündigung',
  'Arbeitszeit & Urlaub',
  'Vergütung & Tarif',
  'Leiharbeit & Befristung',
  'KI, IT & Datenschutz',
  'Gleichbehandlung & AGG',
  'Betriebsrat & Freistellung',
  'Betriebsvereinbarung',
  'Arbeitsschutz & Gesundheit',
];

const INDUSTRY_RULES = [
  {
    industry: 'Callcenter & Kundenservice',
    regex: /callcenter|call-center|kundenservice|kundenbetreuung|servicecenter|hotline|telefonischer\s+kunden|outbound|inbound|contact\s*center/i,
  },
  {
    industry: 'Handel & Retail',
    regex: /einzelhandel|gro[ßs]handel|retail|filiale|supermarkt|discounter|kasse|verk[äa]ufer|warenhaus|e-commerce|versandhandel|laden[öo]ffnung/i,
  },
  {
    industry: 'Industrie & Produktion',
    regex: /metall[-\s]und\s+elektro|automobil|produktion|fabrik|werk\b|schichtbetrieb|chemie|maschinenbau|industrie|montage|fertigung/i,
  },
  {
    industry: 'IT & Tech',
    regex: /software|informatik|it-dienstleist|entwickler|rechenzentrum|cloud|telekommunikation|k[üu]nstliche\s+intelligenz|digital/i,
  },
  {
    industry: 'Gesundheit & Pflege',
    regex: /krankenhaus|klinik|pflege|altenheim|arzt|medizin|rettungsdienst|apotheke|gesundheitswesen|diakonie|caritas|betreuungsbedarf/i,
  },
  {
    industry: 'Logistik & Transport',
    regex: /logistik|spedition|lager|paketdienst|zustell|lkw|berufskraftfahrer|fracht|g[üu]terverkehr|lieferdienst/i,
  },
  {
    industry: 'Luftfahrt & Mobilität',
    regex: /luftfahrt|fluggesellschaft|airline|kabinenpersonal|pilot|flughafen|bahn|eisenbahn|[öo]pnv|nahverkehr|busfahrer/i,
  },
  {
    industry: 'Öffentlicher Dienst & Kirche',
    regex: /[öo]ffentliche[rn]?\s+dienst|tv[öo]d|tv-l|tv[üu]-vka|vka\b|kommune|stadtverwaltung|beh[öo]rde|kirche|kirchlich|diakonie|caritas|personalrat|beamte|minister/i,
  },
  {
    industry: 'Finanzen & Versicherung',
    regex: /bank\b|sparkasse|versicherung|finanzdienstleist|kreditinstitut|bausparkasse/i,
  },
  {
    industry: 'Gastronomie & Hotel',
    regex: /gastronomie|hotel|restaurant|k[üu]che|kellner|catering|systemgastronomie|dehoga/i,
  },
  {
    industry: 'Medien & Rundfunk',
    regex: /rundfunk|fernseh|programmgestaltend|verlag|redaktion|journalist|presse|medien/i,
  },
  {
    industry: 'Zeitarbeit & Personaldienstleistung',
    regex: /leiharbeit|zeitarbeit|arbeitnehmer[üu]berlassung|entleiher|verleiher|a[üu]g\b|tv\s+leiz|personaldienstleist/i,
  },
];

const BETRVG_CATALOG = {
  '37': { paragraph: '§ 37 BetrVG', title: 'Ehrenamt, Arbeitsbefreiung & Schulungen' },
  '40': { paragraph: '§ 40 BetrVG', title: 'Kosten und Sachaufwand des Betriebsrats' },
  '75': { paragraph: '§ 75 BetrVG', title: 'Grundsätze für die Behandlung der Betriebsangehörigen (Gleichbehandlung)' },
  '77': { paragraph: '§ 77 BetrVG', title: 'Durchführung gemeinsamer Beschlüsse & Betriebsvereinbarungen' },
  '80': { paragraph: '§ 80 BetrVG', title: 'Allgemeine Aufgaben & Überwachungspflicht des Betriebsrats' },
  '87': { paragraph: '§ 87 BetrVG', title: 'Zwingende Mitbestimmungsrechte in sozialen Angelegenheiten' },
  '87-2': { paragraph: '§ 87 Abs. 1 Nr. 2 BetrVG', title: 'Beginn, Ende und Verteilung der Arbeitszeit' },
  '87-3': { paragraph: '§ 87 Abs. 1 Nr. 3 BetrVG', title: 'Vorübergehende Verkürzung/Verlängerung der Arbeitszeit (Überstunden)' },
  '87-5': { paragraph: '§ 87 Abs. 1 Nr. 5 BetrVG', title: 'Allgemeine Urlaubsgrundsätze & Urlaubsplan' },
  '87-6': { paragraph: '§ 87 Abs. 1 Nr. 6 BetrVG', title: 'Technische Einrichtungen zur Verhaltens-/Leistungskontrolle (IT/KI)' },
  '87-7': { paragraph: '§ 87 Abs. 1 Nr. 7 BetrVG', title: 'Regelungen über den Gesundheitsschutz' },
  '87-10': { paragraph: '§ 87 Abs. 1 Nr. 10 BetrVG', title: 'Fragen der betrieblichen Lohngestaltung' },
  '92': { paragraph: '§ 92 BetrVG', title: 'Personalplanung' },
  '95': { paragraph: '§ 95 BetrVG', title: 'Auswahlrichtlinien' },
  '99': { paragraph: '§ 99 BetrVG', title: 'Mitbestimmung bei personellen Einzelmaßnahmen (Einstellung, Eingruppierung, Versetzung)' },
  '102': { paragraph: '§ 102 BetrVG', title: 'Mitbestimmung bei Kündigungen (Anhörungspflicht)' },
  '103': { paragraph: '§ 103 BetrVG', title: 'Außerordentliche Kündigung in besonderen Fällen (BR-Mitglieder)' },
  '111': { paragraph: '§ 111 BetrVG', title: 'Betriebsänderungen (Interessenausgleich & Sozialplan)' },
};

const TOPIC_RULES = [
  {
    topic: 'Kündigung',
    regex: /k[üu]ndigung|abmahnung|kschg|aufl[öo]sungsantrag|entlassung|massenentlassung/i,
    betrvg: ['102', '80'],
    bvs: ['BV Personalmaßnahmen / Kündigungsprozesse'],
    action: 'Kündigungsanhörungen nach § 102 BetrVG gegen die neue Rechtsprechung prüfen und Widerspruchsgründe schärfen.',
  },
  {
    topic: 'Arbeitszeit & Urlaub',
    regex: /arbeitszeit|[üu]berstunden|schicht|bereitschaft|urlaub|ruhezeit|zeiterfassung|teilzeit/i,
    betrvg: ['87-2', '87-3', '87-5'],
    bvs: ['BV Arbeitszeit & Gleitzeit', 'BV Urlaubsgrundsätze', 'BV Zeiterfassung'],
    action: 'Bestehende Betriebsvereinbarungen zu Arbeitszeit, Überstunden und Urlaub auf Anpassungsbedarf prüfen.',
  },
  {
    topic: 'Vergütung & Tarif',
    regex: /entgelt|verg[üu]tung|lohn|gehalt|tarifvertrag|eingruppierung|zulage|bonus|pr[äa]mie|annnahmeverzug|verzugslohn|mindestlohn/i,
    betrvg: ['87-10', '99', '80'],
    bvs: ['BV Betriebliche Lohngestaltung / Prämien', 'BV Eingruppierung'],
    action: 'Überwachungspflicht nach § 80 Abs. 1 Nr. 1 BetrVG nutzen und tarifliche bzw. betriebliche Vergütungsregeln kontrollieren.',
  },
  {
    topic: 'Leiharbeit & Befristung',
    regex: /leiharbeit|arbeitnehmer[üu]berlassung|a[üu]g|befrist|tzbfg|sachgrund|[üu]berlassungsh[öo]chstdauer/i,
    betrvg: ['99', '92', '80'],
    bvs: ['BV Fremdpersonaleinsatz / Leiharbeit', 'BV Personalplanung'],
    action: 'Einsatzdauer von Leiharbeitnehmern und Befristungsquoten über Auskunftsanspruch (§ 80 Abs. 2 BetrVG) prüfen.',
  },
  {
    topic: 'KI, IT & Datenschutz',
    regex: /datenschutz|dsgvo|k[üu]nstliche intelligenz|software|überwachung|kamera|video|it-system|software|homeoffice|mobil.*arbeit/i,
    betrvg: ['87-6', '80'],
    bvs: ['Rahmen-BV IT-Systeme', 'BV KI-Einsatz', 'BV Mobiles Arbeiten / Datenschutz'],
    action: 'Prüfen, ob betroffene IT-/Datenschutz-Prozesse im Betrieb der zwingenden Mitbestimmung nach § 87 Abs. 1 Nr. 6 BetrVG unterliegen.',
  },
  {
    topic: 'Gleichbehandlung & AGG',
    regex: /diskriminierung|agg\b|gleichbehandlung|benachteiligung|schwerbehind|behinderung|alter|geschlecht|entgelttransparenz/i,
    betrvg: ['75', '80', '99'],
    bvs: ['BV Partnerschaftliches Verhalten / AGG-Beschwerdestelle', 'BV Auswahlrichtlinien'],
    action: 'Bewerbungs-, Beförderungs- und Entgeltprozesse gemeinsam mit SBV/Gleichstellungsbeauftragten auf AGG-Risiken prüfen.',
  },
  {
    topic: 'Betriebsrat & Freistellung',
    regex: /betriebsrat|betrvg|freistellung|schulung|betriebsratswahl|betriebsratsmitglied|einigungsstelle|sachverst[äa]ndig/i,
    betrvg: ['37', '40', '80'],
    bvs: ['Geschäftsordnung des Betriebsrats', 'Regelungsabrede BR-Arbeit'],
    action: 'Entscheidung im Gremium besprechen und ggf. Beschlussfassung bzw. Schulungsplanung anpassen.',
  },
  {
    topic: 'Betriebsvereinbarung',
    regex: /betriebsvereinbarung|normenklarheit|nachwirkung|tarifvorbehalt|sozialplan|interessenausgleich|betriebs[äa]nderung/i,
    betrvg: ['77', '87', '111'],
    bvs: ['Bestehende Betriebsvereinbarungen (allgemein)', 'Sozialplan / Interessenausgleich'],
    action: 'Formulierungen in bestehenden Betriebsvereinbarungen auf Rechtssicherheit und Normenklarheit gegenchecken.',
  },
  {
    topic: 'Arbeitsschutz & Gesundheit',
    regex: /arbeitsschutz|gesundheitsschutz|bem\b|eingliederungsmanagement|krankheit|entgeltfortzahlung|mutterschutz/i,
    betrvg: ['87-7', '80'],
    bvs: ['BV Betriebliches Eingliederungsmanagement (BEM)', 'BV Gefährdungsbeurteilung'],
    action: 'Thema in den Arbeitsschutzausschuss (ASA) einbringen und bestehende BEM-/Arbeitsschutz-Regelungen prüfen.',
  },
];

function buildSystemPrompt() {
  return `Du bist ein erfahrener Fachreferent für deutsches und europäisches Arbeitsrecht mit Fokus auf die Praxis von Betriebsräten (BetrVG).
Deine Aufgabe: Analysiere den übergebenen Originaltext einer Gerichtsentscheidung oder Pressemitteilung und bereite ihn verständlich, sachlich und praxisnah aus Betriebsrats-Perspektive auf.

STRIKTE REGELN:
1. Erfinde NIEMALS Aktenzeichen, Daten, Geldbeträge oder Fakten, die nicht im übergebenen Text stehen.
2. Das Feld "keyQuote" MUSS ein kurzes wörtliches Zitat (max. 240 Zeichen) direkt aus dem übergebenen Text sein.
3. Schreibe in klarem, gut lesbarem Deutsch ohne unnötiges Juristendeutsch.
4. Antworte AUSSCHLIESSLICH mit einem validen JSON-Objekt (ohne Markdown-Codeblock) mit exakt diesen Feldern:
{
  "brRelevant": boolean,
  "relevance": "hoch" | "mittel" | "gering",
  "relevanceScore": 1 | 2 | 3 | 4 | 5,
  "headline": "Prägnante Klartext-Überschrift für Betriebsräte (max 110 Zeichen)",
  "summary": "2-4 verständliche Sätze: Worum ging es und wie hat das Gericht entschieden?",
  "brImpact": "2-3 Sätze: Was bedeutet das konkret für die Arbeit und Mitbestimmung des Betriebsrats?",
  "topics": ["1 bis 3 passende Themen aus: ${STANDARD_TOPICS.join(', ')}"],
  "industries": ["1 bis 3 passende Branchen aus: ${STANDARD_INDUSTRIES.join(', ')}. Nenne die konkrete(n) Branche(n) des Falls (z. B. Handel & Retail, Callcenter & Kundenservice, Luftfahrt & Mobilität, Öffentlicher Dienst & Kirche). Vergib 'Branchenübergreifend' NUR, wenn der Rechtsgrundsatz wirklich für Betriebe jeder Branche gilt – NICHT bei rein branchen- oder tarifgebundenen Spezialfragen (z. B. Rundfunk-TV, VKA/TVöD-Zulagen, Kirchenrecht)."],
  "betrvgRefs": [{ "paragraph": "z. B. § 87 Abs. 1 Nr. 6 BetrVG (vorrangig BetrVG-Normen; falls ein anderes Gesetz zitiert wird, immer das Kürzel nennen, z. B. § 100 ArbGG)", "title": "Kurze Bezeichnung" }],
  "actionItems": ["2 bis 4 konkrete, umsetzbare Handlungsempfehlungen für den Betriebsrat"],
  "affectedBVs": ["1 bis 3 potenziell betroffene Betriebsvereinbarungen"],
  "argumentationTip": "1-2 zitierfähige Sätze fürs Gespräch mit dem Arbeitgeber inkl. Gericht und Aktenzeichen",
  "keyQuote": "Wörtliches Kernzitat aus dem Originaltext (max 240 Zeichen)"
}`;
}

function buildUserPrompt(raw) {
  return `Gericht: ${raw.court} (${raw.courtLevel})
Aktenzeichen: ${raw.aktenzeichen}
Datum: ${raw.date}
Dokumenttyp: ${raw.documentStage}
Originaltitel: ${raw.originalTitle}
${raw.leitsatz ? `Leitsatz: ${raw.leitsatz}\n` : ''}
--- ORIGINALTEXT (Auszug) ---
${(raw.fullText || raw.rawExcerpt || '').slice(0, 12000)}`;
}

function sanitizeAnalysis(parsed, raw, mode, modelName) {
  const relevance = ['hoch', 'mittel', 'gering'].includes(parsed.relevance)
    ? parsed.relevance
    : parsed.relevanceScore >= 4
      ? 'hoch'
      : parsed.relevanceScore >= 3
        ? 'mittel'
        : 'gering';

  const relevanceScore = Math.min(5, Math.max(1, Number(parsed.relevanceScore) || 3));

  const betrvgRefs = Array.isArray(parsed.betrvgRefs)
    ? parsed.betrvgRefs
        .filter((b) => b && b.paragraph)
        .slice(0, 5)
        .map((b) => ({
          paragraph: String(b.paragraph).trim(),
          title: String(b.title || 'Arbeitsrechtliche Norm').trim(),
          url: buildLawUrl(b.paragraph),
        }))
    : [];

  const validIndustries = Array.isArray(parsed.industries)
    ? [...new Set(parsed.industries.map(String).filter((ind) => STANDARD_INDUSTRIES.includes(ind)))].slice(0, 3)
    : [];

  return {
    id: raw.id,
    aktenzeichen: raw.aktenzeichen,
    ecli: raw.ecli,
    court: raw.court,
    courtLevel: raw.courtLevel,
    date: raw.date,
    publishedAt: raw.publishedAt,
    firstSeenAt: raw.firstSeenAt || new Date().toISOString(),
    sourceName: raw.sourceName,
    sourceUrl: raw.sourceUrl,
    documentStage: raw.documentStage,
    originalTitle: raw.originalTitle,
    leitsatz: raw.leitsatz,
    rawExcerpt: raw.rawExcerpt,

    analysisMode: mode,
    analysisModel: modelName,
    brRelevant: parsed.brRelevant !== false,
    relevance,
    relevanceScore,
    headline: truncateAtWord(String(parsed.headline || raw.originalTitle), 130),
    summary: String(parsed.summary || raw.leitsatz || truncateAtWord(raw.rawExcerpt, 320)),
    brImpact: String(
      parsed.brImpact ||
        'Die Entscheidung kann Auswirkungen auf die betriebliche Praxis und Überwachungspflichten des Betriebsrats (§ 80 BetrVG) haben.'
    ),
    topics:
      Array.isArray(parsed.topics) && parsed.topics.length > 0
        ? parsed.topics.slice(0, 3).map(String)
        : ['Mitbestimmung'],
    industries: validIndustries.length > 0 ? validIndustries : ['Branchenübergreifend'],
    betrvgRefs,
    actionItems:
      Array.isArray(parsed.actionItems) && parsed.actionItems.length > 0
        ? parsed.actionItems.slice(0, 4).map(String)
        : ['Urteil im Gremium kurz vorstellen und prüfen, ob vergleichbare Fälle im Betrieb bestehen.'],
    affectedBVs: Array.isArray(parsed.affectedBVs) ? parsed.affectedBVs.slice(0, 3).map(String) : [],
    argumentationTip: String(
      parsed.argumentationTip ||
        `Verweis auf ${raw.court} (${raw.aktenzeichen}, ${raw.date}) als aktuelle Rechtsprechungs-Leitlinie im Monatsgespräch.`
    ),
    keyQuote: parsed.keyQuote ? truncateAtWord(String(parsed.keyQuote), 250) : undefined,
  };
}

async function analyzeWithGemini(raw, apiKey, model = 'gemini-3.5-flash-lite', attempt = 1) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    system_instruction: { parts: [{ text: buildSystemPrompt() }] },
    contents: [{ role: 'user', parts: [{ text: buildUserPrompt(raw) }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });

  if ((res.status === 429 || res.status === 503) && attempt <= 3) {
    const waitMs = attempt * 10000;
    console.warn(`  ⏳ Gemini transient (${res.status}) bei ${raw.aktenzeichen} – warte ${waitMs / 1000}s und versuche erneut...`);
    await new Promise((r) => setTimeout(r, waitMs));
    return analyzeWithGemini(raw, apiKey, model, attempt + 1);
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned empty response');

  const parsed = JSON.parse(text.replace(/^```json\s*|\s*```$/g, '').trim());
  return sanitizeAnalysis(parsed, raw, 'llm', model);
}

async function analyzeWithOpenAI(raw, apiKey, baseUrl = 'https://api.openai.com/v1', model = 'gpt-4o-mini') {
  const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: buildUserPrompt(raw) },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned empty response');

  const parsed = JSON.parse(text.replace(/^```json\s*|\s*```$/g, '').trim());
  return sanitizeAnalysis(parsed, raw, 'llm', model);
}

function extractSentences(text, maxChars = 420) {
  const cleaned = text
    .replace(/^Tenor\s+/i, '')
    .replace(/^Leitsatz\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter((s) => s.length > 25);
  let out = '';
  for (const s of sentences) {
    if ((out + ' ' + s).trim().length > maxChars) {
      if (!out) out = truncateAtWord(s, maxChars);
      break;
    }
    out = (out + ' ' + s).trim();
  }
  return out || truncateAtWord(cleaned, maxChars);
}

export function analyzeHeuristic(raw) {
  const hay = `${raw.originalTitle} ${raw.leitsatz || ''} ${(raw.fullText || raw.rawExcerpt || '').slice(0, 6000)}`;

  const matchedTopics = [];
  const betrvgKeys = new Set();
  const bvs = new Set();
  const actions = [];

  for (const rule of TOPIC_RULES) {
    if (rule.regex.test(hay)) {
      matchedTopics.push(rule.topic);
      rule.betrvg.forEach((k) => betrvgKeys.add(k));
      rule.bvs.forEach((b) => bvs.add(b));
      actions.push(rule.action);
    }
  }

  // Also detect explicit § XX BetrVG mentions in the ruling text
  const explicitMatches = [...hay.matchAll(/§\s*(\d{1,3})\s*(?:Abs\.\s*\d+\s*)?(?:Nr\.\s*\d+\s*)?BetrVG/gi)];
  for (const m of explicitMatches) {
    const num = m[1];
    if (BETRVG_CATALOG[num]) betrvgKeys.add(num);
  }

  if (matchedTopics.length === 0) {
    matchedTopics.push('Mitbestimmung');
    betrvgKeys.add('80');
  }

  // Score relevance for Betriebsräte
  let score = 2;
  if (raw.courtLevel === 'BAG' || raw.courtLevel === 'EuGH') score += 1;
  if (/betriebsrat|betrvg|betriebsvereinbarung|mitbestimmung|tabv|\bbv\b|abr/i.test(hay)) score += 2;
  else if (matchedTopics.length >= 2 || raw.documentStage === 'pressemitteilung') score += 1;
  score = Math.min(5, Math.max(1, score));

  const relevance = score >= 4 ? 'hoch' : score >= 3 ? 'mittel' : 'gering';

  const betrvgRefs = [...betrvgKeys]
    .slice(0, 4)
    .map((k) => BETRVG_CATALOG[k])
    .filter(Boolean);

  // Extract clean summary & verbatim keyQuote from real text
  const summarySource = raw.leitsatz && raw.leitsatz.length > 40 ? raw.leitsatz : raw.fullText || raw.rawExcerpt;
  const summary = extractSentences(summarySource, 380);
  const keyQuote = extractSentences(raw.leitsatz || raw.rawExcerpt || raw.fullText || '', 230);

  const isDirectBR = /betriebsrat|betrvg|tabv|abr|betriebsvereinbarung/i.test(hay);
  const brImpact = isDirectBR
    ? `Direkter Betriebsverfassungs-Bezug (${raw.courtLevel}): Betrifft Mitbestimmungs- oder Beteiligungsrechte im Bereich ${matchedTopics.slice(0, 2).join(' & ')}. Relevante Normen: ${betrvgRefs.map((b) => b.paragraph).join(', ') || '§ 80 BetrVG'}.`
    : `Praxisrelevant für die Überwachungs- und Gestaltungsaufgaben des Betriebsrats im Themenfeld ${matchedTopics.slice(0, 2).join(' & ')}. Entscheidungen auf ${raw.courtLevel}-Ebene prägen die betriebliche Umsetzung und Auslegung bestehender Regelungen.`;

  const defaultActions = [
    ...actions.slice(0, 2),
    `Originalentscheidung (${raw.aktenzeichen}) bei Bedarf als Tagesordnungspunkt für die nächste BR-Sitzung vormerken.`,
  ];

  const cleanHeadline =
    raw.originalTitle.length > 12 && !/^\d+\s+[A-Z]+\s+\d+\/\d+/.test(raw.originalTitle)
      ? truncateAtWord(raw.originalTitle, 115)
      : `${matchedTopics[0]}: ${raw.court} entscheidet (${raw.aktenzeichen})`;

  const matchedIndustries = [];
  for (const rule of INDUSTRY_RULES) {
    if (rule.regex.test(hay)) {
      matchedIndustries.push(rule.industry);
    }
  }
  if (matchedIndustries.length === 0 || matchedTopics.some((t) => ['Mitbestimmung', 'Kündigung', 'Arbeitszeit & Urlaub', 'Betriebsrat & Freistellung'].includes(t))) {
    if (!matchedIndustries.includes('Branchenübergreifend')) {
      matchedIndustries.push('Branchenübergreifend');
    }
  }

  return sanitizeAnalysis(
    {
      brRelevant: score >= 2,
      relevance,
      relevanceScore: score,
      headline: cleanHeadline,
      summary,
      brImpact,
      topics: matchedTopics.slice(0, 3),
      industries: matchedIndustries.slice(0, 3),
      betrvgRefs,
      actionItems: defaultActions.slice(0, 3),
      affectedBVs: [...bvs].slice(0, 3),
      argumentationTip: `Im Gespräch mit dem Arbeitgeber kann auf ${raw.court}, Az. ${raw.aktenzeichen} (${raw.date}) verwiesen werden – insbesondere im Kontext von ${betrvgRefs[0]?.paragraph || '§ 80 BetrVG'}.`,
      keyQuote,
    },
    raw,
    'heuristic',
    'BetrVG-Regelwerk (Basis-Modus)'
  );
}

export async function analyzeRuling(raw, config = {}) {
  const provider = (config.provider || process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const geminiKey = config.geminiApiKey || process.env.GEMINI_API_KEY || '';
  const openaiKey = config.openaiApiKey || process.env.OPENAI_API_KEY || '';

  if (provider === 'gemini' && geminiKey) {
    return await analyzeWithGemini(
      raw,
      geminiKey,
      config.geminiModel || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
    );
  }

  if (provider === 'openai' && openaiKey) {
    return await analyzeWithOpenAI(
      raw,
      openaiKey,
      config.openaiBaseUrl || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
      config.openaiModel || process.env.OPENAI_MODEL || 'gpt-4o-mini'
    );
  }

  // Automatic fallback if no key is provided yet
  return analyzeHeuristic(raw);
}

export async function generateWeeklyBriefing(rulings, config = {}) {
  const topCandidates = [...rulings]
    .sort((a, b) => {
      const relDiff = (b.relevanceScore || 0) - (a.relevanceScore || 0);
      if (relDiff !== 0) return relDiff;
      return (b.date || '').localeCompare(a.date || '');
    })
    .slice(0, 8);

  const top5 = topCandidates.slice(0, 5);
  const now = new Date();
  const weekLabel = `Stand ${now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;

  const fallbackBriefing = () => {
    const topicCounts = new Map();
    for (const r of topCandidates) {
      for (const t of r.topics || []) {
        topicCounts.set(t, (topicCounts.get(t) || 0) + 1);
      }
    }
    const topTopics = [...topicCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([t, c]) => `${t} (${c} Top-Entscheidungen)`);

    return {
      generatedAt: now.toISOString(),
      periodLabel: weekLabel,
      title: 'BR-Wochenrückblick: Die 5 wichtigsten Entscheidungen im Fokus',
      intro: `Aus aktuell ${rulings.length} erfassten Entscheidungen stechen diese 5 Urteile mit höchster Betriebsrats-Relevanz hervor – ideal als 5-Minuten-Briefing für die nächste Gremiumssitzung.`,
      keyTrends:
        topTopics.length > 0
          ? topTopics
          : ['Zwingende Mitbestimmung (§ 87 BetrVG)', 'Betriebsratsarbeit & Einigungsstelle'],
      topRulingIds: top5.map((r) => r.id),
      focusTip:
        'Prüft in der kommenden Sitzung vor allem die Top-Entscheidungen zu § 87 BetrVG und bestehenden Betriebsvereinbarungen auf Anpassungsbedarf.',
      mode: 'heuristic',
    };
  };

  if (topCandidates.length === 0) return fallbackBriefing();

  const provider = (config.provider || process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const geminiKey = config.geminiApiKey || process.env.GEMINI_API_KEY || '';
  const openaiKey = config.openaiApiKey || process.env.OPENAI_API_KEY || '';

  const digestInput = topCandidates
    .map(
      (r) =>
        `- ID: ${r.id} | ${r.courtLevel} ${r.aktenzeichen} (${r.date}) | Relevanz: ${r.relevanceScore}/5 | Themen: ${(r.topics || []).join(', ')} | Titel: ${r.headline} | BR-Bedeutung: ${r.brImpact}`
    )
    .join('\n');

  const sysPrompt = `Du bist Redakteur eines täglichen Briefings für deutsche Betriebsräte.
Erstelle aus den übergebenen aktuellen Top-Entscheidungen einen kompakten, praxisnahen "BR-Wochenrückblick".
STRIKTE REGEL: Nutze bei "topRulingIds" AUSSCHLIESSLICH exakte IDs aus der übergebenen Liste (genau 5 IDs, falls mindestens 5 vorliegen).
Antworte ausschließlich als valides JSON-Objekt:
{
  "title": "Prägnanter Wochenrückblick-Titel (max 85 Zeichen)",
  "intro": "2-3 motivierende, sachliche Sätze zur aktuellen Rechtsprechungswoche für Betriebsräte",
  "keyTrends": ["3 kurze Trend-Stichpunkte (je max 70 Zeichen)"],
  "topRulingIds": ["id1", "id2", "id3", "id4", "id5"],
  "focusTip": "1-2 Sätze konkreter Sitzungs-Fokus-Tipp für diese Woche"
}`;

  try {
    let text = '';
    if (provider === 'gemini' && geminiKey) {
      const model = config.geminiModel || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: sysPrompt }] },
          contents: [{ role: 'user', parts: [{ text: digestInput }] }],
          generationConfig: { temperature: 0.25, responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`Gemini Weekly HTTP ${res.status}`);
      const data = await res.json();
      text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (provider === 'openai' && openaiKey) {
      const baseUrl = (config.openaiBaseUrl || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
      const model = config.openaiModel || process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model,
          temperature: 0.25,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: digestInput },
          ],
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`OpenAI Weekly HTTP ${res.status}`);
      const data = await res.json();
      text = data.choices?.[0]?.message?.content || '';
    } else {
      return fallbackBriefing();
    }

    const parsed = JSON.parse(text.replace(/^```json\s*|\s*```$/g, '').trim());
    const validIds = new Set(rulings.map((r) => r.id));
    const chosenIds = Array.isArray(parsed.topRulingIds)
      ? [...new Set(parsed.topRulingIds.map(String).filter((id) => validIds.has(id)))].slice(0, 5)
      : [];

    return {
      generatedAt: now.toISOString(),
      periodLabel: weekLabel,
      title: truncateAtWord(String(parsed.title || 'BR-Wochenrückblick: Top 5 im Fokus'), 95),
      intro: String(parsed.intro || fallbackBriefing().intro),
      keyTrends:
        Array.isArray(parsed.keyTrends) && parsed.keyTrends.length > 0
          ? parsed.keyTrends.slice(0, 4).map(String)
          : fallbackBriefing().keyTrends,
      topRulingIds: chosenIds.length >= 3 ? chosenIds : top5.map((r) => r.id),
      focusTip: String(parsed.focusTip || fallbackBriefing().focusTip),
      mode: 'llm',
    };
  } catch (err) {
    console.warn(`  ⚠ Wochenrückblick LLM-Fallback: ${err.message}`);
    return fallbackBriefing();
  }
}
