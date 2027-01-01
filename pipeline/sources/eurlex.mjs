import {
  extractAktenzeichen,
  fetchText,
  htmlToPlainText,
  normalizeId,
  parseRssItems,
  sleep,
  toIsoDate,
} from '../utils.mjs';

// Verified live official EUR-Lex RSS feed: "3 - Rechtsprechung des Gerichtshofs" (German)
const EURLEX_CJEU_RSS = 'https://eur-lex.europa.eu/DE/display-feed.rss?rssId=164';

const LABOR_KEYWORDS_REGEX =
  /(arbeitnehmer|arbeitgeber|arbeitszeit|arbeitsverh[äa]ltnis|arbeitsrecht|arbeitsvertrag|betriebsrat|betriebs[üu]bergang|massenentlassung|entlassung|k[üu]ndigung|urlaub|mindesturlaub|jahresurlaub|entgelt|gleichbehandlung|diskriminierung|befrist|teilzeit|leiharbeit|elternzeit|mutterschutz|sozialpolitik|datenschutz.*besch[äa]ftig|whistleblow|worker|employment|working time|collective redundanc|fixed-term|equal treatment|travailleur|licenciement|temps de travail)/i;

export async function fetchEurlexRulings({ maxItems = 6 } = {}) {
  const results = [];
  const errors = [];

  try {
    const xml = await fetchText(EURLEX_CJEU_RSS, { timeoutMs: 15000 });
    const items = parseRssItems(xml);

    const matching = items.filter((item) => {
      const hay = `${item.title} ${item.description}`;
      return LABOR_KEYWORDS_REGEX.test(hay);
    });

    for (const item of matching.slice(0, maxItems)) {
      const celexMatch = item.title.match(/CELEX:([0-9A-Z()_]+)/i);
      const celex = celexMatch?.[1] || '';
      const cleanTitle = item.title
        .replace(/^CELEX:[0-9A-Z()_]+:\s*/i, '')
        .replace(/#/g, ' – ')
        .replace(/\s+/g, ' ')
        .trim();

      let fullText = `${cleanTitle}\n\n${item.description}`;
      let ecli;

      // Try fetching the German HTML representation on EUR-Lex if CELEX is available
      if (celex) {
        try {
          const docUrl = `https://eur-lex.europa.eu/legal-content/DE/TXT/HTML/?uri=CELEX:${encodeURIComponent(celex)}`;
          const html = await fetchText(docUrl, { timeoutMs: 12000 });
          const text = htmlToPlainText(html);
          if (text.length > 400 && !/Dokument.*nicht verf[üu]gbar/i.test(text.slice(0, 500))) {
            fullText = text.slice(0, 18000);
            ecli = text.match(/ECLI:EU:C:[0-9A-Z:.]+/)?.[0];
          }
          await sleep(200);
        } catch {
          // Keep RSS description fallback if German HTML isn't published yet
        }
      }

      const az =
        extractAktenzeichen(fullText.slice(0, 2000)) ||
        extractAktenzeichen(cleanTitle) ||
        (celex ? `CELEX ${celex}` : 'EuGH');

      results.push({
        id: normalizeId('eugh', az, celex || item.link),
        aktenzeichen: az,
        ecli,
        court: 'Europäischer Gerichtshof (EuGH)',
        courtLevel: 'EuGH',
        date: toIsoDate(item.pubDate),
        publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
        sourceName: 'EUR-Lex (EuGH)',
        sourceUrl:
          celex
            ? `https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:${encodeURIComponent(celex)}`
            : item.link,
        documentStage: fullText.length > 1500 ? 'volltext' : 'pressemitteilung',
        originalTitle: cleanTitle.slice(0, 220),
        leitsatz: item.description ? item.description.slice(0, 320) : undefined,
        fullText: fullText.slice(0, 18000),
        rawExcerpt: fullText.slice(0, 600),
      });
    }
  } catch (err) {
    errors.push(`EUR-Lex RSS: ${err.message}`);
  }

  return { items: results, errors };
}
