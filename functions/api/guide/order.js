// Starts a Razorpay checkout for the guide: creates an order and remembers the buyer's details.
import { json, error, readJson } from '../../_lib/http.js';
import { GUIDE, clean, validEmail, hashIp, sameOrigin } from '../../_lib/guide.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return error('Cross-origin request blocked', 403);
  if (!env.DB) return error('Not available', 503);
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return json({ error: 'Online payment is not switched on yet.', fallback: 'whatsapp' }, 503);
  const body = await readJson(request);
  if (!body) return error('Invalid request');
  if (body.website) return error('Invalid request');
  const name = clean(body.name, 120);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 30);
  const lang = ['en', 'bn', 'hi'].includes(body.lang) ? body.lang : 'en';
  if (!name || !validEmail(email) || phone.replace(/\D/g, '').length < 10) return error('Please enter your name, a valid email and your WhatsApp number.');

  const ipHash = await hashIp(request, env.SESSION_SECRET || 'guide');
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM guide_orders WHERE ip_hash = ? AND created_at > datetime('now', '-10 minutes')").bind(ipHash).first();
  if ((recent?.n || 0) >= 8) return error('Too many attempts. Please try again in a few minutes.', 429);

  const amount = GUIDE.price * 100;
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}` },
    body: JSON.stringify({ amount, currency: GUIDE.currency, receipt: `guide-${Date.now()}`, notes: { product: 'claude-video-guide', email, phone } }),
  });
  const order = await res.json().catch(() => ({}));
  if (!res.ok || !order.id) return error('Payment could not be started. Please try again or use WhatsApp.', 502);

  await env.DB.prepare('INSERT INTO guide_orders (order_id, name, email, phone, amount, ip_hash, lang) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(order.id, name, email, phone, amount, ipHash, lang).run();
  return json({ key: env.RAZORPAY_KEY_ID, order_id: order.id, amount, currency: GUIDE.currency, name, email, phone, product: GUIDE.name });
}
