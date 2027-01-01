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
