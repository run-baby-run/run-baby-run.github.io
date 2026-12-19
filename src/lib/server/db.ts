import { neon } from '@neondatabase/serverless';

/** Server only. The Neon integration on Vercel sets DATABASE_URL. */
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return neon(url);
}

export interface Item {
  id: string;
  position: number;
  data: Record<string, any>;
  updated_at: string;
}

export async function listItems(collection: string): Promise<Item[]> {
  return (await db()`
    select id, position, data, updated_at from content
    where collection = ${collection} order by position, id
  `) as Item[];
}

export async function getItem(collection: string, id: string): Promise<Item | undefined> {
  const rows = await db()`select id, position, data, updated_at from content where collection = ${collection} and id = ${id}`;
  return rows[0] as Item | undefined;
}

export async function saveItem(collection: string, id: string, data: object): Promise<void> {
  const sql = db();
  await sql`
    insert into content (collection, id, position, data)
    values (
      ${collection}, ${id},
      (select coalesce(max(position) + 1, 0) from content where collection = ${collection}),
      ${JSON.stringify(data)}::jsonb
    )
    on conflict (collection, id) do update set data = excluded.data, updated_at = now()
  `;
}

export async function deleteItem(collection: string, id: string): Promise<void> {
  const sql = db();
  await sql.transaction((tx) => [
    tx`insert into content_trash (collection, id, data) select collection, id, data from content where collection = ${collection} and id = ${id}`,
    tx`delete from content where collection = ${collection} and id = ${id}`,
  ]);
}

export async function reorder(collection: string, ids: string[]): Promise<void> {
  const sql = db();
  await sql.transaction((tx) =>
    ids.map((id, i) => tx`update content set position = ${i}, updated_at = now() where collection = ${collection} and id = ${id}`),
  );
}

export async function counts(): Promise<Record<string, number>> {
  const rows = await db()`select collection, count(*)::int as n from content group by collection`;
  return Object.fromEntries(rows.map((r) => [r.collection, r.n]));
}

/** The time of the most recent edit of any kind, deletions included. */
export async function lastEdit(): Promise<Date | null> {
  const [row] = await db()`
    select greatest((select max(updated_at) from content), (select max(deleted_at) from content_trash)) as at
  `;
  return row?.at ? new Date(row.at) : null;
}

/** Edits made after a given time, newest first, for the dashboard. */
export async function editsSince(since: Date | null, limit = 20) {
  const sql = db();
  const after = (since ?? new Date(0)).toISOString();
  return (await sql`
    select * from (
      select collection, id, data, updated_at as at, false as deleted from content where updated_at > ${after}
      union all
      select collection, id, data, deleted_at as at, true as deleted from content_trash where deleted_at > ${after}
    ) e order by at desc limit ${limit}
  `) as { collection: string; id: string; data: Record<string, any>; at: string; deleted: boolean }[];
}

/** Names a stats entry may point at, and race slugs a diary entry may. */
export async function suggestions() {
  const rows = await db()`
    select collection, data->>'name' as name, data->>'slug' as slug from content
    where collection in ('members', 'people', 'races')
  `;
  return {
    names: [...new Set(rows.filter((r) => r.collection !== 'races').map((r) => r.name as string))].sort(),
    raceSlugs: rows.filter((r) => r.collection === 'races').map((r) => r.slug as string).sort(),
  };
}
