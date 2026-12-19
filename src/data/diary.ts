/**
 * The club diary.
 *
 * Every entry comes from the WhatsApp group: the date is the day it happened,
 * the quotes are what people actually typed, and the photographs are the ones
 * sent that day. Nothing is invented.
 *
 * Voice: we, us, one of us. This is the club telling its own story, not a
 * report about it — "we ran fourteen kilometres", never "the group completed a
 * fourteen kilometre run". If an entry reads like minutes of a meeting, it is
 * wrong.
 *
 * Names: a first name where the export has one, "one of us" otherwise. Never a
 * phone number. The export shows both "Astrig" and a starred nickname for what
 * may be the same person, so those quotes are left unattributed rather than
 * guessed at.
 */

export type EntryKind =
  | 'run'       // an ordinary session worth remembering
  | 'milestone' // the club changing shape
  | 'race'      // a race we went to together
  | 'pr'        // somebody's personal record
  | 'quote'     // just something that was said
  | 'place';    // a route, a café, a meeting point

export interface Entry {
  /** ISO date; also how photographs are matched to the entry. */
  date: string;
  kind: EntryKind;
  title: string;
  /** Two or three sentences. Shorter is better. */
  story?: string;
  quote?: { text: string; who?: string };
  /** How many of that day's photographs to show, in the order they were sent. */
  photos?: number;
  pictures?: import('./photoSelection').Selection[];
  /**
   * Only photographs sent after this time (HH:MM), for a day that held two
   * different things — 14 June was a trail race at lunchtime and the Beat Run
   * that evening, and the diary entry is about the evening.
   */
  photosAfter?: string;
  /** Slug in races.ts, when the day was a race. */
  race?: string;
  /** A number worth setting large: a distance, a count. */
  stat?: { value: string; label: string };
}

import diaryJson from './content/diary.json';

export const entries = diaryJson as Entry[];

/** Newest first, which is how the diary reads. */
export const diary = [...entries].sort((a, b) => b.date.localeCompare(a.date));
