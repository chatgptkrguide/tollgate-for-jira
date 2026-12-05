// Work item created -> point at the SOW clauses that look related, before anyone asks.
// No model call: a keyword match against the clauses, stored as an issue property the panel shows.
// The verdict itself stays with the agent, which a person starts and confirms.
import { readWorkItem, setIssueProperty } from './lib/atlassian.js';
import { loadSow, DRAFT_PROPERTY } from './lib/service.js';
import { rankClauses } from './domain/match.js';

const OWN_LABELS = new Set(['tollgate', 'change-request']);

export async function onWorkItemCreated(event) {
  const issueKey = event?.issue?.key;
  const projectKey = event?.issue?.fields?.project?.key;
  if (!issueKey || !projectKey) return;
  try {
    const sow = await loadSow(projectKey, { asApp: true });
    if (sow.error || sow.config.autoDraft === false) return;
    const item = await readWorkItem(issueKey, { asApp: true });
    if (item.labels.some((l) => OWN_LABELS.has(l))) return; // our own change requests
    const candidates = rankClauses(`${item.summary}\n${item.description}`, sow.clauses, 3);
    await setIssueProperty(issueKey, DRAFT_PROPERTY, {
      // Ids only: the clause text is looked up as the viewer, so people who cannot read the SOW never see it.
      candidates: candidates.map(({ id, exclusion }) => ({ id, exclusion: Boolean(exclusion) })),
      sowPageId: sow.page.id,
      sowVersion: sow.page.version,
      createdAt: new Date().toISOString(),
    }, { asApp: true });
  } catch (err) {
    console.error('Tollgate draft failed', err.status ?? '', err.message);
  }
}
