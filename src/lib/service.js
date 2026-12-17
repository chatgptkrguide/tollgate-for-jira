// The four operations behind the agent's actions, the issue panel and the trigger.
// Each returns plain JSON the agent can read; errors are returned, not thrown,
// so the agent can explain them instead of failing silently.
import { getConfig } from './config.js';
import { getVerdict, saveVerdict, publicCopy, acquireCrLock, releaseCrLock, noteRejection, takeRejections } from './store.js';
import {
  readWorkItem, readConfluencePage, getIssueProperty, setIssueProperty, addComment,
  createIssue, linkIssues, pickChangeRequestType, canBrowseProject, listWorkItems,
} from './atlassian.js';
import { splitClauses } from '../domain/sow.js';
import { validateVerdict, priceChange, formatMoney, guardReason } from '../domain/verdict.js';
import { summarize } from '../domain/summary.js';

export const VERDICT_PROPERTY = 'tollgate.verdict';
export const DRAFT_PROPERTY = 'tollgate.draft';
const MAX_CLAUSES = 250;

const notConfigured = (projectKey) => ({
  error: `Tollgate is not set up for ${projectKey}, or you cannot see it. A space admin links the SOW page in Space settings > Apps > Tollgate.`,
});

/** Load the SOW for a project: config plus the page split into clauses. */
export async function loadSow(projectKey, opts = {}) {
  const config = await getConfig(projectKey);
  if (!config?.sowPageId) return { config: null, error: notConfigured(projectKey).error };
  const page = await readConfluencePage(config.sowPageId, opts);
  const all = splitClauses(page.storage);
  return { config, page, clauses: all.slice(0, MAX_CLAUSES), totalClauses: all.length };
}

export async function getWorkItem(issueKey) {
  const item = await readWorkItem(issueKey);
  const [existing, draft] = await Promise.all([getVerdict(issueKey), getIssueProperty(issueKey, DRAFT_PROPERTY)]);
  return {
    key: item.key,
    projectKey: item.projectKey,
    summary: item.summary,
    status: item.status,
    reporter: item.reporter,
    description: item.description,
    recentComments: item.comments,
    // Keyword hints from the created trigger; read the clauses themselves before deciding.
    relatedClauseIds: draft?.candidates?.map((c) => c.id) ?? [],
    previousVerdict: existing ? { verdict: existing.verdict, checkedAt: existing.checkedAt, changeRequestKey: existing.changeRequestKey ?? null } : null,
  };
}

/**
 * Scope roll-up for a project: requests in the last `days`, verdicts, and extra work not yet in a change request.
 * Money comes from the stored verdicts, never from the issue property.
 */
export async function getScopeSummary(projectKey, days = 30) {
  if (!(await canBrowseProject(projectKey))) return { error: `You cannot see project ${projectKey}, or it does not exist.` };
  const span = Math.min(Math.max(Math.round(Number(days) || 30), 1), 365);
  const items = await listWorkItems(projectKey, span);
  const verdicts = new Map(await Promise.all(items.map(async (i) => [i.key, await getVerdict(i.key)])));
  const s = summarize(items, verdicts);
  return {
    projectKey,
    days: span,
    ...s,
    outOfScope: { ...s.outOfScope, amountText: formatMoney(s.outOfScope.amount, s.currency) },
    notBilled: { ...s.notBilled, amountText: formatMoney(s.notBilled.amount, s.currency) },
    truncated: items.length >= 100,
  };
}

export async function getSow(projectKey) {
  // The rate and the SOW are only for people who can browse the project, whatever key the model passes.
  if (!(await canBrowseProject(projectKey))) return notConfigured(projectKey);
  const sow = await loadSow(projectKey);
  if (sow.error) return { error: sow.error };
  return {
    projectKey,
    sowTitle: sow.page.title,
    sowVersion: sow.page.version,
    hourlyRate: sow.config.hourlyRate,
    currency: sow.config.currency,
    billingIncrementHours: sow.config.incrementHours,
    clauseCount: sow.clauses.length,
    truncated: sow.totalClauses > sow.clauses.length,
    clauses: sow.clauses,
  };
}

/**
 * Validate and store a verdict. Quotes are checked against freshly loaded text,
 * never against what the model says the text is.
 */
export async function recordVerdict(input, { source = 'agent' } = {}) {
  const item = await readWorkItem(input.issueKey);
  const sow = await loadSow(item.projectKey);
  if (sow.error) return { saved: false, error: sow.error };

  const check = validateVerdict(input, { clauses: sow.clauses, requestText: item.requestText });
  if (!check.ok) {
    // One line per rejection so `forge logs | grep "guard rejected"` counts them in evaluations.
    console.warn('Tollgate guard rejected', item.key, check.errors.join(' | '));
    await noteRejection(item.key, check.errors);
    return {
      saved: false,
      errors: check.errors,
      hint: 'Fix the listed fields and call record-verdict again. Quotes must be copied character for character. If no exact quote supports a verdict, use UNCLEAR with a clientQuestion.',
    };
  }

  const v = check.value;
  const price = v.verdict === 'OUT_OF_SCOPE'
    ? priceChange(v.estimatedHours, { hourlyRate: sow.config.hourlyRate, incrementHours: sow.config.incrementHours })
    : null;
  const [previous, rejected] = await Promise.all([getVerdict(item.key), takeRejections(item.key)]);
  const record = {
    ...v,
    issueKey: item.key,
    sowPageId: sow.page.id,
    sowTitle: sow.page.title,
    sowVersion: sow.page.version,
    sowClauseHeading: sow.clauses.find((c) => c.id === v.sowClauseId)?.heading ?? null,
    billedHours: price?.billedHours ?? null,
    amount: price?.amount ?? null,
    currency: sow.config.currency,
    hourlyRate: sow.config.hourlyRate,
    checkedAt: new Date().toISOString(),
    source,
    // a CR already created for this item survives a re-check
    changeRequestKey: previous?.changeRequestKey ?? null,
    // what the guard sent back before this verdict passed: shown in the panel as proof that code checked it
    guard: { sentBack: rejected?.count ?? 0, reasons: (rejected?.errors ?? []).map(guardReason) },
  };
  await saveVerdict(item.key, record);
  await setIssueProperty(item.key, VERDICT_PROPERTY, publicCopy(record));
  if (sow.config.postComment) await addComment(item.key, verdictComment(record));

  return {
    saved: true,
    issueKey: item.key,
    verdict: record.verdict,
    sowClauseId: record.sowClauseId,
    billedHours: record.billedHours,
    amount: record.amount === null ? null : formatMoney(record.amount, record.currency),
    nextStep: record.verdict === 'OUT_OF_SCOPE'
      ? 'Tell the user the verdict, both quotes and the price. Offer to create a change request; do not create it unless they say yes.'
      : 'Tell the user the verdict and both quotes.',
  };
}

export async function createChangeRequest(issueKey) {
  // A second click or a parallel agent call must not make a duplicate: take the atomic lock first.
  if (!(await acquireCrLock(issueKey))) {
    return { created: false, error: 'A change request for this work item is being created. Refresh in a moment.' };
  }
  try {
    const verdict = await getVerdict(issueKey);
    if (!verdict) return { created: false, error: `${issueKey} has no Tollgate verdict yet. Check its scope first.` };
    if (verdict.verdict !== 'OUT_OF_SCOPE') return { created: false, error: `${issueKey} is ${verdict.verdict}, so no change request is needed.` };
    if (verdict.changeRequestKey) return { created: false, alreadyExists: true, changeRequestKey: verdict.changeRequestKey };

    const item = await readWorkItem(issueKey);
    const typeId = await pickChangeRequestType(item.projectKey, item.issueTypeId);
    const money = formatMoney(verdict.amount, verdict.currency);
    const created = await createIssue({
      project: { key: item.projectKey },
      issuetype: { id: typeId },
      summary: `Change request: ${item.summary}`.slice(0, 254),
      labels: ['change-request', 'tollgate'],
      description: changeRequestDescription(item, verdict, money),
    });
    await linkIssues(issueKey, created.key);
    const done = { ...verdict, changeRequestKey: created.key };
    await saveVerdict(issueKey, done);
    await setIssueProperty(issueKey, VERDICT_PROPERTY, publicCopy(done));
    return { created: true, changeRequestKey: created.key, billedHours: verdict.billedHours, amount: money };
  } finally {
    await releaseCrLock(issueKey);
  }
}

// ---------- ADF builders (Jira rich text) ----------

const text = (t, marks) => (marks ? { type: 'text', text: t, marks } : { type: 'text', text: t });
const strong = (t) => text(t, [{ type: 'strong' }]);
const para = (...content) => ({ type: 'paragraph', content });
const quote = (t) => ({ type: 'blockquote', content: [para(text(t))] });
const LABEL = { IN_SCOPE: 'IN SCOPE', OUT_OF_SCOPE: 'OUT OF SCOPE', UNCLEAR: 'UNCLEAR' };

export function verdictComment(r) {
  const content = [
    para(strong('Tollgate: '), strong(LABEL[r.verdict]), text(r.sowClauseId ? ` (SOW clause ${r.sowClauseId})` : '')),
  ];
  if (r.sowQuote) content.push(para(text('SOW says:')), quote(r.sowQuote));
  content.push(para(text('Request says:')), quote(r.requestQuote));
  if (r.verdict === 'OUT_OF_SCOPE') content.push(para(text(`Estimate: ${r.billedHours} h at ${formatMoney(r.hourlyRate, r.currency)}/h = `), strong(formatMoney(r.amount, r.currency))));
  if (r.clientQuestion) content.push(para(strong('Ask the client: '), text(r.clientQuestion)));
  content.push(para(text(r.reasoning)));
  return { type: 'doc', version: 1, content };
}

function changeRequestDescription(item, v, money) {
  return {
    type: 'doc',
    version: 1,
    content: [
      para(text(`Requested in ${item.key}: `), strong(item.summary)),
      para(text(`Not covered by the agreed scope (${v.sowTitle}${v.sowClauseId ? `, clause ${v.sowClauseId}` : ''}).`)),
      ...(v.sowQuote ? [quote(v.sowQuote)] : []),
      para(strong('Estimate: '), text(`${v.billedHours} h x ${formatMoney(v.hourlyRate, v.currency)} = `), strong(money)),
      para(text(v.reasoning)),
      para(text('Created by Tollgate. Send this to the client for approval before starting work.')),
    ],
  };
}
