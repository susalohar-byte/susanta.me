// "Already bought?" The buyer enters the WhatsApp/mobile number (or email) they paid with.
// If it is on the access list (/admin → Guide buyers), the guide opens on this device straight away.
// If "Require a one-time code" is switched on in admin, a 6-digit code goes to their email or WhatsApp first.
import { json, error, readJson } from '../../../_lib/http.js';
import { clean, validEmail, hmacHex, hashIp, sameOrigin, accessCookie } from '../../../_lib/guide.js';
import { channels, waNumber, sendCode } from '../../../_lib/deliver.js';

const mask = (ch, t) => (ch === 'email' ? t.replace(/^(.{2}).*(@.*)$/, (m, a, b) => `${a}•••${b}`) : `+${t.slice(0, 2)} ••••• ${t.slice(-4)}`);

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return error('Cross-origin request blocked', 403);
  if (!env.DB) return error('Not available', 503);
  const b = (await readJson(request)) || {};
  const raw = clean(b.id, 160);
  const lang = ['en', 'bn', 'hi'].includes(b.lang) ? b.lang : 'en';
  const isEmail = raw.includes('@');
  const digits = raw.replace(/\D/g, '');
  if (isEmail ? !validEmail(raw) : digits.length < 10) return error('Enter the email or mobile number you used when paying.', 400);


  // Slow down guessing: at most 10 tries per device/network every 15 minutes.
  const ipHash = await hashIp(request, env.SESSION_SECRET || 'guide');
  const tries = await env.DB.prepare("SELECT COUNT(*) AS n FROM guide_attempts WHERE ip_hash = ? AND created_at > datetime('now', '-15 minutes')").bind(ipHash).first();
  if ((tries?.n || 0) >= 10) return error('Too many tries. Please wait 15 minutes, or message me on WhatsApp.', 429);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO guide_attempts (ip_hash) VALUES (?)').bind(ipHash),
    env.DB.prepare("DELETE FROM guide_attempts WHERE created_at < datetime('now', '-1 day')"),
  ]);

  const order = isEmail
    ? await env.DB.prepare("SELECT id, email, phone, lang, token FROM guide_orders WHERE status = 'paid' AND lower(email) = ? ORDER BY paid_at DESC LIMIT 1").bind(raw.toLowerCase()).first()
    : await env.DB.prepare("SELECT id, email, phone, lang, token FROM guide_orders WHERE status = 'paid' AND replace(replace(replace(replace(replace(phone, ' ', ''), '-', ''), '+', ''), '(', ''), ')', '') LIKE ? ORDER BY paid_at DESC LIMIT 1")
      .bind(`%${digits.slice(-10)}`).first();
  if (!order) return json({ error: 'This number isn’t on the buyers list. Use the number you paid with, or message me on WhatsApp.', notFound: true }, 404);

  // Default: the number (or email) alone opens the guide.
  const req = await env.DB.prepare("SELECT value FROM settings WHERE key = 'guide_require_code'").first();
  if (req?.value !== '1' && order.token) return json({ ok: true, direct: true, read_url: '/guide/read' }, 200, { 'set-cookie': accessCookie(order.token) });

  // Pick where to send: the channel the buyer typed, or the other one if that isn't switched on.
  const on = channels(env);
  const wa = waNumber(order.phone);
  let channel = isEmail ? 'email' : 'whatsapp';
  if (channel === 'email' && !on.email && on.whatsapp && wa) channel = 'whatsapp';
  if (channel === 'whatsapp' && (!on.whatsapp || !wa) && on.email && order.email) channel = 'email';
  if ((channel === 'email' && (!on.email || !order.email)) || (channel === 'whatsapp' && (!on.whatsapp || !wa)))
    return json({ error: 'Sign-in codes aren’t switched on yet. Message me on WhatsApp and I’ll send your link.', fallback: 'whatsapp' }, 503);
  const target = channel === 'email' ? order.email.toLowerCase() : wa;

  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM guide_codes WHERE target = ? AND created_at > datetime('now', '-15 minutes')").bind(target).first();
  if ((recent?.n || 0) >= 3) return error('Too many codes requested. Please wait 15 minutes and try again.', 429);

  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  const codeHash = await hmacHex(env.SESSION_SECRET || 'guide', `${target}:${code}`);
  const ins = await env.DB.prepare("INSERT INTO guide_codes (order_id, target, channel, code_hash, expires_at) VALUES (?, ?, ?, ?, datetime('now', '+10 minutes'))")
    .bind(order.id, target, channel, codeHash).run();
  try { await sendCode(env, channel, target, code, lang || order.lang); }
  catch {
    // A code that never arrived shouldn't count against the buyer's limit.
    await env.DB.prepare('DELETE FROM guide_codes WHERE id = ?').bind(ins.meta.last_row_id).run();
    return error('The code could not be sent right now. Please try again, or message me on WhatsApp.', 502);
  }
  return json({ ok: true, channel, sentTo: mask(channel, target), key: target });
}
