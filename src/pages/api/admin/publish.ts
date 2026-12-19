import type { APIRoute } from 'astro';
import { publish } from '../../../lib/server/publish';

export const prerender = false;

export const POST: APIRoute = async () => Response.json(await publish('Rebuilt by hand'));
