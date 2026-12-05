// Resolver for Project settings > Tollgate: link the SOW page and set the rate.
import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { getConfig, saveConfig, parsePageId, DEFAULTS } from './lib/config.js';
import { readConfluencePage } from './lib/atlassian.js';
import { splitClauses } from './domain/sow.js';
import { addSampleData } from './lib/sample.js';

const resolver = new Resolver();

// Project admins and Jira admins may change settings (the same people Jira lets into project settings).
async function canAdminister(projectKey) {
  const res = await api.asUser().requestJira(route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=ADMINISTER_PROJECTS,ADMINISTER`);
  if (!res.ok) return false;
  const { permissions } = await res.json();
  return Boolean(permissions?.ADMINISTER_PROJECTS?.havePermission || permissions?.ADMINISTER?.havePermission);
}

resolver.define('load', async ({ context }) => {
  const projectKey = context.extension?.project?.key;
  return { projectKey, config: (await getConfig(projectKey)) ?? { ...DEFAULTS, sowPageUrl: '' } };
});

resolver.define('save', async ({ payload, context }) => {
  const projectKey = context.extension?.project?.key;
  if (!(await canAdminister(projectKey))) return { ok: false, error: 'Only project admins can change Tollgate settings.' };

  const pageId = parsePageId(payload.sowPageUrl);
  if (!pageId) return { ok: false, error: 'Paste the Confluence page link of the SOW (it contains /pages/<number>/).' };
  const hourlyRate = Number(payload.hourlyRate);
  if (!Number.isFinite(hourlyRate) || hourlyRate < 0 || hourlyRate > 100000) return { ok: false, error: 'Hourly rate must be a number.' };
  const incrementHours = Number(payload.incrementHours);
  if (!Number.isFinite(incrementHours) || incrementHours <= 0 || incrementHours > 8) return { ok: false, error: 'Billing step must be between 0 and 8 hours.' };
  const currency = String(payload.currency ?? 'USD').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, error: 'Currency must be a 3-letter code such as USD or KRW.' };

  let page;
  try {
    page = await readConfluencePage(pageId);
  } catch (err) {
    return { ok: false, error: `Could not read that Confluence page (${err.status ?? err.message}). Check the link and that you can open it.` };
  }
  const clauses = splitClauses(page.storage);
  if (!clauses.length) return { ok: false, error: 'That page has no text Tollgate can read.' };

  const config = {
    sowPageId: page.id,
    sowPageUrl: String(payload.sowPageUrl).trim(),
    sowTitle: page.title,
    hourlyRate,
    currency,
    incrementHours,
    postComment: payload.postComment !== false,
    autoDraft: payload.autoDraft !== false,
  };
  await saveConfig(projectKey, config);
  return { ok: true, config, preview: { title: page.title, version: page.version, clauseCount: clauses.length, first: clauses.slice(0, 3) } };
});

resolver.define('addSample', async ({ payload, context }) => {
  const projectKey = context.extension?.project?.key;
  if (!(await canAdminister(projectKey))) return { ok: false, error: 'Only project admins can add sample data.' };
  try {
    return { ok: true, ...(await addSampleData(projectKey, payload?.kind === 'team' ? 'team' : 'agency')) };
  } catch (err) {
    console.error('Tollgate sample data failed', err.status ?? '', err.message);
    return { ok: false, error: err.message };
  }
});

export const handler = resolver.getDefinitions();
