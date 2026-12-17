// The tollgate itself: a workflow validator that stops work from starting on extra work nobody has priced.
// Pure function so every branch can be tested without Jira. No model is involved: it only reads stored verdicts.

const OWN_LABELS = new Set(['tollgate', 'change-request']);

/**
 * @param {object} p
 * @param {string} p.issueKey
 * @param {string[]} p.labels         labels of the work item being moved
 * @param {boolean} p.configured     the project has a linked scope page
 * @param {null | object} p.verdict  the stored verdict (Forge storage, never the issue property)
 * @param {(amount: number, currency: string) => string} p.money
 * @returns {{result: boolean, errorMessage?: string}}
 */
export function gateDecision({ issueKey, labels = [], configured, verdict, money }) {
  // Spaces without a scope page, and Tollgate's own change requests, are never held up.
  if (!configured || labels.some((l) => OWN_LABELS.has(l))) return { result: true };

  if (!verdict) {
    return { result: false, errorMessage: `Tollgate: ${issueKey} has not been checked against the agreed scope. Open it and choose Agents > Tollgate, then move it again.` };
  }
  if (verdict.verdict === 'IN_SCOPE') return { result: true };

  if (verdict.verdict === 'OUT_OF_SCOPE') {
    if (verdict.changeRequestKey) return { result: true };
    const clause = verdict.sowClauseId ? ` (clause ${verdict.sowClauseId})` : '';
    const price = verdict.amount != null ? `: ${money(verdict.amount, verdict.currency)} for ${verdict.billedHours} h` : '';
    return { result: false, errorMessage: `Tollgate: ${issueKey} is extra work${clause}${price}. Create the change request in the Tollgate panel first, so it is billed before anyone starts.` };
  }

  // UNCLEAR: the agreement cannot decide, so the requester has to answer first.
  const question = verdict.clientQuestion ? ` Ask first: "${String(verdict.clientQuestion).slice(0, 160)}"` : '';
  return { result: false, errorMessage: `Tollgate: the agreed scope does not decide ${issueKey}.${question} Then check it again.` };
}
