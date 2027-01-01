import {
  buildLawUrl,
  decodeHtmlEntities,
  fetchText,
  htmlToPlainText,
  normalizeId,
  sleep,
} from '../utils.mjs';

const BAG_TERMINE_RSS = 'https://www.bundesarbeitsgericht.de/feed/termine/neueste';

function parseGermanDate(str = '') {
  const m = str.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (!m) return '';
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function parseTime(str = '') {
  const m = str.match(/(\d{1,2}:\d{2}\s*Uhr)/i);
  return m ? m[1] : '';
}

function extractSenatFromAz(az = '') {
  const m = az.match(/^(\d{1,2})\s+/);
  return m ? `${m[1]}. Senat` : 'BAG';
}

const TERMIN_RULES = [
  {
    regex: /\bABR\b|betriebsrat|betrvg|betriebsvereinbarung|mitbestimmung|einigungsstelle|sozialplan|interessenausgleich|betriebsratswahl|freistellung|gesamtb/i,
    topic: 'Mitbestimmung & BetrVG',
    betrvg: { paragraph: '§ 87 BetrVG', title: 'Mitbestimmungsrechte des Betriebsrats' },
    preview: 'Direktes Betriebsverfassungs- oder Mitbestimmungsverfahren vor dem BAG – Ausgang kann bestehende BVs und BR-Praxis unmittelbar prägen.',
    boost: 2,
  },
  {
    regex: /k[üu]ndigung|abmahnung|aufl[öo]sung|massenentlassung|kschg/i,
    topic: 'Kündigung',
    betrvg: { paragraph: '§ 102 BetrVG', title: 'Mitbestimmung bei Kündigungen' },
    preview: 'Grundsatzfragen zum Kündigungsschutz – relevant für Anhörungen nach § 102 BetrVG und Widerspruchsstrategien.',
    boost: 1,
  },
  {
    regex: /arbeitszeit|urlaub|[üu]berstunden|schicht|bereitschaft|teilzeit|befrist|zeiterfassung/i,
    topic: 'Arbeitszeit & Urlaub',
    betrvg: { paragraph: '§ 87 Abs. 1 Nr. 2 BetrVG', title: 'Arbeitszeit & Urlaubsgrundsätze' },
    preview: 'Auswirkungen auf Arbeitszeit-, Schicht- oder Urlaubsregelungen möglich – laufende BV-Verhandlungen im Blick behalten.',
    boost: 1,
  },
  {
    regex: /eingruppierung|entgelt|verg[üu]tung|lohn|gehalt|zulage|tarif|pr[äa]mie|bonus|tv[öo]d|tv-l|entgelttransparenz/i,
    topic: 'Vergütung & Tarif',
    betrvg: { paragraph: '§ 99 BetrVG', title: 'Mitbestimmung bei Eingruppierung & Entgelt' },
    preview: 'Wichtig für Eingruppierungsprüfungen (§ 99 BetrVG) und betriebliche Lohngestaltung (§ 87 Abs. 1 Nr. 10 BetrVG).',
    boost: 1,
  },
  {
    regex: /leiharbeit|arbeitnehmer[üu]berlassung|a[üu]g|werkvertrag|fremdpersonal/i,
    topic: 'Leiharbeit & Befristung',
    betrvg: { paragraph: '§ 99 BetrVG', title: 'Einsatz von Fremdpersonal' },
    preview: 'Relevant für Einsatzdauer, Überwachungspflichten (§ 80 BetrVG) und Zustimmung beim Fremdpersonaleinsatz.',
    boost: 1,
  },
  {
    regex: /diskriminierung|agg\b|gleichbehandlung|schwerbehind|inklusion|datenschutz|dsgvo|überwachung|k[üu]nstliche intelligenz/i,
    topic: 'Gleichbehandlung, IT & Datenschutz',
    betrvg: { paragraph: '§ 75 BetrVG', title: 'Grundsätze für die Behandlung der Betriebsangehörigen' },
    preview: 'Berührt Schutz- und Überwachungspflichten von Betriebsrat und SBV (u. a. § 75, § 80, § 87 Abs. 1 Nr. 6 BetrVG).',
    boost: 1,
  },
];

function classifyTermin(az, subject) {
  const hay = `${az} ${subject}`;
  const isDirectBetrVG = /\bABR\b/i.test(az) || /betriebsrat|betrvg|betriebsvereinbarung|mitbestimmung|einigungsstelle|sozialplan|betriebsratswahl/i.test(hay);

  const topics = [];
  const refsMap = new Map();
  let preview = '';
  let score = isDirectBetrVG ? 4 : 2;

  for (const rule of TERMIN_RULES) {
    if (rule.regex.test(hay)) {
      topics.push(rule.topic);
      refsMap.set(rule.betrvg.paragraph, {
        ...rule.betrvg,
        url: buildLawUrl(rule.betrvg.paragraph),
      });
      if (!preview) preview = rule.preview;
      score += rule.boost;
    }
  }

  if (topics.length === 0) {
    topics.push('Arbeitsrecht allgemein');
    refsMap.set('§ 80 BetrVG', {
      paragraph: '§ 80 BetrVG',
      title: 'Allgemeine Aufgaben & Überwachungspflicht',
      url: buildLawUrl('§ 80 BetrVG'),
    });
    preview = 'Anstehende BAG-Verhandlung – Ausgang im Rahmen der allgemeinen Überwachungsaufgabe (§ 80 BetrVG) beobachten.';
  }

  const relevance = score >= 4 ? 'hoch' : score >= 3 ? 'mittel' : 'gering';

  return {
    isDirectBetrVG,
    relevance,
    brPreview: preview,
    topics: topics.slice(0, 2),
    betrvgRefs: [...refsMap.values()].slice(0, 3),
  };
}

export async function fetchBagTermine({ maxDetailFetch = 24 } = {}) {
  const items = [];
  const errors = [];

  try {
    const xml = await fetchText(BAG_TERMINE_RSS, { timeoutMs: 15000 });
    const chunks = xml.split('<item>').slice(1);
    const todayIso = new Date().toISOString().slice(0, 10);

    for (const chunk of chunks) {
      const endIdx = chunk.indexOf('</item>');
      const body = endIdx >= 0 ? chunk.slice(0, endIdx) : chunk;
      const tag = (name) => {
        const m = body.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'));
        return m ? decodeHtmlEntities(m[1]).trim() : '';
      };

      const az = tag('title').replace(/\s+/g, ' ').trim();
      const link = tag('link').trim();
      const rawDesc = tag('description');
      const plainDesc = htmlToPlainText(rawDesc);

      const hearingDate = parseGermanDate(plainDesc);
      const hearingTime = parseTime(plainDesc);
      const subject = plainDesc
        .replace(/\d{2}\.\d{2}\.\d{4},?\s*\d{1,2}:\d{2}\s*Uhr/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (!az || !hearingDate) continue;
      // Only include today and upcoming hearings
      if (hearingDate < todayIso) continue;

      const meta = classifyTermin(az, subject);
      items.push({
        id: normalizeId('bag-termin', az, `${hearingDate}-${az}`),
        aktenzeichen: az,
        senat: extractSenatFromAz(az),
        hearingDate,
        hearingTime: hearingTime || 'n.n.',
        subject: subject || `Verhandlungstermin ${az}`,
        sourceUrl: link,
        ...meta,
      });
    }

    // Sort nearest upcoming first, with direct BetrVG proceedings prioritized on same date
    items.sort((a, b) => {
      const d = a.hearingDate.localeCompare(b.hearingDate);
      if (d !== 0) return d;
      if (a.isDirectBetrVG !== b.isDirectBetrVG) return a.isDirectBetrVG ? -1 : 1;
      return a.hearingTime.localeCompare(b.hearingTime);
    });

    // Enrich top upcoming & all direct BetrVG hearings with Vorinstanz from BAG HTML page
    const toEnrich = [
      ...items.filter((t) => t.isDirectBetrVG),
      ...items.filter((t) => !t.isDirectBetrVG),
    ].slice(0, maxDetailFetch);

    for (const termin of toEnrich) {
      if (!termin.sourceUrl) continue;
      try {
        const html = await fetchText(termin.sourceUrl, { timeoutMs: 10000 });
        const main = htmlToPlainText(html.match(/<main[\s\S]*?<\/main>/i)?.[0] || '');
        const vorMatch = main.match(/Vorinstanz\s+([^\n]{6,160})/i);
        if (vorMatch) {
          termin.vorinstanz = vorMatch[1].replace(/\s+/g, ' ').trim();
        }
        await sleep(100);
      } catch {
        // Keep basic RSS entry if detail fetch fails
      }
    }
  } catch (err) {
    errors.push(`BAG Termine RSS: ${err.message}`);
  }

  return { items, errors };
}
