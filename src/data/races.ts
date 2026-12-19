/**
 * Races the club went to together.
 *
 * Everything here is drawn from the group chat, so a race is listed only where
 * the archive actually shows people going. Dates are the day of the race.
 *
 * Still to come at the time of writing: the Yerevan Marathon on 17-18 October,
 * which the club has a discount code for and at least one person has signed up
 * to run the full 42.2 km of.
 */

export interface Race {
  slug: string;
  name: string;
  date: string;
  where: string;
  /** What was on offer; the club rarely ran only one of them. */
  distances: string[];
  note?: string;
  /** How many of that day's photographs to show. */
  photos?: number;
  /**
   * Only photographs sent after this time (HH:MM), for a day that held more
   * than one thing — 14 June was a trail race at lunchtime and the Beat Run
   * that evening.
   */
  photosAfter?: string;
  /**
   * Named photographs, when a date alone will not do. The Spring Run and Wings
   * for Life were both on 10 May and everybody posted afterwards, so the send
   * times cannot tell them apart — but the pictures can: the Spring Run has a
   * FINISH gate, Wings for Life a white arch and yellow bibs. Split by eye.
   */
  photoIds?: string[];
}

import racesJson from './content/races.json';

export const races = racesJson as Race[];

/** Most recent first. */
export const racesByDate = [...races].sort((a, b) => b.date.localeCompare(a.date));
