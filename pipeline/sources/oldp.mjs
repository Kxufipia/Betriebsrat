import { fetchJson, htmlToPlainText, normalizeId, sleep, toIsoDate, truncateAtWord } from '../utils.mjs';

// All 18 German Landesarbeitsgerichte (verified live via https://de.openlegaldata.io/api/courts/?court_type=LAG)
const ALL_LAG_COURTS = [
  { id: 436, code: 'LAGHE', name: 'Hessisches Landesarbeitsgericht', level: 'LAG' },
  { id: 127, code: 'LAGBW', name: 'Landesarbeitsgericht Baden-Württemberg', level: 'LAG' },
  { id: 305, code: 'LAGBEBB', name: 'Landesarbeitsgericht Berlin-Brandenburg', level: 'LAG' },
  { id: 362, code: 'LAGHB', name: 'Landesarbeitsgericht Bremen', level: 'LAG' },
  { id: 793, code: 'LAGD', name: 'Landesarbeitsgericht Düsseldorf', level: 'LAG' },
  { id: 381, code: 'LAGHH', name: 'Landesarbeitsgericht Hamburg', level: 'LAG' },
  { id: 794, code: 'LAGHAM', name: 'Landesarbeitsgericht Hamm', level: 'LAG' },
  { id: 795, code: 'LAGK', name: 'Landesarbeitsgericht Köln', level: 'LAG' },
  { id: 476, code: 'LAGMV', name: 'Landesarbeitsgericht Mecklenburg-Vorpommern', level: 'LAG' },
  { id: 252, code: 'LAGMUEN', name: 'Landesarbeitsgericht München', level: 'LAG' },
  { id: 586, code: 'LAGNI', name: 'Landesarbeitsgericht Niedersachsen', level: 'LAG' },
  { id: 253, code: 'LAGNUER', name: 'Landesarbeitsgericht Nürnberg', level: 'LAG' },
  { id: 899, code: 'LAGRLP', name: 'Landesarbeitsgericht Rheinland-Pfalz', level: 'LAG' },
  { id: 935, code: 'LAGSL', name: 'Landesarbeitsgericht Saarland Saarbrücken', level: 'LAG' },
  { id: 1020, code: 'LAGST', name: 'Landesarbeitsgericht Sachsen-Anhalt', level: 'LAG' },
  { id: 1061, code: 'LARBGSH', name: 'Landesarbeitsgericht Schleswig-Holstein', level: 'LAG' },
  { id: 980, code: 'LAGSN', name: 'Sächsisches Landesarbeitsgericht', level: 'LAG' },
  { id: 1112, code: 'LAGTH', name: 'Thüringer Landesarbeitsgericht', level: 'LAG' },
];

// Most active German Arbeitsgerichte (1st instance) on Open Legal Data
const ACTIVE_ARBG_COURTS = [
  { id: 121, code: 'ARBGMAN', name: 'Arbeitsgericht Mannheim', level: 'ArbG' },
  { id: 771, code: 'ARBGK', name: 'Arbeitsgericht Köln', level: 'ArbG' },
  { id: 303, code: 'ARBGBE', name: 'Arbeitsgericht Berlin', level: 'ArbG' },
  { id: 763, code: 'ARBGD', name: 'Arbeitsgericht Düsseldorf', level: 'ArbG' },
  { id: 764, code: 'ARBGE', name: 'Arbeitsgericht Essen', level: 'ArbG' },
  { id: 119, code: 'ARBGKAR', name: 'Arbeitsgericht Karlsruhe', level: 'ArbG' },
  { id: 754, code: 'ARBGAC', name: 'Arbeitsgericht Aachen', level: 'ArbG' },
  { id: 759, code: 'ARBGBN', name: 'Arbeitsgericht Bonn', level: 'ArbG' },
  { id: 124, code: 'ARBGSTU', name: 'Arbeitsgericht Stuttgart', level: 'ArbG' },
  { id: 376, code: 'ARBGHH', name: 'Arbeitsgericht Hamburg', level: 'ArbG' },
];

async function fetchCourtBatch(courts, limitPerCourt, headers, errors) {
  const candidates = [];
  const BATCH_SIZE = 4;

  for (let i = 0; i < courts.length; i += BATCH_SIZE) {
    const batch = courts.slice(i, i + BATCH_SIZE);
    const settled = await Promise.allSettled(
      batch.map(async (court) => {
        const url = `https://de.openlegaldata.io/api/cases/?court=${court.id}&ordering=-date&limit=${limitPerCourt}`;
        const data = await fetchJson(url, { headers, timeoutMs: 12000 });
        return (data.results || []).map((c) => ({
          ...c,
          _courtName: c.court?.name || court.name,
          _level: court.level,
        }));
      })
    );

    settled.forEach((res, idx) => {
      if (res.status === 'fulfilled') {
        candidates.push(...res.value);
      } else {
        errors.push(`OLDP court ${batch[idx].name}: ${res.reason?.message || res.reason}`);
      }
    });

    await sleep(140);
  }

  return candidates;
}

function priorityScore(fn = '') {
  if (/TaBV|BVGa|\bBV\b/i.test(fn)) return 4; // Direct Betriebsverfassung / Betriebsrat proceedings!
  if (/SLa|SaGa|\bSa\b/i.test(fn)) return 3;  // LAG Berufungen
  if (/\bCa\b|\bGa\b/i.test(fn)) return 2;    // ArbG Urteilsverfahren
  return 1;                                    // Kosten-/Verfahrensbeschlüsse (Ta)
}

export async function fetchOldpLaborRulings({
  maxLag = 10,
  maxArbg = 4,
  apiToken = '',
} = {}) {
  const results = [];
  const errors = [];
  const headers = apiToken ? { Authorization: `Token ${apiToken}` } : {};

  // Query ALL 18 LAGs + top 10 active ArbGs in polite parallel batches
  const [lagCandidates, arbgCandidates] = await Promise.all([
    fetchCourtBatch(ALL_LAG_COURTS, 2, headers, errors),
    fetchCourtBatch(ACTIVE_ARBG_COURTS, 2, headers, errors),
  ]);

  const sortCandidates = (list) =>
    [...list].sort((a, b) => {
      // Balance recency with BetrVG/substantive case priority
      const dateDiff = (b.date || '').localeCompare(a.date || '');
      if (dateDiff !== 0) return dateDiff;
      return priorityScore(b.file_number) - priorityScore(a.file_number);
    });

  // Ensure diversity across courts (max 2 per court) while prioritizing TaBV/BV and newest decisions
  const pickDiverse = (sorted, maxCount) => {
    const picked = [];
    const perCourt = new Map();
    // First pass: prioritize TaBV/BV (direct Betriebsrat cases) from recent 18 months
    for (const c of sorted) {
      if (picked.length >= maxCount) break;
      if (priorityScore(c.file_number) < 4) continue;
      const count = perCourt.get(c._courtName) || 0;
      if (count >= 2) continue;
      picked.push(c);
      perCourt.set(c._courtName, count + 1);
    }
    // Second pass: fill remaining slots with newest substantive decisions across courts
    const pickedIds = new Set(picked.map((p) => p.id));
    for (const c of sorted) {
      if (picked.length >= maxCount) break;
      if (pickedIds.has(c.id)) continue;
      const count = perCourt.get(c._courtName) || 0;
      if (count >= 2) continue;
      picked.push(c);
      pickedIds.add(c.id);
      perCourt.set(c._courtName, count + 1);
    }
    return picked;
  };

  const selected = [
    ...pickDiverse(sortCandidates(lagCandidates), maxLag),
    ...pickDiverse(sortCandidates(arbgCandidates), maxArbg),
  ];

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
        sourceName: level === 'LAG' ? 'Open Legal Data (18 LAGs)' : 'Open Legal Data (ArbG)',
        sourceUrl: `https://de.openlegaldata.io/case/${detail.slug || c.slug}/`,
        documentStage: 'volltext',
        originalTitle: truncateAtWord(originalTitle, 220),
        leitsatz: leitsatzMatch?.[1]?.trim() || (firstLines[0] ? truncateAtWord(firstLines[0], 320) : undefined),
        fullText: fullText.slice(0, 18000),
        rawExcerpt: truncateAtWord(fullText, 600),
      });

      await sleep(160);
    } catch (err) {
      errors.push(`OLDP detail ${c.id}: ${err.message}`);
    }
  }

  return { items: results, errors };
}
