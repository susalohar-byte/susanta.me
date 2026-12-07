// Paid guide: "Make Viral Videos with Claude". Shared helpers for checkout, unlocking and serving files.
// Secrets (Cloudflare dashboard → Pages → susanta-me → Settings → Variables and secrets):
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET   – from Razorpay Dashboard → Account & Settings → API keys
//   RAZORPAY_WEBHOOK_SECRET (optional)     – for the webhook at /api/guide/webhook (event: order.paid)
export const GUIDE = {
  price: 499, // rupees
  currency: 'INR',
  langs: ['en', 'bn', 'hi'],
  name: 'Make Viral Videos with Claude',
};
export const ACCESS_COOKIE = 'sd_guide';
const YEAR = 365 * 86400;
const enc = new TextEncoder();

export const accessCookie = (token) => `${ACCESS_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${YEAR}`;
export const newToken = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const validToken = (t) => typeof t === 'string' && /^[a-f0-9]{48}$/.test(t);
export const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const accessUrl = (origin, token) => `${origin}/guide/access/${token}`;

export function readToken(request) {
  const cookie = request.headers.get('cookie') || '';
  const t = cookie.split(/;\s*/).find((c) => c.startsWith(`${ACCESS_COOKIE}=`))?.slice(ACCESS_COOKIE.length + 1);
  return validToken(t) ? t : null;
}

// The paid order behind this browser's access cookie, or null.
export async function buyer(request, env) {
  const t = readToken(request);
  if (!t || !env.DB) return null;
  return env.DB.prepare("SELECT id, name, email FROM guide_orders WHERE token = ? AND status = 'paid'").bind(t).first();
}

export async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  return [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Mark an order paid (idempotent). Returns { token, id, fresh } — fresh is true only for the call that unlocked it.
export async function markPaid(env, orderId, paymentId) {
  const row = await env.DB.prepare('SELECT id, status, token FROM guide_orders WHERE order_id = ?').bind(orderId).first();
  if (!row || row.status === 'revoked') return null;
  if (row.status === 'paid' && row.token) return { token: row.token, id: row.id, fresh: false };
  const r = await env.DB.prepare("UPDATE guide_orders SET status = 'paid', payment_id = ?, token = ?, paid_at = datetime('now') WHERE id = ? AND status = 'created'")
    .bind(paymentId || null, newToken(), row.id).run();
  const after = await env.DB.prepare('SELECT token FROM guide_orders WHERE id = ?').bind(row.id).first();
  return after?.token ? { token: after.token, id: row.id, fresh: !!r.meta?.changes } : null;
}

export async function hashIp(request, salt) {
  const ip = request.headers.get('x-sd-client-ip') || request.headers.get('cf-connecting-ip') || 'local';
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(`${salt}:${ip}`)));
  return [...d.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const sameOrigin = (request) => {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
};
