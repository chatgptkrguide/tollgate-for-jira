// Resolver for the Tollgate project page: the scope roll-up for the current project.
import Resolver from '@forge/resolver';
import { getScopeSummary } from './lib/service.js';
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

export const handler = resolver.getDefinitions();
