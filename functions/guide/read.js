// The locked main content page. Buyers only; everyone else goes to the sign-in box on the landing page.
import { buyer, GUIDE } from '../_lib/guide.js';
import { isAuthed } from '../_lib/http.js';
import { channels } from '../_lib/deliver.js';

const WELCOME = {
  en: (n, sent) => `✓ Payment received${n ? `, ${n}` : ''}! Your guide is unlocked.${sent ? ' Your personal link is also on its way to your email and WhatsApp, so you can open it on any device.' : ' To open it on another device, sign in with the email you paid with.'}`,
  bn: (n, sent) => `✓ পেমেন্ট হয়ে গেছে${n ? `, ${n}` : ''}! আপনার গাইড আনলক।${sent ? ' আপনার পার্সোনাল লিংক ইমেইল আর WhatsApp-এও যাচ্ছে, যেকোনো ডিভাইসে খুলতে পারবেন।' : ' অন্য ডিভাইসে খুলতে পেমেন্টের ইমেইল দিয়ে সাইন ইন করুন।'}`,
  hi: (n, sent) => `✓ भुगतान हो गया${n ? `, ${n}` : ''}! आपकी गाइड अनलॉक है।${sent ? ' आपका पर्सनल लिंक ईमेल और WhatsApp पर भी आ रहा है, किसी भी डिवाइस पर खोल सकते हैं।' : ' दूसरे डिवाइस पर खोलने के लिए भुगतान वाले ईमेल से साइन इन करें।'}`,
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  // A logged-in admin can preview the page too.
  const who = (await buyer(request, env)) || ((await isAuthed(request, env)) ? { name: '' } : null);
  if (!who) return Response.redirect(`${url.origin}/claude-video-creation?locked=1#open`, 302);
  const lang = GUIDE.langs.includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'en';
  // Fall back to English if a language hasn't been uploaded.
  const html = env.MEDIA_KV ? (await env.MEDIA_KV.get(`guide:read-${lang}`)) || (await env.MEDIA_KV.get('guide:read-en')) : null;
  if (!html) return new Response('The guide is being updated. Please try again in a few minutes.', { status: 503 });
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' };
  let res = new Response(html, { headers });
  if (url.searchParams.get('welcome')) {
    const first = esc(String(who.name || '').split(/\s+/)[0]).slice(0, 40);
    const banner = `<div role="status" style="position:relative;z-index:50;margin:0;padding:14px 18px;background:#A3E635;color:#0F172A;font:600 15px/1.5 Inter,system-ui,sans-serif;text-align:center">${WELCOME[lang](first, channels(env).email || channels(env).whatsapp)}</div>`;
    res = new HTMLRewriter().on('body', { element(el) { el.prepend(banner, { html: true }); } }).transform(res);
  }
  return res;
}
