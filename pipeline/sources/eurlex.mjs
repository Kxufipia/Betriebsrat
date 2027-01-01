import {
  extractAktenzeichen,
  fetchText,
  htmlToPlainText,
  normalizeId,
  parseRssItems,
  sleep,
  toIsoDate,
  truncateAtWord,
} from '../utils.mjs';

// Verified live official EUR-Lex RSS feed: "3 - Rechtsprechung des Gerichtshofs" (German)
const EURLEX_CJEU_RSS = 'https://eur-lex.europa.eu/DE/display-feed.rss?rssId=164';

// Strict labor/employment/social-policy filter (avoids consumer-credit, tax, telecom false positives)
const STRICT_LABOR_REGEX =
  /(arbeitnehmer|arbeitgeber|arbeitszeit|arbeitsverh[äa]ltnis|arbeitsvertrag|arbeitsrecht|arbeitsbedingungen|betriebsrat|betriebs[üu]bergang|massenentlassung|k[üu]ndigungsschutz|jahresurlaub|mindesturlaub|bezahlter\s+urlaub|leiharbeit|zeitarbeit|elternzeit|mutterschutz|teilzeitarbeit|befristete\s+arbeitsvertr[äa]ge|sozialpolitik|entgeltgleichheit|gleichbehandlung\s+in\s+besch[äa]ftigung|arbeitsschutz|besch[äa]ftigtendatenschutz|betriebliche\s+altersversorgung|tarifvertrag|streikrecht|richtlinie\s+(?:2003\/88|2000\/78|2006\/54|1999\/70|98\/59|2001\/23|2008\/104|2019\/1152|2019\/1158|97\/81))/i;

const NON_LABOR_EXCLUSION_REGEX =
  /(verbraucherkredit|kreditvertrag|mehrwertsteuer|umsatzsteuer|zollkodex|markenrecht|unionsmarke|asyl|fl[üu]chtling|haftbefehl|fluggastrechte|beihilfe|kartellrecht|vergaberecht|energiesteuer)/i;

export async function fetchEurlexRulings({ maxItems = 6 } = {}) {
  const results = [];
  const errors = [];
  const seenAz = new Set();

  try {
    const xml = await fetchText(EURLEX_CJEU_RSS, { timeoutMs: 15000 });
    const items = parseRssItems(xml);

    // Prefer full judgments over _SUM / _RES summary notices when both exist in the feed
    const sortedItems = [...items].sort((a, b) => {
      const aIsSummary = /_(?:SUM|RES)\b/i.test(a.title) ? 1 : 0;
      const bIsSummary = /_(?:SUM|RES)\b/i.test(b.title) ? 1 : 0;
      return aIsSummary - bIsSummary;
    });

    const matching = sortedItems.filter((item) => {
      const hay = `${item.title} ${item.description}`;
      if (!STRICT_LABOR_REGEX.test(hay)) return false;
      // Exclude consumer/tax/asylum cases unless they explicitly mention core employment terms
      if (
        NON_LABOR_EXCLUSION_REGEX.test(hay) &&
        !/(arbeitnehmer|arbeitsverh[äa]ltnis|arbeitszeit|betriebsrat|massenentlassung|betriebs[üu]bergang)/i.test(hay)
      ) {
        return false;
      }
      return true;
    });

    for (const item of matching) {
      if (results.length >= maxItems) break;

      const celexMatch = item.title.match(/CELEX:([0-9A-Z()_]+)/i);
      const celex = celexMatch?.[1] || '';
      const cleanTitle = item.title
        .replace(/^CELEX:[0-9A-Z()_]+:\s*/i, '')
        .replace(/#/g, ' – ')
        .replace(/^(?:Urteil|Beschluss)\s+des\s+Gerichtshofs\s*(?:\([^)]+\)\s*)?vom\s+\d{1,2}\.\s+[A-Za-zäöüÄÖÜ]+\s+\d{4}\.\s*[–-]\s*/i, '')
        .replace(/\s+/g, ' ')
        .trim();

      let fullText = `${cleanTitle}\n\n${item.description}`;
      let ecli;
      let germanAvailable = true;

      // Try fetching the German HTML representation on EUR-Lex if CELEX is available
      if (celex) {
        try {
          const docUrl = `https://eur-lex.europa.eu/legal-content/DE/TXT/HTML/?uri=CELEX:${encodeURIComponent(celex)}`;
          const html = await fetchText(docUrl, { timeoutMs: 12000 });
          const text = htmlToPlainText(html);
          if (/Dieses Dokument existiert nicht auf Deutsch|Dokument.*nicht verf[üu]gbar/i.test(text.slice(0, 800))) {
            germanAvailable = false;
          } else if (text.length > 400) {
            fullText = text.slice(0, 18000);
            ecli = text.match(/ECLI:EU:C:[0-9A-Z:.]+/)?.[0];
          }
          await sleep(200);
        } catch {
          // Keep RSS description fallback if German HTML fails to load
        }
      }

      // Skip entries without a German version (avoids English/French stubs like "Order of the Court...")
      if (!germanAvailable || /^(?:Order|Judgment|Ordonnance|Arr[êe]t)\s+of\s+the\s+Court|^(?:Ordonnance|Arr[êe]t)\s+de\s+la\s+Cour/i.test(cleanTitle)) {
        continue;
      }

      // Double-check fetched full text against strict labor keywords & non-labor exclusions
      if (!STRICT_LABOR_REGEX.test(fullText.slice(0, 8000))) {
        continue;
      }

      const az =
        extractAktenzeichen(fullText.slice(0, 2000)) ||
        extractAktenzeichen(cleanTitle) ||
        (celex ? `CELEX ${celex}` : 'EuGH');

      // Deduplicate within EUR-Lex feed (e.g. C-799/23 full text vs _RES summary)
      const azKey = az.toLowerCase();
      if (seenAz.has(azKey)) continue;
      seenAz.add(azKey);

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
        originalTitle: truncateAtWord(cleanTitle, 220),
        leitsatz: item.description ? truncateAtWord(item.description, 320) : undefined,
        fullText: fullText.slice(0, 18000),
        rawExcerpt: truncateAtWord(fullText, 600),
      });
    }
  } catch (err) {
    errors.push(`EUR-Lex RSS: ${err.message}`);
  }

  return { items: results, errors };
}
