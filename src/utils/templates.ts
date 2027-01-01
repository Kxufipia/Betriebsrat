import type { Ruling } from '../types';
import { formatDateDe } from './format';

export function buildShareUrl(rulingId: string): string {
  if (typeof window === 'undefined') return `#${rulingId}`;
  return `${window.location.origin}${window.location.pathname}#${rulingId}`;
}

export function buildProtocolSnippet(r: Ruling, note?: string): string {
  const refs = r.betrvgRefs.map((b) => b.paragraph).join(', ') || '§ 80 BetrVG';
  const industries = (r.industries || ['Branchenübergreifend']).join(', ');
  const lines = [
    `### TOP: Rechtsprechungs-Update – ${r.headline}`,
    `- **Gericht & Az.:** ${r.court}, ${r.aktenzeichen} (${formatDateDe(r.date)})`,
    `- **BR-Relevanz:** ${r.relevance.toUpperCase()} (${r.relevanceScore}/5) | **Normen:** ${refs}`,
    `- **Branchen:** ${industries}`,
    `- **Kurzfassung:** ${r.summary}`,
    `- **Bedeutung für den BR:** ${r.brImpact}`,
  ];
  if (note && note.trim()) {
    lines.push(`- **Interne BR-Notiz:** ${note.trim()}`);
  }
  lines.push(`- **Handlungsempfehlungen / Beschlussvorschlag:**`);
  r.actionItems.forEach((a) => lines.push(`  - [ ] ${a}`));
  lines.push(`- **Originalquelle:** ${r.sourceUrl}`);
  return lines.join('\n');
}

export function buildEmployerInquiryEmail(r: Ruling, note?: string): string {
  const refs = r.betrvgRefs.map((b) => b.paragraph).join(', ') || '§ 80 Abs. 1 & 2 BetrVG';
  const bvLine =
    r.affectedBVs.length > 0
      ? `Dies betrifft aus unserer Sicht insbesondere folgende betriebliche Regelungen bzw. Themenfelder: ${r.affectedBVs.join(', ')}.`
      : 'Wir möchten klären, ob und inwieweit betriebliche Prozesse oder Regelungen bei uns hiervon betroffen sind.';

  return [
    `Betreff: Auskunfts- und Prüfungsbitte gem. § 80 Abs. 2 BetrVG – Aktuelle Rechtsprechung (${r.courtLevel}, Az. ${r.aktenzeichen})`,
    '',
    'Sehr geehrte Damen und Herren,',
    '',
    `vor dem Hintergrund der aktuellen Entscheidung des ${r.court} vom ${formatDateDe(r.date)} (Az. ${r.aktenzeichen} – „${r.headline}“) wenden wir uns im Rahmen unserer gesetzlichen Aufgaben (${refs}) an Sie.`,
    '',
    `Hintergrund: ${r.summary}`,
    '',
    bvLine,
    note && note.trim() ? `\nBetrieblicher Bezug: ${note.trim()}` : '',
    '',
    'Wir bitten um eine kurze schriftliche Rückmeldung bis zum [DATUM EINTRAGEN] zu folgenden Punkten:',
    ...r.actionItems.slice(0, 3).map((item, idx) => `${idx + 1}. ${item}`),
    '',
    'Gern besprechen wir das weitere Vorgehen im nächsten Monatsgespräch (§ 74 BetrVG).',
    '',
    'Mit freundlichen Grüßen',
    'Ihr Betriebsrat',
    '',
    `Quelle: ${r.sourceUrl}`,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

export function buildEmployeeNotice(r: Ruling): string {
  const refs = r.betrvgRefs.map((b) => b.paragraph).join(', ');
  return [
    `📢 INFO DES BETRIEBSRATS: ${r.headline}`,
    '',
    `Aktuelle Entscheidung: ${r.court} (${r.aktenzeichen}, ${formatDateDe(r.date)})`,
    '',
    'Worum geht es?',
    r.summary,
    '',
    'Was bedeutet das für uns im Betrieb?',
    r.brImpact,
    '',
    'Wie geht der Betriebsrat damit um?',
    ...r.actionItems.slice(0, 2).map((a) => `• ${a}`),
    '',
    refs ? `Rechtlicher Rahmen: ${refs}` : '',
    'Habt ihr Fragen dazu oder betrifft euch ein ähnlicher Fall? Sprecht uns jederzeit vertraulich an – euer Betriebsrat unterstützt euch!',
    '',
    `Weitere Infos (Originalentscheidung): ${r.sourceUrl}`,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

export function buildAiResearchPrompt(r: Ruling, note?: string): string {
  const refsDetailed =
    r.betrvgRefs.length > 0
      ? r.betrvgRefs.map((b) => `${b.paragraph} (${b.title})`).join(', ')
      : '§ 80 BetrVG (Allgemeine Aufgaben des Betriebsrats)';
  const topics = r.topics.join(', ');
  const industries = (r.industries || ['Branchenübergreifend']).join(', ');
  const bvs = r.affectedBVs.length > 0 ? r.affectedBVs.join(', ') : 'Allgemeine betriebliche Regelungen / BVs';

  const lines = [
    'Du bist ein erfahrener Fachreferent für deutsches und europäisches Arbeits- sowie Betriebsverfassungsrecht mit Fokus auf die Praxis von Betriebsräten.',
    '',
    'Ich möchte die folgende Gerichtsentscheidung vertieft recherchieren und weiterführende, belastbare Quellen sowie verwandte Rechtsprechung dazu finden:',
    '',
    '=== AUSGANGS-ENTSCHEIDUNG ===',
    `- Gericht: ${r.court} (${r.courtLevel})`,
    `- Aktenzeichen: ${r.aktenzeichen}${r.ecli ? ` | ECLI: ${r.ecli}` : ''}`,
    `- Datum: ${formatDateDe(r.date)}`,
    `- Thema / Kurzfassung: ${r.headline}`,
    `- Sachverhalt & Entscheidung: ${r.summary}`,
    `- Einschlägige Rechtsnormen: ${refsDetailed}`,
    `- Themenfelder: ${topics} | Branchen: ${industries}`,
    `- Potenziell betroffene Betriebsvereinbarungen: ${bvs}`,
    `- Originalquelle: ${r.sourceUrl}`,
  ];

  if (note && note.trim()) {
    lines.push(`- Unser konkreter betrieblicher Kontext: ${note.trim()}`);
  }

  lines.push(
    '',
    '=== DEINE RECHERCHE-AUFGABE ===',
    '1. Weiterführende Rechtsprechung & Rechtsentwicklung: Nenne thematisch verwandte, wegweisende Entscheidungen (BAG, LAG, EuGH) sowie ggf. Vorinstanzen oder wichtige Ausnahmen zu dieser Rechtsfrage.',
    `2. Gesetzliche Einordnung & Kommentierung: Erläutere das Zusammenspiel der genannten Normen (${refsDetailed}) mit weiteren relevanten Vorschriften (z. B. BetrVG, BGB, KSchG, ArbZG, AGG, DSGVO/BDSG) und nenne konkrete Suchstichworte für Standardkommentare (z. B. Fitting, Erfurter Kommentar, Däubler).`,
    '3. Verlässliche Quellen & Suchstrategien: Liste öffentlich zugängliche, seriöse Anlaufstellen für die weitere Prüfung auf (z. B. bundesarbeitsgericht.de, rechtsprechung-im-internet.de, gesetze-im-internet.de, eur-lex.europa.eu, Hans-Böckler-Stiftung / Gewerkschafts-Praxishilfen) inkl. konkreter Suchbegriffe.',
    '4. Konkrete Prüffragen für den Betriebsrat: Formuliere 3–5 praxisnahe Fragen, mit denen wir prüfen können, ob und wie dieses Urteil auf unseren Betrieb und bestehende Betriebsvereinbarungen übertragbar ist.',
    '',
    'WICHTIGE REGEL: Nenne ausschließlich reale, verifizierbare Aktenzeichen, Gesetzesnormen und Quellen. Wenn du eine Fundstelle oder ein Aktenzeichen nicht sicher verifizieren kannst, weise transparent darauf hin, statt etwas zu erfinden.'
  );

  return lines.join('\n');
}
