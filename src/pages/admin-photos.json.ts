import type { APIRoute } from 'astro';
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { members } from '../data/members';
import { founders, leaders } from '../data/site';
import { founderPhoto } from '../data/photos';

/**
 * Small thumbnails of everyone's current photo, by name, for the admin's
 * lists and photo fields. Built with the site, so it shows what is live.
 */
export const GET: APIRoute = async () => {
  const thumb = async (image: ImageMetadata) => (await getImage({ src: image, width: 160, height: 160, format: 'webp' })).src;
  const out: Record<'members' | 'founders', Record<string, string>> = { members: {}, founders: {} };
  for (const m of members) out.members[m.name] = await thumb(m.image);
  for (const p of [...founders, ...leaders]) {
    const image = founderPhoto(p.file);
    if (image) out.founders[p.name] = await thumb(image);
  }
  return Response.json(out);
};
