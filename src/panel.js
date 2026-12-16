// Resolver for the issue panel and sidebar: reads the stored verdict and creates change requests.
import Resolver from '@forge/resolver';
import { getIssueProperty, readConfluencePage } from './lib/atlassian.js';
import { getConfig } from './lib/config.js';
import { getVerdict } from './lib/store.js';
import { DRAFT_PROPERTY, createChangeRequest } from './lib/service.js';
import { splitClauses } from './domain/sow.js';
import { formatMoney } from './domain/verdict.js';

const resolver = new Resolver();

const issueOf = (context) => ({ key: context.extension?.issue?.key, projectKey: context.extension?.project?.key });

/** The SOW as the viewer sees it; null when they cannot open the page. */
async function viewerSow(config) {
  if (!config?.sowPageId) return null;
  try {
    return await readConfluencePage(config.sowPageId);
  } catch {
    return null;
  }
}

resolver.define('getState', async ({ context }) => {
  const { key, projectKey } = issueOf(context);
  const [config, verdict, draft] = await Promise.all([
    getConfig(projectKey), getVerdict(key), getIssueProperty(key, DRAFT_PROPERTY),
  ]);
  const page = await viewerSow(config);

  let hints = null;
  if (!verdict && draft?.candidates?.length && page) {
    // Only ids are stored on the work item; the text comes from the page this viewer can read.
    const byId = new Map(splitClauses(page.storage).map((c) => [c.id, c]));
    hints = draft.candidates
      .map((c) => byId.get(c.id) && { id: c.id, text: byId.get(c.id).text, exclusion: Boolean(c.exclusion) })
      .filter(Boolean);
  }

  return {
    issueKey: key,
    configured: Boolean(config?.sowPageId),
    sowPageUrl: page && config?.sowPageUrl?.startsWith('http') ? config.sowPageUrl : null,
    verdict: verdict ? { ...verdict, amountText: verdict.amount == null ? null : formatMoney(verdict.amount, verdict.currency) } : null,
    sowChanged: Boolean(verdict && page && (page.id !== verdict.sowPageId || page.version !== verdict.sowVersion)),
    draft: hints ? { candidates: hints } : null,
  };
});

resolver.define('createChangeRequest', async ({ context }) => {
  const { key } = issueOf(context);
  try {
    return await createChangeRequest(key);
  } catch (err) {
    return { created: false, error: err.message };
  }
});

export const handler = resolver.getDefinitions();
