// The tollgate itself: a workflow validator that stops work from starting on extra work nobody has priced.
// Pure function so every branch can be tested without Jira. No model is involved: it only reads stored verdicts.

/**
 * @param {object} p
 * @param {string} p.issueKey
 * @param {boolean} p.isChangeRequest  this item is the change request Tollgate created for another item (checked against storage, not labels)
 * @param {boolean} [p.holdUnchecked]  hold items nobody has checked yet (space setting, default on)
 * @param {boolean} p.configured     the project has a linked scope page
 * @param {null | object} p.verdict  the stored verdict (Forge storage, never the issue property)
 * @param {null | {from: number, to: number}} [p.sowChanged]  the scope page changed since the verdict was saved
 * @param {(amount: number, currency: string) => string} p.money
 * @returns {{result: boolean, errorMessage?: string}}
 */
export function gateDecision({ issueKey, isChangeRequest = false, holdUnchecked = true, configured, verdict, sowChanged = null, money }) {
  // Spaces without a scope page, and Tollgate's own change requests, are never held up.
  // A label is not enough: anyone can add one, so the caller proves the item is a stored change request.
  if (!configured || isChangeRequest) return { result: true };

  if (!verdict) {
    if (!holdUnchecked) return { result: true };
    return { result: false, errorMessage: `Tollgate: ${issueKey} has not been checked against the agreed scope. Open it and choose Agents > Tollgate, then move it again.` };
  }
  if (verdict.verdict === 'IN_SCOPE') {
    // An in-scope verdict only holds for the agreement it was checked against.
    if (!sowChanged) return { result: true };
    const versions = sowChanged.from != null && sowChanged.to != null ? ` (version ${sowChanged.from} to ${sowChanged.to})` : '';
    return { result: false, errorMessage: `Tollgate: the agreed scope changed${versions} after ${issueKey} was checked. Check it again with Agents > Tollgate, then move it again.` };
  }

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
