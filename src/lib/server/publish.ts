import { db } from './db';

/**
 * Ask Vercel to rebuild the production site, which pulls the latest content.
 *
 * VERCEL_DEPLOY_HOOK_URL is a deploy hook on the project (Settings → Git →
 * Deploy Hooks). Saving several things in a row asks several times; Vercel
 * queues them, and since every build pulls whatever is newest, the last one to
 * finish is always current.
 */
export async function publish(reason: string): Promise<{ ok: boolean; detail: string }> {
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL;
  let ok = false;
  let detail: string;
  if (!hook) {
    detail = 'VERCEL_DEPLOY_HOOK_URL is not set, so nothing was rebuilt.';
  } else {
    try {
      const res = await fetch(hook, { method: 'POST' });
      ok = res.ok;
      detail = ok ? 'Rebuild started.' : `Vercel answered ${res.status}.`;
    } catch (e) {
      detail = `Could not reach Vercel: ${(e as Error).message}`;
    }
  }
  await db()`insert into publishes (reason, ok, detail) values (${reason}, ${ok}, ${detail})`;
  return { ok, detail };
}

export async function recentPublishes(limit = 8) {
  return (await db()`select at, reason, ok, detail from publishes order by at desc limit ${limit}`) as {
    at: string;
    reason: string;
    ok: boolean;
    detail: string;
  }[];
}
