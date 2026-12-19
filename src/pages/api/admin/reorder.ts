import type { APIRoute } from 'astro';
import { collectionByName } from '../../../admin/collections';
import { listItems, reorder } from '../../../lib/server/db';
import { publish } from '../../../lib/server/publish';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => null);
  const collection = collectionByName.get(body?.collection);
  if (!collection || collection.order !== 'position' || !Array.isArray(body.ids)) {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }
  // The list must be exactly the collection's items, or someone else changed it meanwhile.
  const current = new Set((await listItems(collection.name)).map((i) => i.id));
  if (body.ids.length !== current.size || !body.ids.every((id: string) => current.has(id))) {
    return Response.json({ error: 'The list changed since you opened it. Reload and try again.' }, { status: 409 });
  }
  await reorder(collection.name, body.ids);
  return Response.json({ publish: await publish(`Reordered ${collection.label.toLowerCase()}`) });
};
