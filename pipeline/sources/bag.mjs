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

const BAG_FEEDS = [
  {
    name: 'BAG Pressemitteilung',
    url: 'https://www.bundesarbeitsgericht.de/feed/presse/neueste',
    stage: 'pressemitteilung',
  },
  {
    name: 'BAG Entscheidung',
    url: 'https://www.bundesarbeitsgericht.de/feed/entscheidung/neueste',
    stage: 'volltext',
  },
];

function extractBagMainText(html) {
  const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html;
  return htmlToPlainText(main);
}

function extractLeitsatz(text) {
  const m = text.match(/Leitsatz\s+([\s\S]{20,1200}?)(?:\n\n|Tatbestand|Gründe|Orientierungssatz|Tenor)/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : undefined;
}

export async function fetchBagRulings({ maxPerFeed = 8 } = {}) {
  const results = [];
  const errors = [];

  for (const feed of BAG_FEEDS) {
    try {
      const xml = await fetchText(feed.url);
      const items = parseRssItems(xml).slice(0, maxPerFeed);

      for (const item of items) {
        if (!item.link) continue;
        // Skip purely procedural notices without decision substance if possible, keep press releases
        try {
          const html = await fetchText(item.link, { timeoutMs: 12000 });
          const fullText = extractBagMainText(html);
          const az =
            extractAktenzeichen(item.title) ||
            extractAktenzeichen(fullText);

          // Skip non-ruling judicial personnel or organizational press notices
          if (!az && /neue[rn]?\s+(?:Vorsitzende|Richter)|Ruhestand|Jahresbericht|im\s+Amt\s+verabschiedet/i.test(`${item.title} ${fullText.slice(0, 600)}`)) {
            continue;
          }

          const finalAz = az || item.title.slice(0, 40);
          const ecliMatch = fullText.match(/ECLI:DE:BAG:[0-9A-Z:.]+/);
          const leitsatz = extractLeitsatz(fullText);

          // For BAG Entscheidungen RSS, item.title is often the Aktenzeichen and item.description is the title/subject
          const originalTitle =
            feed.stage === 'volltext' && item.description && item.description.length > item.title.length
              ? item.description
              : item.title;

          results.push({
            id: normalizeId('bag', finalAz, item.link),
            aktenzeichen: finalAz,
            ecli: ecliMatch?.[0],
            court: 'Bundesarbeitsgericht (BAG)',
            courtLevel: 'BAG',
            date: toIsoDate(item.pubDate),
            publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
            sourceName: feed.name,
            sourceUrl: item.link,
            documentStage: feed.stage,
            originalTitle,
            leitsatz,
            fullText: fullText.slice(0, 18000),
            rawExcerpt: truncateAtWord(fullText, 600),
          });

          await sleep(180);
        } catch (err) {
          errors.push(`BAG item ${item.link}: ${err.message}`);
        }
      }
    } catch (err) {
      errors.push(`BAG feed ${feed.url}: ${err.message}`);
    }
  }

  return { items: results, errors };
}
