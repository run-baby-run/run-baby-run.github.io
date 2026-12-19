import batches from './content/gallery.json';
import { photos as archive } from './library';
import { resolvePhotos, type Selection } from './photoSelection';

const uploads = (batches as {date: string; pictures: Selection[]}[])
  .flatMap(batch => resolvePhotos(batch.pictures, batch.date));
export const photos = [...new Map([...archive, ...uploads].map(p => [p.id, p])).values()]
  .sort((a, b) => a.date.localeCompare(b.date));
