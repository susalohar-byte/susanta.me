// /admin → Guide buyers → Guide content: upload or replace the locked content page (HTML) and PDFs.
import { json, error } from '../../../_lib/http.js';
import { SLOTS, prepareReaderHtml } from '../../../_lib/guide-content.js';

const MAX = { html: 15 * 1024 * 1024, pdf: 24 * 1024 * 1024 };

export async function onRequestGet({ env }) {
  if (!env.MEDIA_KV) return error('Storage is not set up.', 503);
  const { keys } = await env.MEDIA_KV.list({ prefix: 'guide:' });
  const have = Object.fromEntries(keys.map((k) => [k.name.slice(6), k.metadata || {}]));
  return json({ items: Object.entries(SLOTS).map(([slot, s]) => ({ slot, ...s, uploaded: slot in have, size: have[slot]?.size || 0, updated: have[slot]?.uploaded || '', name: have[slot]?.name || '' })) });
}

export async function onRequestPost({ request, env }) {
  if (!env.MEDIA_KV) return error('Storage is not set up.', 503);
  let form;
  try { form = await request.formData(); } catch { return error('Expected a file upload'); }
  const slot = String(form.get('slot') || '');
  const file = form.get('file');
  const s = SLOTS[slot];
  if (!s) return error('Unknown slot');
  if (!file || typeof file === 'string') return error('No file received');
  if (file.size > MAX[s.kind]) return error(`File is too big (max ${MAX[s.kind] / 1048576} MB)`);
  const buf = new Uint8Array(await file.arrayBuffer());
  let value = buf;
  if (s.kind === 'pdf') {
    if (String.fromCharCode(...buf.slice(0, 5)) !== '%PDF-') return error('That isn’t a PDF file.');
  } else {
    const text = new TextDecoder().decode(buf);
    if (!/<html|<body|<!doctype html/i.test(text.slice(0, 4000))) return error('Upload the content page as one .html file.');
    value = prepareReaderHtml(text);
  }
  const size = typeof value === 'string' ? new TextEncoder().encode(value).byteLength : value.byteLength;
  await env.MEDIA_KV.put(`guide:${slot}`, value, { metadata: { size, uploaded: new Date().toISOString(), name: String(file.name || '').slice(0, 120) } });
  return json({ ok: true, slot, size });
}

export async function onRequestDelete({ request, env }) {
  const slot = new URL(request.url).searchParams.get('slot');
  if (!SLOTS[slot]) return error('Unknown slot');
  if (slot === 'read-en') return error('The English content page is the fallback for every language and can’t be removed. Upload a new one instead.');
  await env.MEDIA_KV.delete(`guide:${slot}`);
  return json({ ok: true });
}
