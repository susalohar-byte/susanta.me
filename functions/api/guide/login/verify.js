// "Already bought?" Step 2: check the 6-digit code and unlock the guide on this device.
import { json, error, readJson, safeEqual } from '../../../_lib/http.js';
import { hmacHex, accessCookie, sameOrigin } from '../../../_lib/guide.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return error('Cross-origin request blocked', 403);
  if (!env.DB) return error('Not available', 503);
  const b = (await readJson(request)) || {};
  const target = String(b.key || '').slice(0, 160).toLowerCase();
  const code = String(b.code || '').replace(/\D/g, '');
  if (!target || code.length !== 6) return error('Enter the 6-digit code.');
  const row = await env.DB.prepare("SELECT id, order_id, code_hash, attempts FROM guide_codes WHERE target = ? AND used = 0 AND expires_at > datetime('now') ORDER BY id DESC LIMIT 1").bind(target).first();
  if (!row) return error('This code was already used or has expired. Ask for a new one.', 400);
  if (row.attempts >= 5) return error('Too many wrong tries. Ask for a new code.', 429);
  const ok = await safeEqual(row.code_hash, await hmacHex(env.SESSION_SECRET || 'guide', `${target}:${code}`));
  if (!ok) {
    await env.DB.prepare('UPDATE guide_codes SET attempts = attempts + 1 WHERE id = ?').bind(row.id).run();
    return error('That code isn’t right. Check it and try again.', 400);
  }
  const order = await env.DB.prepare("SELECT token FROM guide_orders WHERE id = ? AND status = 'paid'").bind(row.order_id).first();
  if (!order?.token) return error('This purchase no longer has access. Message me on WhatsApp.', 403);
  await env.DB.prepare('UPDATE guide_codes SET used = 1 WHERE id = ?').bind(row.id).run();
  return json({ ok: true, read_url: '/guide/read' }, 200, { 'set-cookie': accessCookie(order.token) });
}
