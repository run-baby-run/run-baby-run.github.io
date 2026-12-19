/**
 * Photographs kept out of the diary, the races and the home page teaser.
 *
 * The screening in scripts/screen-photos.mjs catches schedules, posters and
 * stickers by measuring how much of an image is one flat colour. A few slip
 * through — usually event cards with a photographic texture behind them. This
 * is the manual list for those.
 *
 * They stay in the gallery, and the files stay on disk; they are simply never
 * chosen to represent a day.
 */
import hidden from './content/hidden.json';

// The list itself, each with a note on why, is edited in the admin dashboard.
export const hiddenFromDiary = new Set<string>(hidden.map((h: { photoId: string }) => h.photoId));
