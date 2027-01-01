import type { Ruling } from '../types';
import { formatDateDe } from './format';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildReportHtml(
  rulings: Ruling[],
  title: string,
  notes: Record<string, string> = {},
  forWord = false
) {
  const todayDe = new Date().toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const tocRows = rulings
    .map(
      (r, idx) => `
      <tr>
        <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${idx + 1}.</td>
        <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtml(r.courtLevel)} · ${escapeHtml(r.aktenzeichen)}</td>
        <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(r.headline)}${notes[r.id]?.trim() ? ' <span style="color:#b45309;font-size:10px;font-weight:700;">[+ NOTIZ]</span>' : ''}</td>
        <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-transform:uppercase;font-size:11px;font-weight:700;">${escapeHtml(r.relevance)} (${r.relevanceScore}/5)</td>
      </tr>`
    )
    .join('');

  const sections = rulings
    .map((r, idx) => {
      const refs = r.betrvgRefs.map((b) => `${b.paragraph} (${b.title})`).join('; ') || '§ 80 BetrVG';
      const industries = (r.industries || ['Branchenübergreifend']).join(', ');
      const actions = r.actionItems.map((a) => `<li style="margin-bottom:4px;">${escapeHtml(a)}</li>`).join('');
      const bvs = r.affectedBVs.length > 0 ? r.affectedBVs.map(escapeHtml).join(', ') : 'Keine spezifische BV genannt';
      const personalNote = notes[r.id]?.trim();

      return `
      <div class="ruling-block" style="page-break-inside:avoid;margin-bottom:24px;padding:16px;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;">
        <div style="font-size:11px;color:#475569;margin-bottom:6px;">
          <strong>#${idx + 1} · ${escapeHtml(r.court)}</strong> · Az.: <code>${escapeHtml(r.aktenzeichen)}</code> · Datum: ${escapeHtml(formatDateDe(r.date))} ·
          <strong>Relevanz: ${escapeHtml(r.relevance.toUpperCase())} (${r.relevanceScore}/5)</strong>
        </div>
        <h2 style="margin:0 0 8px 0;font-size:16px;color:#0f172a;">${escapeHtml(r.headline)}</h2>
        <div style="font-size:11px;color:#334155;margin-bottom:10px;">
          <strong>Branchen:</strong> ${escapeHtml(industries)} &nbsp;|&nbsp; <strong>Themen:</strong> ${escapeHtml(r.topics.join(', '))}
        </div>
        ${
          personalNote
            ? `<div style="margin:8px 0 10px 0;padding:10px 12px;background:#fffbeb;border-left:4px solid #d97706;font-size:12px;line-height:1.45;color:#78350f;">
          <strong>Eigene BR-Notiz:</strong><br/>${escapeHtml(personalNote).replace(/\n/g, '<br/>')}
        </div>`
            : ''
        }
        <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;"><strong>Klartext:</strong> ${escapeHtml(r.summary)}</p>
        <div style="margin:10px 0;padding:10px 12px;background:#eef2ff;border-left:4px solid #4338ca;font-size:13px;line-height:1.5;">
          <strong>Bedeutung für den Betriebsrat:</strong><br/>${escapeHtml(r.brImpact)}
        </div>
        <p style="margin:8px 0 4px 0;font-size:12px;"><strong>Betroffene Normen:</strong> ${escapeHtml(refs)}</p>
        <p style="margin:4px 0 8px 0;font-size:12px;"><strong>BV-Radar:</strong> ${bvs}</p>
        <div style="margin:8px 0;font-size:12px;">
          <strong>Handlungsempfehlungen / Checkliste:</strong>
          <ul style="margin:4px 0 0 18px;padding:0;">${actions}</ul>
        </div>
        <div style="margin:10px 0;padding:8px 12px;background:#ecfdf5;border-left:4px solid #059669;font-size:12px;line-height:1.45;">
          <strong>Argumentationshilfe fürs Monatsgespräch:</strong> ${escapeHtml(r.argumentationTip)}
        </div>
        ${
          r.keyQuote
            ? `<blockquote style="margin:8px 0;padding:6px 12px;border-left:3px solid #94a3b8;color:#475569;font-style:italic;font-size:12px;">„${escapeHtml(r.keyQuote)}“</blockquote>`
            : ''
        }
        <div style="font-size:11px;color:#64748b;margin-top:8px;">
          Originalquelle: <a href="${escapeHtml(r.sourceUrl)}" style="color:#3730a3;">${escapeHtml(r.sourceUrl)}</a>
        </div>
      </div>`;
    })
    .join('\n');

  const xmlNs = forWord
    ? `xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"`
    : '';

  return `<!DOCTYPE html>
<html lang="de" ${xmlNs}>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 18mm 16mm; }
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; line-height: 1.45; }
    h1 { font-size: 22px; margin: 0 0 4px 0; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0 22px 0; font-size: 12px; }
    th { text-align: left; padding: 7px 8px; background: #f1f5f9; border-bottom: 2px solid #cbd5e1; color: #334155; }
    code { font-family: Consolas, monospace; background: #f1f5f9; padding: 1px 4px; border-radius: 3px; }
    @media print {
      body { padding: 0; }
      .ruling-block { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div style="border-bottom:2px solid #1e1b4b;padding-bottom:10px;margin-bottom:16px;">
    <h1>${escapeHtml(title)}</h1>
    <div style="font-size:12px;color:#475569;">
      Erstellt am ${escapeHtml(todayDe)} · ${rulings.length} ausgewählte Entscheidungen · BR-Rechtsprechungs-Radar
    </div>
  </div>

  <h3 style="font-size:14px;margin:0 0 6px 0;color:#1e293b;">Inhaltsübersicht</h3>
  <table>
    <thead>
      <tr>
        <th style="width:32px;">Nr.</th>
        <th style="width:145px;">Gericht / Az.</th>
        <th>Entscheidung</th>
        <th style="width:110px;">Relevanz</th>
      </tr>
    </thead>
    <tbody>${tocRows}</tbody>
  </table>

  ${sections}

  <div style="margin-top:24px;padding-top:10px;border-top:1px solid #cbd5e1;font-size:11px;color:#64748b;">
    Hinweis: Automatisierte Aufbereitung als Informations- und Arbeitsgrundlage für Betriebsräte – keine individuelle Rechtsberatung im Sinne des RDG.
  </div>
</body>
</html>`;
}

export function exportSessionAsPdf(
  rulings: Ruling[],
  title = 'BR-Sitzungsvorlage: Aktuelle Rechtsprechung',
  notes: Record<string, string> = {}
) {
  if (rulings.length === 0) return;
  const html = buildReportHtml(rulings, title, notes, false);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1500);
  }, 250);
}

export function exportSessionAsWord(
  rulings: Ruling[],
  title = 'BR-Sitzungsvorlage: Aktuelle Rechtsprechung',
  notes: Record<string, string> = {}
) {
  if (rulings.length === 0) return;
  const html = buildReportHtml(rulings, title, notes, true);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `BR-Sitzungs-Briefing-${dateStr}.doc`);
}

export function exportSessionAsMarkdown(
  rulings: Ruling[],
  title = 'BR-Sitzungsvorlage: Aktuelle Rechtsprechung',
  notes: Record<string, string> = {}
) {
  if (rulings.length === 0) return;
  const dateStr = new Date().toISOString().slice(0, 10);
  const lines = [
    `# ${title}`,
    `Erstellt am ${formatDateDe(dateStr)} · ${rulings.length} Entscheidungen`,
    '',
  ];

  rulings.forEach((r, idx) => {
    const refs = r.betrvgRefs.map((b) => b.paragraph).join(', ') || '§ 80 BetrVG';
    const industries = (r.industries || ['Branchenübergreifend']).join(', ');
    const personalNote = notes[r.id]?.trim();
    lines.push(`## ${idx + 1}. ${r.headline}`);
    lines.push(`- **Gericht & Az.:** ${r.court}, \`${r.aktenzeichen}\` (${formatDateDe(r.date)})`);
    lines.push(`- **Relevanz:** ${r.relevance.toUpperCase()} (${r.relevanceScore}/5) | **Branchen:** ${industries}`);
    lines.push(`- **Normen:** ${refs}`);
    if (personalNote) {
      lines.push(`- **Eigene BR-Notiz:** ${personalNote}`);
    }
    lines.push(`- **Klartext:** ${r.summary}`);
    lines.push(`- **Bedeutung für den BR:** ${r.brImpact}`);
    lines.push(`- **Checkliste / To-dos:**`);
    r.actionItems.forEach((a) => lines.push(`  - [ ] ${a}`));
    lines.push(`- **Argumentationshilfe:** ${r.argumentationTip}`);
    lines.push(`- **Quelle:** ${r.sourceUrl}`);
    lines.push('');
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `BR-Sitzungs-Briefing-${dateStr}.md`);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
