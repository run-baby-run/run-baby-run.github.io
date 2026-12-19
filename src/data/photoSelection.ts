import { photos, type Photo } from './library';
import { hiddenFromDiary } from './hidden';
import { similarToOthers } from './similar';

export type Selection = { id: string; url?: string; width?: number; height?: number };
export type Picture = Photo & { url?: string };
const archive = new Map(photos.map(p => [p.id, p]));

export function resolvePhotos(items: Selection[], date: string): Picture[] {
  return items.flatMap<Picture>(p => {
    if (!p.url) return archive.get(p.id) ?? [];
    const { id, url, width = 1, height = 1 } = p;
    return { id, url, width, height, date, month: date.slice(0, 7), time: '', tall: height > width };
  });
}

export function diaryPhotos(entry: { date: string; pictures?: Selection[]; photos?: number; photosAfter?: string }, excluded = hiddenFromDiary) {
  if (entry.pictures) return resolvePhotos(entry.pictures, entry.date).filter(p => !excluded.has(p.id));
  if (!entry.photos) return [];
  return photos.filter(p => p.date === entry.date && !excluded.has(p.id)
    && !similarToOthers.has(p.id) && (!entry.photosAfter || p.time >= entry.photosAfter)).slice(0, entry.photos);
}

export const full = (p: Picture) => p.url ?? `/photos/${p.month}/${p.id}.webp`;
export const thumbnail = (p: Selection) => p.url?.replace(/\.jpg$/, '-t.jpg') ?? `/photos/${p.id.slice(0,7)}/${p.id}-t.webp`;
