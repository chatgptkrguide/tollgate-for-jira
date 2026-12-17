// Gaps in the agreement: requests the scope page could not decide, grouped by the clause they ran into.
// The agent turns each group into a proposed clause for the next agreement; code checks what it may cite.

/**
 * @param {{key: string, summary: string}[]} items
 * @param {Map<string, object>} verdicts
 * @returns {{clauseId: string|null, heading: string|null, keys: string[], requests: {key: string, summary: string, question: string|null, requestQuote: string|null}[]}[]}
 */
export function findGaps(items, verdicts) {
  const groups = new Map();
  for (const item of items) {
    const v = verdicts.get(item.key);
    if (v?.verdict !== 'UNCLEAR') continue;
    const id = v.sowClauseId ?? null;
    const g = groups.get(id) ?? { clauseId: id, heading: v.sowClauseHeading ? String(v.sowClauseHeading).replace(/^\d+(\.\d+)*\.?\s+/, '') : null, keys: [], requests: [] };
    g.keys.push(item.key);
    g.requests.push({ key: item.key, summary: item.summary, question: v.clientQuestion ?? null, requestQuote: v.requestQuote ?? null });
    groups.set(id, g);
  }
  return [...groups.values()].sort((a, b) => b.keys.length - a.keys.length);
}

export const MAX_PROPOSALS = 20;

/** Parse "BRL-6, BRL-31 BRL-32" into unique upper-case keys. */
export function parseKeys(value) {
  const list = Array.isArray(value) ? value : String(value ?? '').split(/[\s,;]+/);
  return [...new Set(list.map((k) => String(k).trim().toUpperCase()).filter((k) => /^[A-Z][A-Z0-9_]+-\d+$/.test(k)))];
}

/**
 * Check a proposed clause before it is stored. The model writes the wording; code decides what it may claim:
 * every cited request must be in this project and must have been judged UNCLEAR.
 */
export function validateProposal(input, { projectKey, verdicts }) {
  const errors = [];
  const keys = parseKeys(input?.issueKeys);
  const text = String(input?.proposedClause ?? '').trim();
  const reason = String(input?.reason ?? '').trim();
  if (!keys.length) errors.push('issueKeys must list the unclear work items this clause would decide, for example "BRL-6, BRL-31"');
  for (const k of keys) {
    if (k.split('-')[0] !== projectKey) errors.push(`${k} is not in ${projectKey}`);
    else if (verdicts.get(k)?.verdict !== 'UNCLEAR') errors.push(`${k} has no UNCLEAR verdict, so it is not a gap. Only cite requests the scope could not decide`);
  }
  if (text.length < 20 || text.length > 600) errors.push('proposedClause must be one clause of 20 to 600 characters, written like the scope page');
  if (reason.length > 400) errors.push('reason must be under 400 characters');
  return errors.length ? { ok: false, errors } : { ok: true, value: { issueKeys: keys, proposedClause: text, reason, basedOnClauseId: input?.basedOnClauseId ? String(input.basedOnClauseId).trim().slice(0, 12) : null } };
}
