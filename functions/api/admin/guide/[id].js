// Revoke or restore one buyer's access, edit the note, or delete an unpaid checkout.
import { json, error, readJson } from '../../../_lib/http.js';
import { newToken, accessUrl } from '../../../_lib/guide.js';
import { deliverAccess } from '../../../_lib/deliver.js';

const COLS = 'id, order_id, payment_id, name, email, phone, amount, status, source, token, note, created_at, paid_at, lang, email_sent_at, whatsapp_sent_at, delivery_error';

export async function onRequestPut({ params, request, env }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) return error('Not found', 404);
  const b = (await readJson(request)) || {};
  const row = await env.DB.prepare('SELECT id, status, token FROM guide_orders WHERE id = ?').bind(id).first();
  if (!row) return error('Not found', 404);
  if (b.action === 'revoke' && row.status === 'paid') {
    await env.DB.prepare("UPDATE guide_orders SET status = 'revoked' WHERE id = ?").bind(id).run();
  } else if (b.action === 'restore' && row.status === 'revoked') {
    // A fresh link, so a link that was shared around stops working.
    await env.DB.prepare("UPDATE guide_orders SET status = 'paid', token = ? WHERE id = ?").bind(newToken(), id).run();
  } else if (b.action === 'unlock' && row.status === 'created') {
    await env.DB.prepare("UPDATE guide_orders SET status = 'paid', token = ?, paid_at = datetime('now'), note = trim(note || ' Unlocked by hand') WHERE id = ?").bind(newToken(), id).run();
  } else if (b.action === 'resend' && row.status === 'paid') {
    // handled below, after the row is re-read
  } else if (typeof b.note === 'string') {
    await env.DB.prepare('UPDATE guide_orders SET note = ? WHERE id = ?').bind(b.note.slice(0, 500), id).run();
  } else return error('Nothing to update');
  const origin = new URL(request.url).origin;
  const sent = ['resend', 'unlock', 'restore'].includes(b.action) ? await deliverAccess(env, id, origin) : null;
  const item = await env.DB.prepare(`SELECT ${COLS} FROM guide_orders WHERE id = ?`).bind(id).first();
  return json({ sent, item: { ...item, access_url: item.token && item.status === 'paid' ? accessUrl(new URL(request.url).origin, item.token) : '', token: undefined } });
}

export async function onRequestDelete({ params, env }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) return error('Not found', 404);
  const r = await env.DB.prepare("DELETE FROM guide_orders WHERE id = ? AND status != 'paid'").bind(id).run();
  return r.meta.changes ? json({ ok: true }) : error('Revoke access before deleting a paid buyer.', 400);
}
