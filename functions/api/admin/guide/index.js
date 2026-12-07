// /admin → Guide buyers: list orders, and unlock the guide by hand (e.g. someone paid by UPI on WhatsApp).
import { json, error, readJson } from '../../../_lib/http.js';
import { GUIDE, clean, newToken, accessUrl } from '../../../_lib/guide.js';
import { deliverAccess, channels } from '../../../_lib/deliver.js';

const COLS = 'id, order_id, payment_id, name, email, phone, amount, status, source, token, note, created_at, paid_at, lang, email_sent_at, whatsapp_sent_at, delivery_error';
const withLink = (origin) => (r) => ({ ...r, access_url: r.token && r.status === 'paid' ? accessUrl(origin, r.token) : '', token: undefined });

export async function onRequestGet({ env, request }) {
  const origin = new URL(request.url).origin;
  const { results } = await env.DB.prepare(`SELECT ${COLS} FROM guide_orders ORDER BY COALESCE(paid_at, created_at) DESC, id DESC LIMIT 2000`).all();
  const paid = results.filter((r) => r.status === 'paid');
  return json({ items: results.map(withLink(origin)), paid: paid.length, revenue: paid.reduce((s, r) => s + (r.amount || 0), 0) / 100, channels: channels(env) });
}

export async function onRequestPost({ env, request }) {
  const b = (await readJson(request)) || {};
  const name = clean(b.name, 120);
  const phone = clean(b.phone, 30);
  const email = clean(b.email, 160).toLowerCase();
  const note = clean(b.note, 500);
  const amount = Math.max(0, Math.round(Number(b.amount ?? GUIDE.price) * 100)) || 0;
  if (!name) return error('Enter the buyer’s name.');
  const token = newToken();
  const r = await env.DB.prepare("INSERT INTO guide_orders (name, phone, email, note, amount, status, source, token, paid_at) VALUES (?, ?, ?, ?, ?, 'paid', 'manual', ?, datetime('now'))")
    .bind(name, phone, email, note, amount, token).run();
  const origin = new URL(request.url).origin;
  const sent = b.send === false ? null : await deliverAccess(env, r.meta.last_row_id, origin);
  const item = await env.DB.prepare(`SELECT ${COLS} FROM guide_orders WHERE id = ?`).bind(r.meta.last_row_id).first();
  return json({ item: withLink(origin)(item), sent }, 201);
}
