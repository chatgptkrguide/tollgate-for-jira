// Rovo agent actions. Each export is a Forge function handler named in manifest.yml.
// Inputs come from the model, so every value is checked here before use.
import { normalizeIssueKey } from './lib/atlassian.js';
import * as service from './lib/service.js';

/** Work item surface sessions pass the current issue in the context; chat passes it as an input. */
function issueKeyFrom(payload) {
  return normalizeIssueKey(payload?.issueKey) ?? normalizeIssueKey(payload?.context?.jira?.issueKey);
}

const badKey = (payload) => ({ error: `"${payload?.issueKey ?? ''}" is not a Jira work item key such as BRL-1. Ask the user which work item to check.` });

/** Turn thrown API errors into something the agent can explain. */
async function safely(fn) {
  try {
    return await fn();
  } catch (err) {
    console.error('Tollgate action failed', err.status ?? '', err.message);
    if (err.status === 404) return { error: 'Not found, or you do not have permission to see it.' };
    if (err.status === 403 || err.status === 401) return { error: 'Permission denied for this work item or SOW page.' };
    return { error: err.message };
  }
}

export async function getWorkItem(payload) {
  const key = issueKeyFrom(payload);
  if (!key) return badKey(payload);
  return safely(() => service.getWorkItem(key));
}

export async function getSow(payload) {
  const fromIssue = issueKeyFrom(payload);
  const projectKey = String(payload?.projectKey ?? fromIssue?.split('-')[0] ?? '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]+$/.test(projectKey)) return { error: 'Give a project key such as BRL, or a work item key.' };
  return safely(() => service.getSow(projectKey));
}

export async function recordVerdict(payload) {
  const key = issueKeyFrom(payload);
  if (!key) return badKey(payload);
  return safely(() => service.recordVerdict({ ...payload, issueKey: key }, { source: 'agent' }));
}

export async function createChangeRequest(payload) {
  const key = issueKeyFrom(payload);
  if (!key) return badKey(payload);
  return safely(() => service.createChangeRequest(key));
}

export async function getScopeSummary(payload) {
  const projectKey = String(payload?.projectKey ?? issueKeyFrom(payload)?.split('-')[0] ?? '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]+$/.test(projectKey)) return { error: 'Give a project key such as BRL.' };
  return safely(() => service.getScopeSummary(projectKey, payload?.days));
}

const projectKeyFrom = (payload) => String(payload?.projectKey ?? issueKeyFrom(payload)?.split('-')[0] ?? '').trim().toUpperCase();

export async function getScopeGaps(payload) {
  const projectKey = projectKeyFrom(payload);
  if (!/^[A-Z][A-Z0-9_]+$/.test(projectKey)) return { error: 'Give a project key such as BRL.' };
  return safely(() => service.getScopeGaps(projectKey));
}

export async function proposeClause(payload) {
  const projectKey = projectKeyFrom(payload);
  if (!/^[A-Z][A-Z0-9_]+$/.test(projectKey)) return { error: 'Give a project key such as BRL.' };
  return safely(() => service.proposeClause({ ...payload, projectKey }));
}
