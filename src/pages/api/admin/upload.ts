import type { APIRoute } from 'astro';
import { put } from '@vercel/blob';
import { randomUUID } from 'node:crypto';

export const prerender = false;

/**
 * Store a photo in Vercel Blob and return its public URL. The browser has
 * already resized it to a JPEG; the build later downloads it into src/assets/.
 */
export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const file = form.get('file');
  const folder = form.get('folder');
  if (!(file instanceof File) || (folder !== 'members' && folder !== 'founders' && folder !== 'photos')) {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }
  if (file.type !== 'image/jpeg') return Response.json({ error: 'Expected a JPEG' }, { status: 415 });
  if (file.size > 4 * 1024 * 1024) return Response.json({ error: 'That photo is too large (over 4 MB).' }, { status: 413 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({ error: 'Photo storage is not connected (BLOB_READ_WRITE_TOKEN is not set).' }, { status: 500 });
  }

  if (folder === 'photos') {
    const thumb = form.get('thumb');
    if (!(thumb instanceof File) || thumb.type !== 'image/jpeg' || !thumb.size || !file.size
        || thumb.size + file.size > 4 * 1024 * 1024) {
      return Response.json({ error: 'Invalid or oversized photo. Try a smaller image.' }, { status: 422 });
    }
    const id = randomUUID();
    const options = { access: 'public', contentType: 'image/jpeg', addRandomSuffix: false } as const;
    const [image] = await Promise.all([
      put(`photos/${id}.jpg`, file, options),
      put(`photos/${id}-t.jpg`, thumb, options),
    ]);
    return Response.json({ id, url: image.url });
  }

  const blob = await put(`${folder}/${randomUUID()}.jpg`, file, { access: 'public', contentType: 'image/jpeg' });
  return Response.json({ url: blob.url });
};
