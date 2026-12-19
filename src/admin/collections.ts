/**
 * Everything the admin dashboard can edit, described once.
 *
 * Each collection is stored as rows in the `content` table and pulled into
 * src/data/content/<file>.json before a build. The field list drives three
 * things at once: the edit form (rendered in the browser by form.ts), the
 * server-side check before a save, and the shape of the JSON the site reads —
 * so a field here must match the TypeScript type in src/data/.
 *
 * This file is imported by both server and browser code: keep it plain data
 * plus small pure functions.
 */

export type Field =
  | {
      key: string;
      label: string;
      type: 'text' | 'textarea' | 'markdown' | 'number' | 'date' | 'url' | 'email' | 'time';
      required?: boolean;
      help?: string;
      placeholder?: string;
      /** Suggestions offered while typing: a fixed list or one the server fills in. */
      suggest?: string[] | 'names' | 'raceSlugs';
    }
  | { key: string; label: string; type: 'select'; options: string[]; required?: boolean; help?: string }
  | { key: string; label: string; type: 'pictures'; required?: boolean; help?: string }
  | { key: string; label: string; type: 'tags'; help?: string; placeholder?: string }
  | { key: string; label: string; type: 'object'; fields: Field[]; help?: string }
  | { key: string; label: string; type: 'list'; fields: Field[]; help?: string; itemLabel: string }
  | {
      key: string;
      label: string;
      type: 'image';
      /** Which folder under src/assets/ the build downloads the upload into. */
      folder: 'members' | 'founders';
      help?: string;
    };

export interface Collection {
  name: string;
  label: string;
  singular: string;
  description: string;
  /** JSON file under src/data/content/, or 'posts' for the markdown blog. */
  file: string;
  fields: Field[];
  /** How the list page orders items: their own order (drag to change) or newest date first. */
  order: 'position' | 'date';
  /** One-line title and subtitle for the list page. */
  title: (d: Record<string, any>) => string;
  subtitle?: (d: Record<string, any>) => string;
  /** A photograph id from the library, to show as a thumbnail in the list. */
  thumbPhotoId?: (d: Record<string, any>) => string | undefined;
}

const BEST_LABELS = [
  '400m', '½ mile', '1K', '1 mile', '2 mile', '5K', '10K', '15K', '10 mile', '20K',
  'Half-Marathon', '30K', 'Marathon', '50K',
];

const totals = (key: string, label: string): Field => ({
  key,
  label,
  type: 'object',
  fields: [
    { key: 'activities', label: 'Activities', type: 'number', required: true },
    { key: 'distanceKm', label: 'Distance (km)', type: 'number', required: true },
    { key: 'time', label: 'Moving time', type: 'text', required: true, placeholder: '81h 12m' },
    { key: 'elevationM', label: 'Elevation (m)', type: 'number', required: true },
  ],
});

const PHOTO_ID_HELP =
  'Photograph ids from the library, like 2026-05-10-04 (date, then the number sent that day). Shown in the gallery at /gallery.';

export const collections: Collection[] = [
  {
    name: 'members',
    label: 'Members',
    singular: 'member',
    description: 'The faces on the members page. Everyone needs a photo to appear.',
    file: 'members',
    order: 'position',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true, help: 'As it should appear on the site. Stats are matched to members by this name.' },
      { key: 'strava', label: 'Strava athlete id', type: 'text', placeholder: '94867862', help: 'The number at the end of their strava.com/athletes/… link.' },
      { key: 'photoUrl', label: 'Photo', type: 'image', folder: 'members', help: 'Square-ish works best. It is resized and cropped automatically.' },
      { key: 'file', label: 'Photo filename', type: 'text', help: 'Filled in automatically. Only change it if you know why.' },
    ],
    title: (d) => d.name,
    subtitle: (d) => (d.strava ? `Strava ${d.strava}` : 'No Strava'),
  },
  {
    name: 'people',
    label: 'Founders & leaders',
    singular: 'person',
    description: 'The founders and run leaders, with their roles and photos on the home page.',
    file: 'people',
    order: 'position',
    fields: [
      { key: 'group', label: 'Group', type: 'select', options: ['founder', 'leader'], required: true },
      { key: 'name', label: 'First name', type: 'text', required: true },
      { key: 'surname', label: 'Surname', type: 'text' },
      { key: 'role', label: 'Role', type: 'text', required: true, placeholder: 'Co-founder' },
      { key: 'photoUrl', label: 'Photo', type: 'image', folder: 'founders', help: 'Cropped to 3:4 portrait on the site.' },
      { key: 'alt', label: 'Photo description', type: 'text', required: true, help: 'For screen readers: what the photo shows.' },
      { key: 'focus', label: 'Crop focus', type: 'text', placeholder: '54% center', help: 'CSS object-position, when the centre is not the right crop.' },
      { key: 'strava', label: 'Strava athlete id', type: 'text' },
      { key: 'email', label: 'Club email', type: 'email', help: 'Must be a real mailbox on runbabyrun.fun — a made-up one silently bounces.' },
      { key: 'file', label: 'Photo filename', type: 'text', help: 'Filled in automatically.' },
    ],
    title: (d) => [d.name, d.surname].filter(Boolean).join(' '),
    subtitle: (d) => `${d.role} · ${d.group}`,
  },
  {
    name: 'stats',
    label: 'Stats & bests',
    singular: 'runner’s stats',
    description: 'Strava figures and personal bests behind the leaderboard and each athlete page.',
    file: 'stats',
    order: 'position',
    fields: [
      { key: 'member', label: 'Runner', type: 'text', required: true, suggest: 'names', help: 'Must match a member’s or founder’s name exactly.' },
      { key: 'stravaName', label: 'Name on Strava', type: 'text' },
      { key: 'location', label: 'Location', type: 'text', placeholder: 'Yerevan' },
      { key: 'captured', label: 'Figures read on', type: 'text', placeholder: '19 October 2026', help: 'Day month year, written out. Leave blank to use the site-wide date in Settings.' },
      { key: 'highlight', label: 'Highlight', type: 'text', placeholder: 'Ran his fastest ever 30K (3:17:10)' },
      { key: 'source', label: 'Source (not on Strava)', type: 'text', help: 'Only for someone not on Strava: where their time came from. They then rank on distance boards only.' },
      { key: 'strava', label: 'Strava athlete id', type: 'text', help: 'Only for someone not on the members page.' },
      {
        key: 'bests',
        label: 'Best efforts',
        type: 'list',
        itemLabel: 'best',
        fields: [
          { key: 'label', label: 'Distance', type: 'text', required: true, suggest: BEST_LABELS },
          { key: 'time', label: 'Time', type: 'text', required: true, placeholder: '24:11', help: 'h:mm:ss, m:ss or 45s' },
        ],
      },
      {
        key: 'recent',
        label: 'Recent weeks (per week)',
        type: 'object',
        fields: [
          { key: 'activitiesPerWeek', label: 'Activities', type: 'number', required: true },
          { key: 'distancePerWeekKm', label: 'Distance (km)', type: 'number', required: true },
          { key: 'timePerWeek', label: 'Time', type: 'text', required: true, placeholder: '1h 26m' },
          { key: 'elevationPerWeekM', label: 'Elevation (m)', type: 'number', required: true },
        ],
      },
      totals('thisYear', 'This year'),
      totals('allTime', 'All time'),
    ],
    title: (d) => d.member,
    subtitle: (d) =>
      [d.captured, (d.bests ?? []).find((b: any) => b.label === '5K')?.time && `5K ${(d.bests ?? []).find((b: any) => b.label === '5K').time}`]
        .filter(Boolean)
        .join(' · '),
  },
  {
    name: 'races',
    label: 'Races',
    singular: 'race',
    description: 'Races the club went to together, on the races page and in the diary.',
    file: 'races',
    order: 'date',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'slug', label: 'Slug', type: 'text', required: true, placeholder: 'vanadzor-half', help: 'Short id, lowercase with dashes. Diary entries link to a race by this.' },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'where', label: 'Where', type: 'text', required: true },
      { key: 'distances', label: 'Distances', type: 'tags', placeholder: '5 km, 10 km' },
      { key: 'note', label: 'Note', type: 'textarea' },
      { key: 'photos', label: 'Photos from that day', type: 'number', help: 'How many of that day’s photographs to show.' },
      { key: 'photosAfter', label: 'Only photos sent after', type: 'time', help: 'For a day with two events: ignore photos sent before this time.' },
      { key: 'photoIds', label: 'Specific photos', type: 'tags', help: PHOTO_ID_HELP },
    ],
    title: (d) => d.name,
    subtitle: (d) => `${d.date} · ${d.where}`,
    thumbPhotoId: (d) => d.photoIds?.[0] ?? (d.photos ? `${d.date}-01` : undefined),
  },
  {
    name: 'gallery',
    label: 'Gallery',
    singular: 'photo set',
    description: 'Upload photos together by date or add photos from the diary. Saved sets appear in the public gallery.',
    file: 'gallery',
    order: 'date',
    fields: [
      { key: 'date', label: 'Date taken', type: 'date', required: true },
      { key: 'pictures', label: 'Photos', type: 'pictures', required: true },
    ],
    title: d => d.date,
    subtitle: d => d.pictures?.length === 1 ? '1 photo' : `${d.pictures?.length} photos`,
  },
  {
    name: 'diary',
    label: 'Diary',
    singular: 'diary entry',
    description: 'The club’s story, day by day. Written as “we”, from what was said in the group.',
    file: 'diary',
    order: 'date',
    fields: [
      { key: 'date', label: 'Date', type: 'date', required: true, help: 'The day it happened.' },
      { key: 'kind', label: 'Kind', type: 'select', options: ['run', 'milestone', 'race', 'pr', 'quote', 'place'], required: true },
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'story', label: 'Story', type: 'textarea', help: 'Two or three sentences. Shorter is better. We, us, one of us.' },
      {
        key: 'quote',
        label: 'Quote',
        type: 'object',
        fields: [
          { key: 'text', label: 'What was said', type: 'textarea', required: true },
          { key: 'who', label: 'Who said it', type: 'text', help: 'A first name, or blank. Never a phone number.' },
        ],
      },
      {
        key: 'stat',
        label: 'Big number',
        type: 'object',
        fields: [
          { key: 'value', label: 'Value', type: 'text', required: true, placeholder: '8 km' },
          { key: 'label', label: 'Label', type: 'text', required: true, placeholder: 'Diana Abgar Park, 22:00' },
        ],
      },
      { key: 'race', label: 'Race', type: 'text', suggest: 'raceSlugs', help: 'The race’s slug, when the day was a race.' },
      { key: 'pictures', label: 'Photos', type: 'pictures', help: 'These photos appear in the diary. You can also add them to the gallery from Gallery → New photo set.' },
    ],
    title: (d) => d.title,
    subtitle: (d) => `${d.date} · ${d.kind}`,
    thumbPhotoId: (d) => (d.photos ? `${d.date}-01` : undefined),
  },
  {
    name: 'posts',
    label: 'Blog',
    singular: 'post',
    description: 'Short pieces explaining one idea each, for someone a few weeks into running.',
    file: 'posts',
    order: 'position',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'slug', label: 'Slug', type: 'text', required: true, help: 'The URL: /blog/<slug>. Lowercase with dashes.' },
      { key: 'blurb', label: 'Blurb', type: 'text', required: true, help: 'One line, on the index and as the description in search results.' },
      { key: 'takeaway', label: 'Takeaway', type: 'text', required: true, help: 'The single sentence to take away, pulled out at the top.' },
      { key: 'order', label: 'Reading order', type: 'number', required: true, help: 'Roughly easiest first.' },
      { key: 'updated', label: 'Last updated', type: 'date', required: true },
      { key: 'body', label: 'Body (Markdown)', type: 'markdown', required: true },
    ],
    title: (d) => d.title,
    subtitle: (d) => `#${d.order} · /blog/${d.slug}`,
  },
  {
    name: 'hidden',
    label: 'Hidden photos',
    singular: 'hidden photo',
    description: 'Photographs never chosen to represent a day in the diary, races or home page. They stay in the gallery.',
    file: 'hidden',
    order: 'position',
    fields: [
      { key: 'photoId', label: 'Photo id', type: 'text', required: true, placeholder: '2026-05-10-16', help: PHOTO_ID_HELP },
      { key: 'note', label: 'Why', type: 'text', placeholder: 'the same moment as -04' },
    ],
    title: (d) => d.photoId,
    subtitle: (d) => d.note ?? '',
    thumbPhotoId: (d) => d.photoId,
  },
];

/** The one-off settings document, edited on its own page. */
export const settings: Collection = {
  name: 'settings',
  label: 'Settings',
  singular: 'settings',
  description: 'Name, tagline, links, the weekly runs and club-wide figures.',
  file: 'settings',
  order: 'position',
  fields: [
    {
      key: 'site',
      label: 'Site',
      type: 'object',
      fields: [
        { key: 'name', label: 'Club name', type: 'text', required: true },
        { key: 'tagline', label: 'Tagline', type: 'text', required: true },
        { key: 'city', label: 'City', type: 'text', required: true },
        { key: 'instagram', label: 'Instagram URL', type: 'url', required: true },
        { key: 'instagramHandle', label: 'Instagram handle', type: 'text', required: true },
        { key: 'whatsapp', label: 'WhatsApp invite link', type: 'url', required: true },
        { key: 'strava', label: 'Strava club URL', type: 'url', required: true },
        { key: 'stravaLeaderboard', label: 'Strava leaderboard URL', type: 'url', required: true },
      ],
    },
    {
      key: 'runs',
      label: 'Weekly runs',
      type: 'list',
      itemLabel: 'run',
      fields: [
        { key: 'day', label: 'Day', type: 'select', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], required: true },
        { key: 'time', label: 'Start', type: 'time', required: true },
        { key: 'minutes', label: 'Length (minutes)', type: 'number', required: true },
        { key: 'label', label: 'Name', type: 'text', required: true, placeholder: 'Long run' },
        { key: 'icon', label: 'Icon', type: 'text', required: true, placeholder: '☀️' },
        { key: 'accent', label: 'Colour', type: 'select', options: ['pink', 'sage'], required: true },
        { key: 'blurb', label: 'Blurb', type: 'textarea', required: true },
      ],
    },
    { key: 'clubMembers', label: 'People in the WhatsApp group', type: 'number', required: true, help: 'Read off the number at the top of the group. It cannot be worked out from joins and leaves.' },
    { key: 'statsCaptured', label: 'Default date stats were read', type: 'text', required: true, placeholder: '8 September 2026', help: 'Used for any runner whose stats have no date of their own.' },
  ],
  title: () => 'Settings',
};

export const collectionByName = new Map([...collections, settings].map((c) => [c.name, c]));

/**
 * Tidy a document the form produced and check it against its fields.
 *
 * Empty strings, empty lists and objects whose fields are all blank are
 * dropped, so optional keys are absent rather than "" — the site tests them
 * with `if (entry.quote)`. Returns the cleaned value and any problems found.
 */
export function clean(fields: Field[], input: Record<string, any>, path = ''): { value: Record<string, any>; errors: string[] } {
  const value: Record<string, any> = {};
  const errors: string[] = [];
  for (const field of fields) {
    const raw = input?.[field.key];
    const where = `${path}${field.label}`;
    let v: any;
    switch (field.type) {
      case 'number': {
        if (raw === '' || raw === null || raw === undefined) v = undefined;
        else {
          v = Number(raw);
          if (!Number.isFinite(v)) errors.push(`${where} must be a number`);
        }
        break;
      }
      case 'pictures': {
        if (!Array.isArray(raw) || !raw.length) break;
        const seen = new Set<string>();
        v = [];
        for (const p of raw) {
          if (!p || typeof p.id !== 'string' || seen.has(p.id)) {
            errors.push('Invalid or duplicate photo.');
            continue;
          }
          seen.add(p.id);
          if (!field.required && /^\d{4}-\d{2}-\d{2}-\d+$/.test(p.id) && !p.url) {
            v.push({ id: p.id });
          } else if (/^[a-f0-9-]{36}$/.test(p.id) && typeof p.url === 'string'
            && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/photos\/[a-f0-9-]{36}\.jpg$/.test(p.url)
            && p.url.endsWith('/' + p.id + '.jpg')
            && [p.width, p.height].every(n => Number.isInteger(n) && n > 0 && n <= 2048)) {
            v.push({ id: p.id, url: p.url, width: p.width, height: p.height });
          } else errors.push('Invalid photo. Please choose it again.');
        }
        break;
      }
      case 'tags':
        v = (Array.isArray(raw) ? raw : String(raw ?? '').split(','))
          .map((s: unknown) => String(s).trim())
          .filter(Boolean);
        if (!v.length) v = undefined;
        break;
      case 'object': {
        const inner = clean(field.fields, raw ?? {}, `${where} › `);
        const blank = Object.keys(inner.value).length === 0;
        v = blank ? undefined : inner.value;
        if (!blank) errors.push(...inner.errors);
        break;
      }
      case 'list': {
        const items = (Array.isArray(raw) ? raw : []).map((item, i) => clean(field.fields, item, `${where} ${i + 1} › `));
        const kept = items.filter((r) => Object.keys(r.value).length > 0);
        kept.forEach((r) => errors.push(...r.errors));
        v = kept.length ? kept.map((r) => r.value) : undefined;
        break;
      }
      case 'date':
        v = typeof raw === 'string' ? raw.trim() : undefined;
        if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) errors.push(`${where} must be a date (YYYY-MM-DD)`);
        break;
      case 'time':
        v = typeof raw === 'string' ? raw.trim() : undefined;
        if (v && !/^\d{2}:\d{2}$/.test(v)) errors.push(`${where} must be a time (HH:MM)`);
        break;
      case 'select':
        v = typeof raw === 'string' ? raw.trim() : undefined;
        if (v && !field.options.includes(v)) errors.push(`${where} must be one of ${field.options.join(', ')}`);
        break;
      case 'markdown':
        // Keep the author's whitespace, but not a trailing run of blank lines.
        v = typeof raw === 'string' ? raw.replace(/\s+$/, '') : undefined;
        break;
      default:
        v = typeof raw === 'string' ? raw.trim() : raw == null ? undefined : String(raw);
    }
    if (v === '' || v === undefined) {
      if ('required' in field && field.required) errors.push(`${where} is required`);
      continue;
    }
    value[field.key] = v;
  }
  return { value, errors };
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Checks that need the rest of the collection: names and slugs must be unique. */
export function uniqueKey(collection: string): string | undefined {
  return { members: 'name', stats: 'member', races: 'slug', posts: 'slug', hidden: 'photoId' }[collection];
}
