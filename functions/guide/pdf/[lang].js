// Locked PDF downloads: /guide/pdf/en, /guide/pdf/bn, /guide/pdf/hi
import { buyer, GUIDE } from '../../_lib/guide.js';
import { isAuthed } from '../../_lib/http.js';

export async function onRequestGet({ params, request, env }) {
  const origin = new URL(request.url).origin;
  if (!(await buyer(request, env)) && !(await isAuthed(request, env))) return Response.redirect(`${origin}/claude-video-creation?locked=1#open`, 302);
  const lang = String(params.lang || '');
  if (!GUIDE.langs.includes(lang)) return new Response('Not found', { status: 404 });
  const pdf = env.MEDIA_KV ? await env.MEDIA_KV.get(`guide:pdf-${lang}`, 'arrayBuffer') : null;
  if (!pdf) return new Response('The PDF is being updated. Please try again in a few minutes.', { status: 503 });
  return new Response(pdf, { headers: {
    'content-type': 'application/pdf',
    'content-disposition': `attachment; filename="Make-Viral-Videos-with-Claude-${lang.toUpperCase()}.pdf"`,
    'cache-control': 'private, no-store',
    'x-robots-tag': 'noindex, nofollow',
  } });
}
