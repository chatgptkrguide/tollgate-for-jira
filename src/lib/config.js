// Per-project settings kept in Forge Key-Value Storage (app storage, not visible to users).
import { kvs } from '@forge/kvs';

const key = (projectKey) => `config:${String(projectKey).toUpperCase()}`;

export const DEFAULTS = { hourlyRate: 60, currency: 'USD', incrementHours: 0.5, postComment: false, autoDraft: true, gateUnchecked: true };

/** @returns {Promise<null | {sowPageId: string, sowPageUrl: string, hourlyRate: number, currency: string, incrementHours: number, postComment: boolean, autoDraft: boolean}>} */
export async function getConfig(projectKey) {
  const stored = await kvs.get(key(projectKey));
  return stored ? { ...DEFAULTS, ...stored } : null;
}

export async function saveConfig(projectKey, config) {
  await kvs.set(key(projectKey), config);
}

/** Accept a Confluence page URL or a bare page id. */
export function parsePageId(input) {
  const text = String(input ?? '').trim();
  if (/^\d+$/.test(text)) return text;
  const m = text.match(/\/pages\/(?:edit-v2\/|viewpage\.action\?pageId=)?(\d+)/) ?? text.match(/[?&]pageId=(\d+)/);
  return m ? m[1] : null;
}
