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
export const saveVerdict = (issueKey, record) => kvs.set(key(issueKey), record);

/** The part of a verdict that is safe to show anyone who can see the work item through the REST API. */
export const publicCopy = (r) => ({
  verdict: r.verdict,
  sowClauseId: r.sowClauseId ?? null,
  checkedAt: r.checkedAt,
  changeRequestKey: r.changeRequestKey ?? null,
});
