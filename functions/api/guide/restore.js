// "Already bought?" Unlocks this browser again with the email used at checkout and the Razorpay payment ID
// (it starts with pay_ and is in the receipt email Razorpay sends after paying).
import { json, error, readJson } from '../../_lib/http.js';
import { clean, accessCookie, accessUrl, sameOrigin } from '../../_lib/guide.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return error('Cross-origin request blocked', 403);
  if (!env.DB) return error('Not available', 503);
  const b = (await readJson(request)) || {};
  const email = clean(b.email, 160).toLowerCase();
  const paymentId = clean(b.payment_id, 40);
  if (!email || !/^pay_[A-Za-z0-9]{6,}$/.test(paymentId)) return error('Enter your email and the payment ID from your Razorpay receipt (it starts with pay_).');
  const row = await env.DB.prepare("SELECT token FROM guide_orders WHERE lower(email) = ? AND payment_id = ? AND status = 'paid'").bind(email, paymentId).first();
  if (!row?.token) return error('No purchase found with these details. Message me on WhatsApp and I’ll help.', 404);
  return json({ ok: true, access_url: accessUrl(new URL(request.url).origin, row.token), read_url: '/guide/read' }, 200, { 'set-cookie': accessCookie(row.token) });
}
