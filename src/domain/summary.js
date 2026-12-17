// Roll up stored verdicts for a project: what came in, what was extra, and how much of it is not billed yet.
// Pure function so the totals can be tested without Jira.

/**
 * @param {{key: string, summary: string, created: string}[]} items  work items, newest first
 * @param {Map<string, object>} verdicts  stored verdict per work item key
 */
export function summarize(items, verdicts) {
  const rows = items.map((item) => {
    const v = verdicts.get(item.key) ?? null;
    return {
      key: item.key,
      summary: item.summary,
      created: item.created,
      verdict: v?.verdict ?? null,
      sowClauseId: v?.sowClauseId ?? null,
      billedHours: v?.verdict === 'OUT_OF_SCOPE' ? v.billedHours ?? null : null,
      amount: v?.verdict === 'OUT_OF_SCOPE' ? v.amount ?? null : null,
      changeRequestKey: v?.changeRequestKey ?? null,
    };
  });
  const out = rows.filter((r) => r.verdict === 'OUT_OF_SCOPE');
  const open = out.filter((r) => !r.changeRequestKey);
  const sum = (list, field) => Math.round(list.reduce((s, r) => s + (Number(r[field]) || 0), 0) * 100) / 100;
  const currency = [...verdicts.values()].find((v) => v?.currency)?.currency ?? 'USD';
  return {
    total: rows.length,
    unchecked: rows.filter((r) => !r.verdict).map((r) => r.key),
    inScope: rows.filter((r) => r.verdict === 'IN_SCOPE').length,
    unclear: rows.filter((r) => r.verdict === 'UNCLEAR').map((r) => r.key),
    outOfScope: { count: out.length, hours: sum(out, 'billedHours'), amount: sum(out, 'amount') },
    // Extra work that has a verdict but no change request yet: the money still at risk of being given away.
    notBilled: { count: open.length, hours: sum(open, 'billedHours'), amount: sum(open, 'amount'), keys: open.map((r) => r.key) },
    currency,
    // Drafts the quote guard sent back before the checked verdicts above were saved.
    guard: { checked: rows.length - rows.filter((r) => !r.verdict).length, sentBack: items.reduce((s, i) => s + (verdicts.get(i.key)?.guard?.sentBack ?? 0), 0) },
    rows,
  };
}
