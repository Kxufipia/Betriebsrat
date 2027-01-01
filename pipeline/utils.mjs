export const USER_AGENT =
  'Betriebsrat-Rechtsprechungs-Radar/0.1 (+https://github.com/Kxufipia/Betriebsrat)';

export async function fetchText(url, options = {}) {
  const { headers = {}, timeoutMs = 15000 } = options;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, ...headers },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return await res.text();
}

export async function fetchJson(url, options = {}) {
  const text = await fetchText(url, {
    ...options,
    headers: { Accept: 'application/json', ...(options.headers || {}) },
  });
  return JSON.parse(text);
}

export function decodeHtmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&#8211;|&ndash;/gi, '–')
    .replace(/&#8212;|&mdash;/gi, '—')
    .replace(/&#8220;|&#8222;|&bdquo;|&ldquo;/gi, '"')
    .replace(/&#167;|&sect;/gi, '§')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function htmlToPlainText(html = '') {
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(stripped)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

export function parseRssItems(xml = '') {
  const chunks = xml.split('<item>').slice(1);
  return chunks.map((chunk) => {
    const endIdx = chunk.indexOf('</item>');
    const body = endIdx >= 0 ? chunk.slice(0, endIdx) : chunk;
    const tag = (name) => {
      const m = body.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'));
      return m ? decodeHtmlEntities(m[1]).trim() : '';
    };
    return {
      title: tag('title'),
      link: tag('link'),
      pubDate: tag('pubDate'),
      description: htmlToPlainText(tag('description')),
      guid: tag('guid'),
    };
  });
}

export function extractAktenzeichen(text = '') {
  // Matches German labor court file numbers like:
  // "8 AZR 153/25", "1 ABR 14/24", "12 Ta 318/26", "5 TaBV 31/26", "4 SLa 51/24", "C-123/25"
  const deMatch = text.match(
    /\b(\d{1,2}\s+(?:AZR|ABR|AZB|AZN|ABN|GS|AS|Sa|SLa|SaGa|Ta|TaBV|TaBVGa|Ca|BV|BVGa|Ga)\s+\d+\/\d{2}(?:\s*\([A-Z]\))?)\b/
  );
  if (deMatch) return deMatch[1].replace(/\s+/g, ' ').trim();

  const euMatch = text.match(/\b((?:C|T)-\d+\/\d{2})\b/);
  if (euMatch) return euMatch[1];

  return '';
}

export function normalizeId(prefix, aktenzeichen, fallback = '') {
  const base = (aktenzeichen || fallback)
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${prefix}-${base || Date.now()}`;
}

export function toIsoDate(input) {
  if (!input) return new Date().toISOString().slice(0, 10);
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) {
    const m = String(input).match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    return new Date().toISOString().slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

const LAW_SLUGS = [
  { regex: /\bBetrVG\b/i, slug: 'betrvg' },
  { regex: /\bArbGG\b/i, slug: 'arbgg' },
  { regex: /\bKSchG\b/i, slug: 'kschg' },
  { regex: /\bAGG\b/i, slug: 'agg' },
  { regex: /\bAÜG\b/i, slug: 'a_g' },
  { regex: /\bTzBfG\b/i, slug: 'tzbfg' },
  { regex: /\bArbZG\b/i, slug: 'arbzg' },
  { regex: /\bBUrlG\b/i, slug: 'burlg' },
  { regex: /\bEFZG\b/i, slug: 'entgfg' },
  { regex: /\bSGB\s*(?:IX|9)\b/i, slug: 'sgb_9_2018' },
  { regex: /\bSGB\s*(?:VII|7)\b/i, slug: 'sgb_7' },
  { regex: /\bDrittelbG\b/i, slug: 'drittelbg' },
  { regex: /\bMitbestG\b/i, slug: 'mitbestg' },
  { regex: /\bTVG\b/i, slug: 'tvg' },
  { regex: /\bBGB\b/i, slug: 'bgb' },
  { regex: /\bBDSG\b/i, slug: 'bdsg_2018' },
];

export function buildLawUrl(paragraphStr) {
  const str = String(paragraphStr || '');
  const m = str.match(/§\s*(\d+[a-z]?)/i);
  const matchedLaw = LAW_SLUGS.find((entry) => entry.regex.test(str));
  const slug = matchedLaw ? matchedLaw.slug : 'betrvg';

  if (!m) return `https://www.gesetze-im-internet.de/${slug}/`;
  return `https://www.gesetze-im-internet.de/${slug}/__${m[1].toLowerCase()}.html`;
}

// Backwards-compatible alias
export const buildBetrVGUrl = buildLawUrl;

export function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateRssXml(rulings, siteUrl = 'https://kxufipia.github.io/Betriebsrat/') {
  const items = rulings
    .slice(0, 40)
    .map((r) => {
      const pubDate = new Date(r.publishedAt || r.date).toUTCString();
      const desc = `[${r.courtLevel} | Relevanz: ${r.relevance.toUpperCase()}] ${r.summary} — BR-Bedeutung: ${r.brImpact}`;
      return `    <item>
      <title>${escapeXml(`${r.headline} (${r.court} ${r.aktenzeichen})`)}</title>
      <link>${escapeXml(r.sourceUrl)}</link>
      <guid isPermaLink="false">${escapeXml(r.id)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(desc)}</description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>BR-Rechtsprechungs-Radar</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Tägliche Arbeitsrechts-Entscheidungen von BAG, LAG, ArbG und EuGH aus Betriebsrats-Perspektive</description>
    <language>de-DE</language>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function truncateAtWord(str = '', maxLen = 120) {
  const clean = String(str).replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxLen * 0.55) ? slice.slice(0, lastSpace) : slice;
  return cut.replace(/[,;:\-–—(\s]+$/, '').trim() + '…';
}
