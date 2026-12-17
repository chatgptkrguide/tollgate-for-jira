// Resolver for the Tollgate project page: the scope roll-up for the current project.
import Resolver from '@forge/resolver';
import { getScopeSummary, getScopeGaps, draftAmendmentPage } from './lib/service.js';
import { getConfig } from './lib/config.js';

const resolver = new Resolver();

resolver.define('getSummary', async ({ payload, context }) => {
  const projectKey = context.extension?.project?.key;
  try {
    const [summary, config] = await Promise.all([getScopeSummary(projectKey, payload?.days ?? 30), getConfig(projectKey)]);
    return { ...summary, configured: Boolean(config?.sowPageId), sowTitle: config?.sowTitle ?? null, sowPageUrl: config?.sowPageUrl ?? null };
  } catch (err) {
    console.error('Tollgate summary failed', err.status ?? '', err.message);
    return { error: err.message };
  }
});

resolver.define('getGaps', async ({ context }) => {
  try {
    return await getScopeGaps(context.extension?.project?.key);
  } catch (err) {
    console.error('Tollgate gaps failed', err.status ?? '', err.message);
    return { error: err.message };
  }
});

resolver.define('draftAmendment', async ({ context }) => {
  try {
    return await draftAmendmentPage(context.extension?.project?.key);
  } catch (err) {
    console.error('Tollgate amendment page failed', err.status ?? '', err.message);
    return { error: err.status === 403 ? 'You cannot add pages in the scope page\'s Confluence space.' : err.message };
  }
});

export const handler = resolver.getDefinitions();
