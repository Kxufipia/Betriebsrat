export function formatDateDe(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

const OTHER_LAW_REGEX =
  /\b(ArbGG|SGB|AGG|BGB|KSchG|AÜG|TzBfG|TVG|ArbZG|BUrlG|EFZG|DrittelbG|MitbestG|DSGVO|BDSG|GG|AEUV|GRCh|ZPO|GKG|RVG|SGB\s*[IVX0-9]+)\b/i;

/**
 * Extracts normalized main BetrVG section (e.g. "§ 87 BetrVG") ONLY for actual BetrVG norms.
 * Excludes non-BetrVG laws like "§ 2a ArbGG" or "§ 178 SGB IX".
 */
export function normalizeBetrVGSection(paragraph: string): string | null {
  if (OTHER_LAW_REGEX.test(paragraph) && !/\bBetrVG\b/i.test(paragraph)) {
    return null;
  }
  const m = paragraph.match(/§\s*(\d+[a-z]?)/i);
  if (!m) return null;
  const num = parseInt(m[1], 10);
  if (Number.isNaN(num) || num < 1 || num > 132) return null;
  return `§ ${m[1].toLowerCase()} BetrVG`;
}
