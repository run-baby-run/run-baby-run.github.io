/**
 * Strava figures for the club, transcribed from each athlete's side-by-side
 * comparison view on 8 September 2026. Anyone read since carries their own
 * `captured` date: Agnesa on 10 September, Hovig on 13 September, Arman and a
 * refreshed Pouria on 27 September.
 *
 * A snapshot, not a live feed: Strava's API only exposes an athlete's own
 * detailed stats, so these cannot be refreshed automatically. Best efforts are
 * Strava's own estimates and are occasionally inconsistent across distances.
 */

export interface Best {
  label: string;
  time: string;
}

export interface Totals {
  activities: number;
  distanceKm: number;
  time: string;
  elevationM: number;
}

export interface AthleteStats {
  /** Matches a name in members.ts, or a founder/leader in site.ts. */
  member: string;
  /** Absent for someone who isn't on Strava; see `source`. */
  stravaName?: string;
  location?: string;
  /**
   * Where the figures come from, for someone not on Strava: a time they sent
   * the club, with no weekly or yearly figures behind it. Such an entry has
   * bests only, ranks on the distance boards, and is left out of the totals
   * boards and the club-wide sums.
   */
  source?: string;
  recent?: {
    activitiesPerWeek: number;
    distancePerWeekKm: number;
    timePerWeek: string;
    elevationPerWeekM: number;
  };
  bests: Best[];
  thisYear?: Totals;
  allTime?: Totals;
  highlight?: string;
  /**
   * Strava athlete id. Only needed for people not yet on the members page
   * (no photo); otherwise the id on their member record is used.
   */
  strava?: string;
  /**
   * When this runner's figures were read, if not on the set-wide date below.
   * Their own page shows this rather than `captured`, because a page dated
   * three weeks before the numbers on it is simply wrong.
   */
  captured?: string;
}

import settings from './content/settings.json';
import statsJson from './content/stats.json';

export const captured: string = settings.statsCaptured;

export const stats = statsJson as AthleteStats[];

/**
 * The span the figures cover, for pages that describe the whole set.
 * Declared after `stats` on purpose: a const read above its declaration is a
 * temporal-dead-zone crash at build time, not a warning.
 */
export const capturedSpan = (() => {
  // Built from the athletes themselves, not from `captured`: once everyone has
  // been read on the same day the set-wide constant is nobody's date, and a
  // range spanning three weeks would be a lie about the oldest figure here.
  const sorted = stats
    .map((a) => a.captured ?? captured)
    .map((d) => ({ d, t: Date.parse(d) }))
    .sort((a, b) => a.t - b.t);
  const oldest = sorted[0].d;
  const newest = sorted[sorted.length - 1].d;
  if (oldest === newest) return newest;
  // Collapse whatever the two ends share, so the line stays one row on a
  // phone: "8–27 September 2026" within a month, "27 September – 12 October
  // 2026" across one, and both dates in full only across a year.
  const [d1, m1, y1] = oldest.split(' ');
  const [d2, m2, y2] = newest.split(' ');
  if (y1 !== y2) return `${oldest} to ${newest}`;
  return m1 === m2 ? `${d1}–${d2} ${m2} ${y2}` : `${d1} ${m1} – ${d2} ${m2} ${y2}`;
})();

/** "1:58:58" / "24:11" / "45s" -> seconds, for ranking. */
export function toSeconds(time: string): number {
  if (!time.includes(':')) return Number(time.replace('s', ''));
  return time.split(':').map(Number).reduce((total, part) => total * 60 + part, 0);
}

export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export const byMember = new Map(stats.map((s) => [s.member, s]));

export const bestFor = (athlete: AthleteStats, label: string) =>
  athlete.bests.find((b) => b.label === label);

/** Distances that enough people have for a meaningful ranking. */
export const RANKED = ['5K', '10K', 'Half-Marathon', 'Marathon'] as const;

export function ranking(label: string) {
  return stats
    .filter((a) => bestFor(a, label))
    .sort((a, b) => toSeconds(bestFor(a, label)!.time) - toSeconds(bestFor(b, label)!.time));
}
