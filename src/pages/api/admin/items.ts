import type { APIRoute } from 'astro';
import { randomUUID } from 'node:crypto';
import { clean, collectionByName, slugify, uniqueKey } from '../../../admin/collections';
import { deleteItem, getItem, listItems, saveItem } from '../../../lib/server/db';
import { publish } from '../../../lib/server/publish';

export const prerender = false;

/** Create or update one item, then rebuild the site. */
export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => null);
  const collection = collectionByName.get(body?.collection);
  if (!collection || typeof body.data !== 'object') return Response.json({ error: 'Bad request' }, { status: 400 });

  const isSettings = collection.name === 'settings';
  const id: string = isSettings ? 'main' : body.id || randomUUID();
  if (body.id && !isSettings && !(await getItem(collection.name, body.id))) {
    return Response.json({ error: 'That item no longer exists. Someone may have deleted it.' }, { status: 404 });
  }

  const { value, errors } = clean(collection.fields, body.data);

  const others = isSettings ? [] : (await listItems(collection.name)).filter((i) => i.id !== id);
  const key = uniqueKey(collection.name);
  if (key && value[key] && others.some((o) => String(o.data[key]).toLowerCase() === String(value[key]).toLowerCase())) {
    errors.push(`Another ${collection.singular} already has ${collection.fields.find((f) => f.key === key)?.label.toLowerCase()} “${value[key]}”.`);
  }
  if ((collection.name === 'races' || collection.name === 'posts') && value.slug && value.slug !== slugify(value.slug)) {
    errors.push(`Slug must be lowercase letters, numbers and dashes, e.g. “${slugify(value.slug)}”.`);
  }

  // People with photos need a filename for the build to download into. Pick
  // one from their name, and never one another person in the folder uses.
  if ((collection.name === 'members' || collection.name === 'people') && !value.file && value.name) {
    const taken = new Set(others.map((o) => o.data.file));
    let file = `${slugify(value.name)}.jpg`;
    for (let n = 2; taken.has(file); n++) file = `${slugify(value.name)}-${n}.jpg`;
    value.file = file;
  }
  if ((collection.name === 'members' || collection.name === 'people') && value.file && !/^[a-z0-9-]+\.jpg$/.test(value.file)) {
    errors.push('Photo filename must be lowercase letters, numbers and dashes, ending in .jpg.');
  }

  if (errors.length) return Response.json({ error: 'Some fields need fixing.', errors }, { status: 422 });

  await saveItem(collection.name, id, value);
  const label = collection.title(value) || collection.singular;
  const result = await publish(`Saved ${collection.singular}: ${label}`);
  return Response.json({ id, publish: result });
};

export const DELETE: APIRoute = async ({ url }) => {
  const collection = collectionByName.get(url.searchParams.get('collection') ?? '');
  const id = url.searchParams.get('id');
  if (!collection || collection.name === 'settings' || !id) return Response.json({ error: 'Bad request' }, { status: 400 });
  const item = await getItem(collection.name, id);
  if (!item) return Response.json({ error: 'Already deleted.' }, { status: 404 });
  await deleteItem(collection.name, id);
  const result = await publish(`Deleted ${collection.singular}: ${collection.title(item.data)}`);
  return Response.json({ publish: result });
};
