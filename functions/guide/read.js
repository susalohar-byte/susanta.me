// The locked online reader. Buyers only; everyone else goes back to the landing page.
import { buyer, GUIDE } from '../_lib/guide.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (!(await buyer(request, env))) return Response.redirect(`${url.origin}/claude-video-editing?locked=1#buy`, 302);
  const lang = GUIDE.langs.includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'en';
  const html = env.MEDIA_KV ? await env.MEDIA_KV.get(`guide:read-${lang}`) : null;
  if (!html) return new Response('The guide is being updated. Please try again in a few minutes.', { status: 503 });
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' } });
}
