// Personal access link: /guide/access/<token>. Opening it on any device unlocks the guide there.
import { validToken, accessCookie } from '../../_lib/guide.js';

export async function onRequestGet({ params, env, request }) {
  const t = String(params.token || '');
  const origin = new URL(request.url).origin;
  const row = validToken(t) && env.DB ? await env.DB.prepare("SELECT id FROM guide_orders WHERE token = ? AND status = 'paid'").bind(t).first() : null;
  if (!row) return Response.redirect(`${origin}/claude-video-creation?locked=1#open`, 302);
  return new Response(null, { status: 302, headers: { location: '/guide/read', 'set-cookie': accessCookie(t), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
}
