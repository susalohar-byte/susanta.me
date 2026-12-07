// Called by the checkout after a successful payment. Checks Razorpay's signature, unlocks the guide
// for this browser and returns the buyer's personal access link.
import { json, error, readJson, safeEqual } from '../../_lib/http.js';
import { hmacHex, markPaid, accessCookie, accessUrl, sameOrigin } from '../../_lib/guide.js';
import { deliverAccess, channels } from '../../_lib/deliver.js';

export async function onRequestPost({ request, env, waitUntil }) {
  if (!sameOrigin(request)) return error('Cross-origin request blocked', 403);
  if (!env.DB || !env.RAZORPAY_KEY_SECRET) return error('Not available', 503);
  const b = (await readJson(request)) || {};
  const orderId = String(b.razorpay_order_id || '');
  const paymentId = String(b.razorpay_payment_id || '');
  const sig = String(b.razorpay_signature || '');
  if (!/^order_[A-Za-z0-9]+$/.test(orderId) || !/^pay_[A-Za-z0-9]+$/.test(paymentId) || !/^[a-f0-9]{64}$/.test(sig)) return error('Invalid payment details');
  const expected = await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`);
  if (!(await safeEqual(expected, sig))) return error('Payment could not be verified. If money was taken, message me on WhatsApp.', 400);
  const paid = await markPaid(env, orderId, paymentId);
  if (!paid) return error('Order not found. If money was taken, message me on WhatsApp.', 404);
  const origin = new URL(request.url).origin;
  if (paid.fresh) waitUntil(deliverAccess(env, paid.id, origin));
  const on = channels(env);
  return json({ ok: true, access_url: accessUrl(origin, paid.token), read_url: '/guide/read', sent: on }, 200, { 'set-cookie': accessCookie(paid.token) });
}
