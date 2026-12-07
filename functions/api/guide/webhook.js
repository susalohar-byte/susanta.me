// Razorpay webhook. Saves every guide purchase to the access list in /admin → Guide buyers.
// Works for the Razorpay Payment Button on the Video Guide page and for website checkout orders.
// Razorpay Dashboard → Account & Settings → Webhooks → Add:
//   URL: https://susanta.me/api/guide/webhook · Secret: same as RAZORPAY_WEBHOOK_SECRET · Event: payment.captured
import { json, error, safeEqual } from '../../_lib/http.js';
import { GUIDE, hmacHex, markPaid, newToken, clean } from '../../_lib/guide.js';
import { deliverAccess } from '../../_lib/deliver.js';

// Payment Button customer fields arrive in `notes`; their names depend on how the button was set up.
const pick = (notes, keys) => {
  for (const [k, v] of Object.entries(notes || {})) if (keys.some((x) => k.toLowerCase().includes(x)) && v) return String(v);
  return '';
};

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB || !env.RAZORPAY_WEBHOOK_SECRET) return error('Not available', 503);
  const raw = await request.text();
  const sig = request.headers.get('x-razorpay-signature') || '';
  if (!(await safeEqual(await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, raw), sig))) return error('Bad signature', 401);
  let evt; try { evt = JSON.parse(raw); } catch { return error('Bad payload'); }
  if (evt.event !== 'payment.captured' && evt.event !== 'order.paid') return json({ ok: true, ignored: evt.event });
  const pay = evt?.payload?.payment?.entity || {};
  const orderId = pay.order_id || evt?.payload?.order?.entity?.id || null;
  const origin = new URL(request.url).origin;

  // 1) A checkout started on the website: unlock that order.
  if (orderId) {
    const known = await env.DB.prepare('SELECT id FROM guide_orders WHERE order_id = ?').bind(orderId).first();
    if (known) {
      const paid = await markPaid(env, orderId, pay.id);
      if (paid?.fresh) waitUntil(deliverAccess(env, paid.id, origin));
      return json({ ok: true });
    }
  }

  // 2) A Payment Button payment: add the buyer to the access list (once per payment).
  if (!pay.id || pay.status !== 'captured') return json({ ok: true, ignored: 'not captured' });
  const expected = Number(env.GUIDE_PRICE_PAISE || GUIDE.price * 100);
  if (Number(pay.amount) !== expected) return json({ ok: true, ignored: 'different amount' });
  const dup = await env.DB.prepare('SELECT id FROM guide_orders WHERE payment_id = ?').bind(pay.id).first();
  if (dup) return json({ ok: true, duplicate: true });

  const notes = pay.notes && typeof pay.notes === 'object' ? pay.notes : {};
  const phone = clean(pick(notes, ['whatsapp', 'phone', 'mobile', 'contact']) || pay.contact || '', 30);
  const email = clean(pick(notes, ['email']) || pay.email || '', 160).toLowerCase();
  const name = clean(pick(notes, ['name']) || '', 120);
  const r = await env.DB.prepare("INSERT INTO guide_orders (order_id, payment_id, name, email, phone, amount, status, source, token, note, paid_at) VALUES (?, ?, ?, ?, ?, ?, 'paid', 'razorpay', ?, 'Payment Button', datetime('now'))")
    .bind(orderId, pay.id, name, email, phone, Number(pay.amount) || 0, newToken()).run();
  waitUntil(deliverAccess(env, r.meta.last_row_id, origin));
  return json({ ok: true, saved: true });
}
