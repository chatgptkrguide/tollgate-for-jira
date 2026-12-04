// Resolver for the issue panel: reads the stored verdict and creates change requests.
import Resolver from '@forge/resolver';
import { getIssueProperty, readConfluencePage } from './lib/atlassian.js';
import { getConfig } from './lib/config.js';
import { VERDICT_PROPERTY, DRAFT_PROPERTY, createChangeRequest } from './lib/service.js';
import { formatMoney } from './domain/verdict.js';

const resolver = new Resolver();

const issueOf = (context) => ({ key: context.extension?.issue?.key, projectKey: context.extension?.project?.key });

resolver.define('getState', async ({ context }) => {
  const { key, projectKey } = issueOf(context);
  const [config, verdict, draft] = await Promise.all([
    getConfig(projectKey), getIssueProperty(key, VERDICT_PROPERTY), getIssueProperty(key, DRAFT_PROPERTY),
  ]);
  let sowChanged = false;
  if (verdict && config?.sowPageId) {
    try {
      const page = await readConfluencePage(config.sowPageId);
      sowChanged = page.id !== verdict.sowPageId || page.version !== verdict.sowVersion;
    } catch {
      // the viewer may not be able to read the SOW; the verdict is still shown
    }
  }
  return {
    issueKey: key,
    configured: Boolean(config?.sowPageId),
    verdict: verdict ? { ...verdict, amountText: verdict.amount == null ? null : formatMoney(verdict.amount, verdict.currency) } : null,
    sowChanged,
    draft: verdict ? null : draft,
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
