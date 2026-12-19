import type { ImageMetadata } from 'astro';

export interface Member {
  name: string;
  /** Filename in src/assets/members/ */
  file: string;
  /** Strava athlete id, if they have shared one. */
  strava?: string;
}

export interface ResolvedMember extends Member {
  image: ImageMetadata;
}

import membersJson from './content/members.json';

const entries = membersJson as Member[];

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/members/*.jpg', {
  eager: true,
});

/**
 * Members without a photo yet are left off the page rather than failing the
 * build: someone added in the admin before their photo is uploaded would
 * otherwise block every other edit from publishing.
 */
export const members: ResolvedMember[] = entries.flatMap((member) => {
  const entry = files[`../assets/members/${member.file}`];
  if (!entry) {
    console.warn(`[members] no photo for ${member.name} (src/assets/members/${member.file}); left off the page`);
    return [];
  }
  return [{ ...member, image: entry.default }];
});
