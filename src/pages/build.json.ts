import type { APIRoute } from 'astro';

/**
 * When this build ran and the newest edit it includes, written at build time.
 * The admin compares it to the newest edit in the database to tell whether
 * the live site is up to date or still rebuilding.
 */
const meta = import.meta.glob<{ default: { contentUpdatedAt?: string } }>('../data/content/_meta.json', { eager: true });

export const GET: APIRoute = () =>
  Response.json({
    builtAt: new Date().toISOString(),
    contentUpdatedAt: Object.values(meta)[0]?.default.contentUpdatedAt ?? null,
  });
