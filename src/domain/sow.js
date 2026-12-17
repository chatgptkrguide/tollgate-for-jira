// Split a Confluence page (storage format, which is XHTML) into numbered clauses.
// Each paragraph, list item or table cell becomes one clause. The clause id is the
// number the author wrote ("3.1") when there is one, otherwise "<section>.<n>".

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };

export function decodeEntities(text) {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

const clean = (html) => decodeEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
// "3.1 Text", "3) Text", "A.2 Text" (appendix items)
const NUMBERED = /^((?:[A-Z]\.)?(?:\d+\.)*\d+)[.)]?\s+(.+)$/;

/**
 * Label for clauses under a heading: its own number ("6. Not included" -> "6"),
 * the appendix letter ("Appendix A: ..." -> "A"), "0" for a title before any numbered
 * heading, otherwise "S<position>" so ids never collide with real clause numbers.
 */
/** Headings of sections that list what the SOW does not cover. */
export const EXCLUSION_HEADING = /\b(?:not included|out of scope|exclusions?|excluded|not covered)\b/i;

/** True when the clause sits in an exclusions section. */
export const isExclusion = (clause) => EXCLUSION_HEADING.test(clause?.heading ?? '');

function labelForHeading(heading, sawNumbered, position) {
  const numbered = heading.match(/^((?:\d+\.)*\d+)[.)]?\s/);
  if (numbered) return numbered[1];
  const appendix = heading.match(/^(?:appendix|annex|schedule)\s+([A-Z0-9]+)\b/i);
  if (appendix) return appendix[1].toUpperCase();
  return sawNumbered ? `S${position}` : '0';
}

/**
 * @param {string} storage Confluence storage-format body
 * @returns {{id: string, heading: string, text: string}[]}
 */
export function splitClauses(storage) {
  const html = String(storage ?? '')
    // drop macros' parameters and CDATA bodies that are not readable text
    .replace(/<ac:parameter[^>]*>[\s\S]*?<\/ac:parameter>/g, ' ')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, ' ');

  // Turn the markup into lines: every block boundary becomes a line break and
  // headings get a marker. This copes with nested lists and tables without a parser.
  const HEADING = '\u0001';
  const text = html
    .replace(/<h[1-6]\b[^>]*>/gi, `\n${HEADING}`)
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<\/?(p|li|td|th|tr|ul|ol|table|tbody|thead|div|blockquote)\b[^>]*>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n');

  const clauses = [];
  const used = new Set();
  let heading = '';
  let section = 0;
  let item = 0;
  let sectionLabel = '0';
  let sawNumbered = false;

  for (const raw of text.split('\n')) {
    const isHeading = raw.startsWith(HEADING);
    const line = clean(isHeading ? raw.slice(1) : raw);
    if (!line) continue;
    if (isHeading) {
      heading = line;
      section += 1;
      // "6. Not included" -> section label "6"; unnumbered headings use their position
      sectionLabel = labelForHeading(heading, sawNumbered, section);
      if (/^\d/.test(sectionLabel)) sawNumbered = true;
      item = 0;
      continue;
    }
    item += 1;
    const numbered = line.match(NUMBERED);
    let id = numbered ? numbered[1] : `${sectionLabel}.${item}`;
    while (used.has(id)) id = `${id}'`;
    used.add(id);
    // Lines before the first numbered section (title, parties, dates) are kept for context but cannot decide scope.
    clauses.push(sectionLabel === '0' && !numbered ? { id, heading, text: line, preamble: true } : { id, heading, text: line });
  }
  return clauses;
}
