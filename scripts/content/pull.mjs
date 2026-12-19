/**
 * Pull the site's content out of Neon and into the files the build reads.
 *
 *   node scripts/content/pull.mjs
 *
 * Runs before every `npm run build`. Writes:
 *   src/data/content/<collection>.json   for members, people, stats, races, diary, hidden
 *   src/data/content/settings.json       the one settings document
 *   src/content/posts/<slug>.md          the blog, frontmatter and body
 *   src/assets/{members,founders}/<file> any photo uploaded through the admin
 *   src/data/content/_meta.json          when, and which edit, this build reflects
 *
 * Without DATABASE_URL it does nothing, so a local build or `npm run dev` uses
 * the snapshot committed in src/data/content/. Run it locally with the
 * variable set (`vercel env pull` then `node --env-file=.env.local …`) to
 * refresh that snapshot before committing.
 */
import { neon } from '@neondatabase/serverless';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const contentDir = join(root, 'src/data/content');
const postsDir = join(root, 'src/content/posts');

if (!process.env.DATABASE_URL) {
  console.log('[content] DATABASE_URL not set: building from the committed snapshot in src/data/content/');
  process.exit(0);
}

const sql = neon(process.env.DATABASE_URL);
const rows = await sql`select collection, id, data, updated_at from content order by collection, position, id`;
if (rows.length === 0) {
  // An empty table is a mistake (wrong database, or not seeded), not a club
  // with no members: refuse rather than publish a blank site.
  console.error('[content] the content table is empty; refusing to build. Seed it with scripts/content/seed.mjs.');
  process.exit(1);
}

const by = new Map();
for (const row of rows) {
  if (!by.has(row.collection)) by.set(row.collection, []);
  by.get(row.collection).push(row.data);
}

const json = (v) => JSON.stringify(v, null, 2) + '\n';
await mkdir(contentDir, { recursive: true });

for (const name of ['members', 'people', 'stats', 'races', 'diary', 'gallery', 'hidden']) {
  await writeFile(join(contentDir, `${name}.json`), json(by.get(name) ?? []));
}

const settings = by.get('settings')?.[0];
if (!settings) {
  console.error('[content] no settings row; refusing to build.');
  process.exit(1);
}
await writeFile(join(contentDir, 'settings.json'), json(settings));

// Blog: the database is the source, so replace the folder wholesale — a post
// deleted in the admin must disappear from the site.
const posts = by.get('posts') ?? [];
if (posts.length) {
  for (const f of await readdir(postsDir)) if (f.endsWith('.md')) await rm(join(postsDir, f));
  for (const post of posts) {
    const front = ['title', 'blurb', 'order', 'takeaway', 'updated']
      .map((k) => `${k}: ${k === 'order' || k === 'updated' ? post[k] : yamlString(post[k])}`)
      .join('\n');
    await writeFile(join(postsDir, `${post.slug}.md`), `---\n${front}\n---\n\n${post.body.trim()}\n`);
  }
}

// Photos uploaded in the admin live in Vercel Blob. Download each into the
// folder Astro optimises from, under the filename the record names.
const downloads = [
  ...(by.get('members') ?? []).map((m) => ({ ...m, folder: 'members' })),
  ...(by.get('people') ?? []).map((p) => ({ ...p, folder: 'founders' })),
].filter((p) => p.photoUrl && p.file);

await Promise.all(
  downloads.map(async (p) => {
    const res = await fetch(p.photoUrl);
    if (!res.ok) {
      // Keep whatever photo the repo already has rather than failing the build.
      console.warn(`[content] could not download ${p.name}'s photo (${res.status}); keeping the existing file`);
      return;
    }
    const dir = join(root, 'src/assets', p.folder);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, p.file), Buffer.from(await res.arrayBuffer()));
  }),
);

const newest = rows.reduce((a, r) => (new Date(r.updated_at) > a ? new Date(r.updated_at) : a), new Date(0));
const [trash] = await sql`select max(deleted_at) as at from content_trash`;
const contentUpdatedAt = trash?.at && new Date(trash.at) > newest ? new Date(trash.at) : newest;
await writeFile(
  join(contentDir, '_meta.json'),
  json({ pulledAt: new Date().toISOString(), contentUpdatedAt: contentUpdatedAt.toISOString() }),
);

console.log(
  `[content] pulled ${rows.length} items: ` +
    [...by].map(([k, v]) => `${v.length} ${k}`).join(', ') +
    (downloads.length ? `; ${downloads.length} uploaded photos` : ''),
);

function yamlString(s) {
  // Plain if it is safe as a YAML scalar, double-quoted (JSON is valid YAML) otherwise.
  const plain = /^[^\s'"\-?:,\[\]{}#&*!|>%@`]/.test(s) && !/: | #|:$|\s$/.test(s);
  return plain ? s : JSON.stringify(s);
}
