// Text normalization shared by the quote guard.
// Models often change typography when they copy a sentence (curly quotes, dashes,
// non-breaking spaces, line breaks). We forgive those differences and nothing else.

const REPLACEMENTS = [
  [/[‘’‚‛′]/g, "'"], // curly single quotes and primes
  [/[“”„‟″]/g, '"'], // curly double quotes
  [/[‐-―−]/g, '-'], // hyphens, en/em dashes, minus sign
  [/…/g, '...'], // ellipsis character
  [/[   ​]/g, ' '], // non-breaking and zero-width spaces
];

/** Normalize text for comparison: NFKC, plain punctuation, single spaces, lower case. */
export function normalize(text) {
  let out = String(text ?? '').normalize('NFKC');
  for (const [pattern, replacement] of REPLACEMENTS) out = out.replace(pattern, replacement);
  return out.replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Normalize a quote: same as normalize, plus strip wrapping quotes and trailing dots or ellipsis. */
export function normalizeQuote(quote) {
  return normalize(quote)
    .replace(/^["'\s]+|["'\s]+$/g, '')
    .replace(/^\.{3}\s*|\s*\.{3}$/g, '')
    .replace(/[.,;:]+$/, '')
    .trim();
}
