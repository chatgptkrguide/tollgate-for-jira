// Authoritative verdicts live in Forge app storage, which users cannot write.
// The Jira issue property tollgate.verdict is only a public copy (no prices) for JQL and other apps:
// anyone who can edit a work item can overwrite issue properties, so nothing is ever read back from it.
import { kvs } from '@forge/kvs';

const key = (issueKey) => `verdict:${String(issueKey).toUpperCase()}`;

/**
 * Atomic lock for creating a change request: FAIL_IF_EXISTS makes the second of two parallel calls fail
 * instead of both reading "no change request yet". The TTL frees it if a function dies mid-way.
 */
export async function acquireCrLock(issueKey) {
  try {
    await kvs.set(`crlock:${String(issueKey).toUpperCase()}`, Date.now(), { keyPolicy: 'FAIL_IF_EXISTS', ttl: { value: 2, unit: 'MINUTES' } });
    return true;
  } catch {
    return false;
  }
}
export const releaseCrLock = (issueKey) => kvs.delete(`crlock:${String(issueKey).toUpperCase()}`);

export const getVerdict = (issueKey) => kvs.get(key(issueKey));

// Drafts the guard sent back since the last saved verdict, so the panel can show that code, not the model, had the last word.
const rejectKey = (issueKey) => `reject:${String(issueKey).toUpperCase()}`;
export async function noteRejection(issueKey, errors) {
  const prev = (await kvs.get(rejectKey(issueKey))) ?? { count: 0 };
  await kvs.set(rejectKey(issueKey), { count: prev.count + 1, errors: errors.slice(0, 3) }, { ttl: { value: 1, unit: 'HOURS' } });
}
export async function takeRejections(issueKey) {
  const r = await kvs.get(rejectKey(issueKey));
  if (r) await kvs.delete(rejectKey(issueKey));
  return r ?? null;
}
// Clauses the agent proposed to close gaps in a project's agreement (newest first).
const proposalKey = (projectKey) => `proposals:${String(projectKey).toUpperCase()}`;
export const getProposals = async (projectKey) => (await kvs.get(proposalKey(projectKey))) ?? [];
export const saveProposals = (projectKey, list) => kvs.set(proposalKey(projectKey), list);

export const saveVerdict = (issueKey, record) => kvs.set(key(issueKey), record);

/** The part of a verdict that is safe to show anyone who can see the work item through the REST API. */
export const publicCopy = (r) => ({
  verdict: r.verdict,
  sowClauseId: r.sowClauseId ?? null,
  checkedAt: r.checkedAt,
  changeRequestKey: r.changeRequestKey ?? null,
});
