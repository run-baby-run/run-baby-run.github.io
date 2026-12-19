import settings from './content/settings.json';
import people from './content/people.json';

// Edited in the admin dashboard (/admin) and pulled from the database into
// src/data/content/ before each build; see scripts/content/pull.mjs.
export const site: {
  name: string;
  tagline: string;
  city: string;
  instagram: string;
  instagramHandle: string;
  whatsapp: string;
  strava: string;
  stravaLeaderboard: string;
} = settings.site;

export interface Run {
  day: string;
  time: string;
  /** Minutes. Read by StructuredData.astro to give each run an end time. */
  minutes: number;
  icon: string;
  label: string;
  blurb: string;
  accent: 'pink' | 'sage';
}

export const runs = settings.runs as Run[];

export interface Person {
  name: string;
  surname?: string;
  role: string;
  /** Filename in src/assets/founders/ */
  file: string;
  alt: string;
  /** object-position for the 3:4 crop, when centre is not the right choice. */
  focus?: string;
  /** Strava athlete id. */
  strava?: string;
  /**
   * Their address on the club domain. The local part must match a real Zoho
   * mailbox exactly — a published address that does not exist just bounces,
   * silently, at the sender's end.
   */
  email?: string;
}

type StoredPerson = Person & { group: 'founder' | 'leader'; photoUrl?: string };

const strip = ({ group: _g, photoUrl: _p, ...person }: StoredPerson): Person => person;

export const founders: Person[] = (people as StoredPerson[]).filter((p) => p.group === 'founder').map(strip);

export const leaders: Person[] = (people as StoredPerson[]).filter((p) => p.group === 'leader').map(strip);
