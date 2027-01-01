import { fetchJson, htmlToPlainText, normalizeId, sleep, toIsoDate, truncateAtWord } from '../utils.mjs';

// Active major German Landesarbeitsgerichte (IDs verified live via https://de.openlegaldata.io/api/courts/?court_type=LAG)
const DEFAULT_LAG_COURTS = [
  { id: 436, name: 'Hessisches Landesarbeitsgericht', level: 'LAG' },
  { id: 127, name: 'Landesarbeitsgericht Baden-Württemberg', level: 'LAG' },
  { id: 305, name: 'Landesarbeitsgericht Berlin-Brandenburg', level: 'LAG' },
  { id: 793, name: 'Landesarbeitsgericht Düsseldorf', level: 'LAG' },
  { id: 381, name: 'Landesarbeitsgericht Hamburg', level: 'LAG' },
];

export async function fetchOldpLaborRulings({ maxTotal = 8, apiToken = '' } = {}) {
  const results = [];
  const errors = [];
  const headers = apiToken ? { Authorization: `Token ${apiToken}` } : {};

  // Fetch 2 newest decisions per LAG court, then sort by date and take top maxTotal
  const candidates = [];
  for (const court of DEFAULT_LAG_COURTS) {
    try {
      const url = `https://de.openlegaldata.io/api/cases/?court=${court.id}&ordering=-date&limit=3`;
      const data = await fetchJson(url, { headers, timeoutMs: 12000 });
      for (const c of data.results || []) {
        // Filter out purely tiny cost/procedure orders if file_number is just "Ta" unless we need volume, prefer Sa/TaBV/BV/SLa/Ca
        candidates.push({
          ...c,
          _courtName: c.court?.name || court.name,
          _level: c.court?.name?.includes('Landesarbeitsgericht') ? 'LAG' : 'ArbG',
        });
      }
      await sleep(150);
    } catch (err) {
      errors.push(`OLDP court ${court.name}: ${err.message}`);
    }
  }

  // Prioritize substantive cases (TaBV = Betriebsverfassung!, Sa/SLa = Berufung, BV = Beschlussverfahren) and newest dates
  const priorityScore = (fn = '') => {
    if (/TaBV|BV/i.test(fn)) return 3; // Direct BetrVG / Betriebsrat proceedings!
    if (/SLa|Sa\b/i.test(fn)) return 2;
    return 1;
  };

  candidates.sort((a, b) => {
    const dateDiff = (b.date || '').localeCompare(a.date || '');
    if (dateDiff !== 0) return dateDiff;
    return priorityScore(b.file_number) - priorityScore(a.file_number);
  });

  const selected = candidates.slice(0, maxTotal);

  for (const c of selected) {
    try {
      const detail = await fetchJson(`https://de.openlegaldata.io/api/cases/${c.id}/`, {
        headers,
        timeoutMs: 12000,
      });
      const fullText = htmlToPlainText(detail.content || '');
      if (fullText.length < 250) continue;

      const az = detail.file_number || c.file_number || `OLDP-${c.id}`;
      const courtName = detail.court?.name || c._courtName;
      const level = courtName.includes('Landesarbeitsgericht') ? 'LAG' : 'ArbG';

      // Try to extract first meaningful heading/leitsatz line
      const firstLines = fullText
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 20 && !/^Tenor$|^Gründe$|^Tatbestand$/i.test(l));
      const leitsatzMatch = fullText.match(/Leits[äa]tz[e]?:?\s*([^\n]{25,500})/i);
      const originalTitle =
        leitsatzMatch?.[1]?.trim() ||
        `${courtName} (${detail.type || 'Entscheidung'}) – ${az}`;

      results.push({
        id: normalizeId(level.toLowerCase(), `${courtName.slice(0, 12)}-${az}`, String(c.id)),
        aktenzeichen: az,
        ecli: detail.ecli || undefined,
        court: courtName,
        courtLevel: level,
        date: toIsoDate(detail.date || c.date),
        publishedAt: detail.updated_date || detail.created_date || new Date().toISOString(),
        sourceName: 'Open Legal Data (LAG/ArbG)',
        sourceUrl: `https://de.openlegaldata.io/case/${detail.slug || c.slug}/`,
        documentStage: 'volltext',
        originalTitle: truncateAtWord(originalTitle, 220),
        leitsatz: leitsatzMatch?.[1]?.trim() || (firstLines[0] ? truncateAtWord(firstLines[0], 320) : undefined),
        fullText: fullText.slice(0, 18000),
        rawExcerpt: truncateAtWord(fullText, 600),
      });

      await sleep(200);
    } catch (err) {
      errors.push(`OLDP detail ${c.id}: ${err.message}`);
    }
  }

  return { items: results, errors };
}
