// Thin wrappers over the Jira and Confluence REST APIs.
// Calls run as the current user (asUser) so Jira and Confluence permissions apply:
// the agent can never read or change more than the person using it.
// Only the work-item-created trigger, which has no user, passes { asApp: true }.
import api, { route } from '@forge/api';
import { adfToText } from '../domain/adf.js';

const KEY_RE = /^[A-Z][A-Z0-9_]+-\d+$/;

export function normalizeIssueKey(value) {
  const key = String(value ?? '').trim().toUpperCase();
  return KEY_RE.test(key) ? key : null;
}

async function json(res, what) {
  if (res.ok) {
    // Some endpoints (issue properties, links) answer 200/201 with an empty body.
    const body = await res.text();
    return body ? JSON.parse(body) : null;
  }
  // The response body is not kept: Jira error bodies can echo field values back.
  const err = new Error(`${what} failed (HTTP ${res.status})`);
  err.status = res.status;
  throw err;
}

const who = (asApp) => (asApp ? api.asApp() : api.asUser());
const jira = (path, init, asApp = false) => who(asApp).requestJira(path, init);

/** True when the current user can browse the project (the agent may pass any project key). */
export async function canBrowseProject(projectKey) {
  const res = await jira(route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=BROWSE_PROJECTS`);
  if (!res.ok) return false;
  const { permissions } = await res.json();
  return Boolean(permissions?.BROWSE_PROJECTS?.havePermission);
}

/** Read a work item and return its text in the exact form the quote guard checks against. */
export async function readWorkItem(issueKey, { asApp = false } = {}) {
  const res = await jira(route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,project,reporter,created,comment,issuetype,labels,issuelinks`, undefined, asApp);
  const issue = await json(res, `Reading ${issueKey}`);
  const f = issue.fields;
  const comments = (f.comment?.comments ?? [])
    .filter((c) => !adfToText(c.body).startsWith('Tollgate'))
    .slice(-5)
    .map((c) => ({ author: c.author?.displayName ?? 'someone', text: adfToText(c.body) }));
  const description = adfToText(f.description);
  return {
    key: issue.key,
    id: issue.id,
    projectKey: f.project?.key,
    issueTypeId: f.issuetype?.id,
    labels: f.labels ?? [],
    linkedKeys: (f.issuelinks ?? []).map((l) => (l.inwardIssue ?? l.outwardIssue)?.key).filter(Boolean),
    summary: f.summary ?? '',
    status: f.status?.name ?? '',
    reporter: f.reporter?.displayName ?? '',
    created: f.created,
    description,
    comments,
    // The request text the guard accepts quotes from: summary, description and recent comments.
    requestText: [f.summary ?? '', description, ...comments.map((c) => c.text)].join('\n'),
  };
}

export async function getIssueProperty(issueKey, propertyKey, { asApp = false } = {}) {
  const res = await jira(route`/rest/api/3/issue/${issueKey}/properties/${propertyKey}`, undefined, asApp);
  if (res.status === 404) return null;
  const body = await json(res, `Reading ${propertyKey}`);
  return body?.value ?? null;
}

export async function setIssueProperty(issueKey, propertyKey, value, { asApp = false } = {}) {
  const res = await jira(route`/rest/api/3/issue/${issueKey}/properties/${propertyKey}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  }, asApp);
  await json(res, `Saving ${propertyKey}`);
}

export async function addComment(issueKey, adfBody) {
  const res = await jira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: adfBody }),
  });
  return json(res, `Commenting on ${issueKey}`);
}

export async function createIssue(fields) {
  const res = await jira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  return json(res, 'Creating a work item');
}

export async function linkIssues(inwardKey, outwardKey, typeName = 'Relates') {
  const res = await jira(route`/rest/api/3/issueLink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: { name: typeName }, inwardIssue: { key: inwardKey }, outwardIssue: { key: outwardKey } }),
  });
  await json(res, 'Linking the change request');
}

/** Pick an issue type for change requests: "Change request" if the project has it, else Task, else the source type. */
export async function pickChangeRequestType(projectKey, fallbackTypeId) {
  const res = await jira(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`);
  const body = await json(res, `Reading issue types of ${projectKey}`);
  const types = (body.issueTypes ?? body.values ?? []).filter((t) => !t.subtask);
  const byName = (n) => types.find((t) => t.name.toLowerCase() === n);
  return (byName('change request') ?? byName('task') ?? types.find((t) => t.id === fallbackTypeId) ?? types[0])?.id;
}

/** Read a Confluence page body in storage format, with its version for staleness checks. */
export async function readConfluencePage(pageId, { asApp = false } = {}) {
  const res = await who(asApp).requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=storage`);
  const page = await json(res, `Reading Confluence page ${pageId}`);
  return {
    id: page.id,
    title: page.title,
    spaceId: page.spaceId ?? null,
    version: page.version?.number ?? null,
    storage: page.body?.storage?.value ?? '',
    webui: page._links?.webui ?? null,
  };
}

// ---------- Sample data (project settings) ----------

/** Spaces the user can see, team spaces first, then personal ones. */
export async function listSpaces() {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/spaces?status=current&limit=50`);
  const body = await json(res, 'Listing Confluence spaces');
  const spaces = body?.results ?? [];
  return [...spaces.filter((s) => s.type === 'global'), ...spaces.filter((s) => s.type !== 'global')];
}

export async function findPageByTitle(spaceId, title) {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/spaces/${spaceId}/pages?title=${title}&status=current&limit=1`);
  const body = await json(res, 'Looking for the sample page');
  const page = body?.results?.[0];
  return page ? { id: page.id, webui: page._links?.webui ?? null, base: body._links?.base ?? null } : null;
}

export async function createConfluencePage(spaceId, title, storage, parentId = null) {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ spaceId, status: 'current', title, ...(parentId ? { parentId } : {}), body: { representation: 'storage', value: storage } }),
  });
  const page = await json(res, `Creating the Confluence page "${title}"`);
  return { id: page.id, webui: page._links?.webui ?? null, base: page._links?.base ?? null };
}

/** Summaries of work items already in the project, so sample requests are not added twice. */
/** Recent requests in a project, newest first. Change requests made by Tollgate are left out. */
export async function listWorkItems(projectKey, days) {
  const jql = `project = "${projectKey}" AND created >= -${days}d AND (labels IS EMPTY OR labels != "change-request") ORDER BY created DESC`;
  const res = await jira(route`/rest/api/3/search/jql?jql=${jql}&fields=summary,created&maxResults=100`);
  const body = await json(res, `Reading work items of ${projectKey}`);
  return (body?.issues ?? []).map((i) => ({ key: i.key, summary: i.fields?.summary ?? '', created: i.fields?.created }));
}

export async function projectSummaries(projectKey) {
  const jql = `project = "${projectKey}" ORDER BY created DESC`;
  const res = await jira(route`/rest/api/3/search/jql?jql=${jql}&fields=summary&maxResults=100`);
  const body = await json(res, `Reading work items of ${projectKey}`);
  return new Set((body?.issues ?? []).map((i) => i.fields?.summary));
}

/** Issue type for sample requests: Task if the project has it, else the first standard type. */
export async function pickRequestType(projectKey) {
  const res = await jira(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`);
  const body = await json(res, `Reading issue types of ${projectKey}`);
  const types = (body.issueTypes ?? body.values ?? []).filter((t) => !t.subtask);
  return (types.find((t) => t.name.toLowerCase() === 'task') ?? types[0])?.id;
}
