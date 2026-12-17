// "Add sample SOW and requests": lets a new user (or a judge) try Tollgate in one click.
// Creates the sample SOW page in a Confluence space the user can write to, links it to the
// project, then adds the sample client requests. Runs as the user, so their permissions apply.
import { saveConfig, getConfig } from './config.js';
import {
  listSpaces, findPageByTitle, createConfluencePage, projectSummaries, pickRequestType, createIssue, readConfluencePage,
} from './atlassian.js';
import { SAMPLES } from '../domain/sample.js';

const paragraphDoc = (text) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

async function ensureSamplePage(sample) {
  const spaces = await listSpaces();
  if (!spaces.length) throw new Error('No Confluence space found. Create a space in Confluence first, then try again.');
  let lastError;
  for (const space of spaces) {
    try {
      const existing = await findPageByTitle(space.id, sample.title);
      if (existing) return { ...existing, spaceName: space.name, reused: true };
      const created = await createConfluencePage(space.id, sample.title, sample.storage);
      return { ...created, spaceName: space.name, reused: false };
    } catch (err) {
      lastError = err; // no write access in this space: try the next one
    }
  }
  console.error('Sample page not created', lastError?.status ?? '', lastError?.message);
  throw new Error('You need permission to add pages in at least one Confluence space. Ask a Confluence admin for it, or create a space of your own, then press the button again.');
}

export async function addSampleData(projectKey, kind = 'agency') {
  const sample = SAMPLES[kind];
  if (!sample) throw new Error(`Unknown sample "${kind}".`);
  // Check the work item type before anything is written, so a failure leaves the space as it was.
  const typeId = await pickRequestType(projectKey);
  if (!typeId) throw new Error('This space has no work item type for requests. Use a Jira space that has Task (or another standard type).');
  const page = await ensureSamplePage(sample);
  const read = await readConfluencePage(page.id);
  const pageUrl = page.base && page.webui ? `${page.base}${page.webui}` : page.id;

  // Link first, so the work-item-created trigger already finds the SOW for its clause hints.
  const previous = await getConfig(projectKey);
  const config = {
    postComment: false,
    autoDraft: true,
    ...(previous ?? {}),
    ...sample.rate,
    sowPageId: read.id,
    sowPageUrl: pageUrl,
    sowTitle: read.title,
  };
  await saveConfig(projectKey, config);

  const have = await projectSummaries(projectKey);
  // Four at a time: a 12-request sample stays well inside the resolver time limit, and the order stays readable.
  const created = [];
  const todo = sample.requests.filter((r) => !have.has(r.summary));
  for (let i = 0; i < todo.length; i += 4) {
    const batch = await Promise.all(todo.slice(i, i + 4).map(async (r) => {
      const issue = await createIssue({
        project: { key: projectKey },
        issuetype: { id: typeId },
        summary: r.summary,
        description: paragraphDoc(r.description),
      });
      return { key: issue.key, summary: r.summary };
    }));
    created.push(...batch);
  }
  return { page: { title: read.title, url: pageUrl, space: page.spaceName, reused: page.reused }, config, created };
}
