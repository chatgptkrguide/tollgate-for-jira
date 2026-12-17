// jira:workflowValidator handler. Add "Tollgate: extra work is billed first" to the transition that starts work.
import { checkGate } from './lib/service.js';

export async function validate(event) {
  const issueKey = event?.issue?.key;
  if (!issueKey) return { result: true };
  try {
    return await checkGate(issueKey);
  } catch (err) {
    // Never lock a team out of its own board because Tollgate could not read something.
    console.error('Tollgate gate failed open', issueKey, err.status ?? '', err.message);
    return { result: true };
  }
}
