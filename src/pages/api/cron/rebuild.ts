import type { APIRoute } from 'astro';
import { publish } from '../../../lib/server/publish';

export const prerender = false;

/**
 * Weekly rebuild, called by Vercel Cron (vercel.json) every Monday 03:00 UTC.
 *
 * The home page's structured data carries the next six weeks of run dates,
 * expanded at build time, because Google's Event parser will not accept a
 * recurring schedule without a real startDate. Dates baked into a build go
 * stale, so rebuild weekly: six weeks rebuilt weekly always leaves at least
 * five in the future.
 *
 * Vercel sends `Authorization: Bearer $CRON_SECRET` when CRON_SECRET is set.
 */
export const GET: APIRoute = async ({ request }) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  return Response.json(await publish('Weekly rebuild'));
};
