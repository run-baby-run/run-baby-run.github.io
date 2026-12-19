/**
 * Load the committed snapshot into an empty database, once.
 *
 *   node --env-file=.env.local scripts/content/seed.mjs          # refuses if content exists
 *   node --env-file=.env.local scripts/content/seed.mjs --force  # replaces everything
 *
 * Creates the tables (db/schema.sql), then inserts every item from
 * src/data/content/*.json and every post from src/content/posts/*.md.
 */
import { neon } from '@neondatabase/serverless';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const root = new URL('../../', import.meta.url).pathname;
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);

const schema = await readFile(join(root, 'db/schema.sql'), 'utf8');
for (const statement of schema.replace(/--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean)) {
  await sql.query(statement);
}

const [{ count }] = await sql`select count(*)::int as count from content`;
if (count > 0 && !process.argv.includes('--force')) {
  console.error(`The content table already has ${count} rows. Pass --force to replace them.`);
  process.exit(1);
}

const read = async (name) => JSON.parse(await readFile(join(root, 'src/data/content', `${name}.json`), 'utf8'));
const items = [];
for (const name of ['members', 'people', 'stats', 'races', 'diary', 'gallery', 'hidden']) {
  (await read(name)).forEach((data, i) => items.push({ collection: name, id: randomUUID(), position: i, data }));
}
items.push({ collection: 'settings', id: 'main', position: 0, data: await read('settings') });

const postsDir = join(root, 'src/content/posts');
const files = (await readdir(postsDir)).filter((f) => f.endsWith('.md')).sort();
for (const [i, f] of files.entries()) {
  const text = await readFile(join(postsDir, f), 'utf8');
  const [, front, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const data = { slug: f.replace(/\.md$/, '') };
  for (const line of front.split('\n')) {
    const at = line.indexOf(': ');
    const key = line.slice(0, at);
    let value = line.slice(at + 2).trim();
    if (value.startsWith('"')) value = JSON.parse(value);
    data[key] = key === 'order' ? Number(value) : value;
  }
  data.body = body.trim();
  items.push({ collection: 'posts', id: randomUUID(), position: i, data });
}

await sql.transaction((tx) => [
  tx`delete from content`,
  ...items.map((it) => tx`insert into content (collection, id, position, data) values (${it.collection}, ${it.id}, ${it.position}, ${JSON.stringify(it.data)}::jsonb)`),
]);
console.log(`Seeded ${items.length} items.`);
