import { json, error } from '../../_lib/http.js';
import { mediaStore } from '../../_lib/media.js';

const TYPES = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  gif: 'image/gif', svg: 'image/svg+xml', ico: 'image/x-icon', avif: 'image/avif',
  mp4: 'video/mp4', webm: 'video/webm',
};
const VIDEO = new Set(['mp4', 'webm']);
const MAX_VIDEO_BYTES = 24 * 1024 * 1024;
const MAX_BYTES = 5 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
  const MEDIA = mediaStore(env);
  if (!MEDIA) return error('Image storage is not set up.', 503);
  let form;
  try {
    form = await request.formData();
  } catch {
    return error('Expected a multipart upload');
  }
  const file = form.get('file');
  if (!file || typeof file === 'string') return error('No file received');
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!TYPES[ext]) return error('Only images (png, jpg, webp, gif, svg, ico, avif) or short videos (mp4, webm) are allowed');
  if (VIDEO.has(ext) ? file.size > MAX_VIDEO_BYTES : file.size > MAX_BYTES) return error(VIDEO.has(ext) ? 'Video is larger than 24 MB' : 'Image is larger than 5 MB');

  const base = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
  const key = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 6)}-${base}.${ext === 'jpeg' ? 'jpg' : ext}`;
  await MEDIA.put(key, file.stream(), {
    httpMetadata: { contentType: TYPES[ext] },
    customMetadata: { originalName: file.name.slice(0, 200) },
  });
  return json({ url: `/media/${key}`, key }, 201);
}
