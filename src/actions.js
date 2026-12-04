// Rovo agent actions. Each export is a Forge function handler named in manifest.yml.
import api, { route } from '@forge/api';

/**
 * get-work-item: reads a Jira work item by key.
 * Runs as the chatting user, so Jira's own permissions decide what is visible.
 */
export async function getWorkItem(payload) {
  const key = String(payload.issueKey || '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]+-\d+$/.test(key)) {
    return { error: `"${payload.issueKey}" is not a Jira work item key such as KAN-1.` };
  }
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}?fields=summary,description,status`);
  if (!res.ok) {
    return { error: `Could not read ${key} (HTTP ${res.status}).` };
  }
  const issue = await res.json();
  return {
    key,
    summary: issue.fields.summary,
    status: issue.fields.status?.name,
    // Spike: raw ADF is enough to see that data arrives; the real build converts ADF to text.
    description: issue.fields.description,
  };
}
