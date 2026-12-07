// Razorpay webhook (event: order.paid). Unlocks the order even if the buyer closed the page right after paying.
// Razorpay Dashboard → Webhooks → URL https://susanta.me/api/guide/webhook, secret = RAZORPAY_WEBHOOK_SECRET.
import { json, error, safeEqual } from '../../_lib/http.js';
import { hmacHex, markPaid } from '../../_lib/guide.js';
import { deliverAccess } from '../../_lib/deliver.js';

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB || !env.RAZORPAY_WEBHOOK_SECRET) return error('Not available', 503);
  const raw = await request.text();
  const sig = request.headers.get('x-razorpay-signature') || '';
  if (!(await safeEqual(await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, raw), sig))) return error('Bad signature', 401);
  let evt; try { evt = JSON.parse(raw); } catch { return error('Bad payload'); }
  const pay = evt?.payload?.payment?.entity;
  const orderId = pay?.order_id || evt?.payload?.order?.entity?.id;
  if ((evt.event === 'order.paid' || evt.event === 'payment.captured') && orderId) {
    const paid = await markPaid(env, orderId, pay?.id);
    if (paid?.fresh) waitUntil(deliverAccess(env, paid.id, new URL(request.url).origin));
  }
  return json({ ok: true });
}
