// Tells the landing page whether this browser already has access (the cookie itself is HttpOnly).
import { json } from '../../_lib/http.js';
import { buyer } from '../../_lib/guide.js';

export async function onRequestGet({ request, env }) {
  const b = await buyer(request, env);
  return json({ access: !!b, name: b?.name || '' });
}
