// Called by the checkout after a successful payment. Checks Razorpay's signature, unlocks the guide
// for this browser and returns the buyer's personal access link.
import { json, error, readJson, safeEqual } from '../../_lib/http.js';
import { hmacHex, markPaid, accessCookie, accessUrl, sameOrigin } from '../../_lib/guide.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return error('Cross-origin request blocked', 403);
  if (!env.DB || !env.RAZORPAY_KEY_SECRET) return error('Not available', 503);
  const b = (await readJson(request)) || {};
  const orderId = String(b.razorpay_order_id || '');
  const paymentId = String(b.razorpay_payment_id || '');
  const sig = String(b.razorpay_signature || '');
  if (!/^order_[A-Za-z0-9]+$/.test(orderId) || !/^pay_[A-Za-z0-9]+$/.test(paymentId) || !/^[a-f0-9]{64}$/.test(sig)) return error('Invalid payment details');
  const expected = await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`);
  if (!(await safeEqual(expected, sig))) return error('Payment could not be verified. If money was taken, message me on WhatsApp.', 400);
  const token = await markPaid(env, orderId, paymentId);
  if (!token) return error('Order not found. If money was taken, message me on WhatsApp.', 404);
  const origin = new URL(request.url).origin;
  return json({ ok: true, access_url: accessUrl(origin, token), read_url: '/guide/read' }, 200, { 'set-cookie': accessCookie(token) });
}
