// Sends a buyer their personal guide link by email (Resend) and WhatsApp (Meta WhatsApp Cloud API).
// Each channel switches on when its secrets are set (Cloudflare → Pages → susanta-me → Settings → Variables and secrets):
//   Email:    RESEND_API_KEY, optional GUIDE_EMAIL_FROM (default "Sushanta Digital <guide@susanta.me>")
//   WhatsApp: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, optional WHATSAPP_TEMPLATE (default "guide_access")
//             and WHATSAPP_TEMPLATE_LANG (default "en"). The template's body takes {{1}} = name, {{2}} = link.
import { GUIDE } from './guide.js';

const SITE = 'https://susanta.me';
export const linkBase = (origin) => (!origin || /\.pages\.dev$|localhost|127\.0\.0\.1/.test(new URL(origin).hostname) ? origin || SITE : SITE);
export const channels = (env) => ({ email: !!env.RESEND_API_KEY, whatsapp: !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID) });

export function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  return d.length >= 11 && d.length <= 15 ? d : '';
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const COPY = {
  en: { subject: 'Your guide: Make Viral Videos with Claude', hi: (n) => `Hi ${n},`, thanks: 'Thank you for buying <b>Make Viral Videos with Claude</b>. Your guide is ready.',
    btn: 'Open my guide', what: 'Read it online with one-click copy, and download the English, Bangla and Hindi PDFs.', keep: 'This link is just for you. It unlocks the guide on any phone or laptop, so please don’t share it.', help: 'Questions? Reply to this email or message me on WhatsApp: +91 95477 71118.' },
  bn: { subject: 'আপনার গাইড: Claude দিয়ে বানান ভাইরাল ভিডিও', hi: (n) => `নমস্কার ${n},`, thanks: '<b>Make Viral Videos with Claude</b> কেনার জন্য ধন্যবাদ। আপনার গাইড রেডি।',
    btn: 'আমার গাইড খুলুন', what: 'এক ক্লিকে কপিসহ অনলাইনে পড়ুন, আর ইংরেজি, বাংলা ও হিন্দি PDF ডাউনলোড করুন।', keep: 'এই লিংকটা শুধু আপনার জন্য। যেকোনো ফোন বা ল্যাপটপে গাইড খুলে দেয়, তাই কাউকে শেয়ার করবেন না।', help: 'কোনো প্রশ্ন? এই ইমেইলের রিপ্লাই দিন বা WhatsApp করুন: +91 95477 71118।' },
  hi: { subject: 'आपकी गाइड: Claude से बनाएँ वायरल वीडियो', hi: (n) => `नमस्ते ${n},`, thanks: '<b>Make Viral Videos with Claude</b> खरीदने के लिए धन्यवाद। आपकी गाइड तैयार है।',
    btn: 'मेरी गाइड खोलें', what: 'एक-क्लिक कॉपी के साथ ऑनलाइन पढ़ें, और अंग्रेज़ी, बांग्ला व हिंदी PDF डाउनलोड करें।', keep: 'यह लिंक सिर्फ़ आपके लिए है। यह किसी भी फ़ोन या लैपटॉप पर गाइड खोल देता है, इसलिए इसे शेयर न करें।', help: 'कोई सवाल? इस ईमेल का जवाब दें या WhatsApp करें: +91 95477 71118।' },
};

function emailHtml(c, name, link) {
  return `<!doctype html><html><body style="margin:0;background:#F1F5F9;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0F172A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:18px;overflow:hidden">
<tr><td style="background:#0E1526;padding:22px 28px;color:#fff;font-weight:800;font-size:18px">Sushanta <span style="color:#A3E635">Digital</span></td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 12px;font-size:16px">${esc(c.hi(name))}</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.6">${c.thanks}</p>
<p style="margin:0 0 22px"><a href="${esc(link)}" style="display:inline-block;background:#A3E635;color:#0F172A;font-weight:800;text-decoration:none;padding:14px 26px;border-radius:999px">${c.btn} &rarr;</a></p>
<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#334155">${c.what}</p>
<p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#64748B;word-break:break-all">${esc(link)}</p>
<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#334155">${c.keep}</p>
<p style="margin:0;font-size:14px;line-height:1.6;color:#334155">${c.help}</p>
</td></tr></table></td></tr></table></body></html>`;
}

async function sendEmail(env, o, link) {
  const c = COPY[o.lang] || COPY.en;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.GUIDE_EMAIL_FROM || 'Sushanta Digital <guide@susanta.me>',
      to: [o.email],
      reply_to: env.GUIDE_EMAIL_REPLY_TO || undefined,
      subject: c.subject,
      html: emailHtml(c, o.name || 'there', link),
      text: `${c.hi(o.name || 'there')}\n\n${c.thanks.replace(/<[^>]+>/g, '')}\n\n${c.btn}: ${link}\n\n${c.what}\n${c.keep}\n\n${c.help}`,
    }),
  });
  if (!res.ok) throw new Error(`email ${res.status}: ${(await res.text()).slice(0, 160)}`);
}

async function sendWhatsApp(env, o, link) {
  const to = waNumber(o.phone);
  if (!to) throw new Error('whatsapp: no valid number');
  const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to, type: 'template',
      template: { name: env.WHATSAPP_TEMPLATE || 'guide_access', language: { code: env.WHATSAPP_TEMPLATE_LANG || 'en' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: (o.name || 'there').slice(0, 60) }, { type: 'text', text: link }] }] },
    }),
  });
  if (!res.ok) throw new Error(`whatsapp ${res.status}: ${(await res.text()).slice(0, 160)}`);
}

// One-time sign-in codes. WhatsApp uses an Authentication template (default name "guide_code",
// override with WHATSAPP_OTP_TEMPLATE) whose body is "{{1}} is your verification code." with a copy-code button.
const CODE_COPY = {
  en: { subject: (c) => `${c} is your guide sign-in code`, line: 'Your code to open <b>Make Viral Videos with Claude</b>:', note: 'It works for 10 minutes. If you didn’t ask for it, you can ignore this email.' },
  bn: { subject: (c) => `${c} আপনার গাইড খোলার কোড`, line: '<b>Make Viral Videos with Claude</b> খোলার কোড:', note: 'কোডটা ১০ মিনিট কাজ করবে। আপনি না চেয়ে থাকলে এই ইমেইল উপেক্ষা করুন।' },
  hi: { subject: (c) => `${c} आपकी गाइड खोलने का कोड है`, line: '<b>Make Viral Videos with Claude</b> खोलने का कोड:', note: 'कोड 10 मिनट तक काम करेगा। अगर आपने नहीं माँगा, तो इस ईमेल को अनदेखा करें।' },
};
export async function sendCode(env, channel, target, code, lang = 'en') {
  if (channel === 'email') {
    const c = CODE_COPY[lang] || CODE_COPY.en;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.GUIDE_EMAIL_FROM || 'Sushanta Digital <guide@susanta.me>', to: [target], subject: c.subject(code),
        html: `<div style="font-family:Inter,Arial,sans-serif;color:#0F172A;max-width:480px;margin:auto;padding:24px"><p style="font-size:16px">${c.line}</p><p style="font-size:34px;font-weight:800;letter-spacing:6px;margin:18px 0">${code}</p><p style="font-size:14px;color:#64748B">${c.note}</p><p style="font-size:14px;color:#64748B">Sushanta Digital · susanta.me</p></div>`,
        text: `${c.line.replace(/<[^>]+>/g, '')} ${code}\n${c.note}`,
      }),
    });
    if (!res.ok) throw new Error(`email ${res.status}`);
    return;
  }
  const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: target, type: 'template',
      template: { name: env.WHATSAPP_OTP_TEMPLATE || 'guide_code', language: { code: env.WHATSAPP_TEMPLATE_LANG || 'en' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: code }] },
          { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] }] },
    }),
  });
  if (!res.ok) throw new Error(`whatsapp ${res.status}`);
}

// Sends whatever is switched on and records the result on the order. Never throws.
export async function deliverAccess(env, id, origin) {
  const o = await env.DB.prepare("SELECT id, name, email, phone, token, lang, status FROM guide_orders WHERE id = ?").bind(id).first();
  if (!o || o.status !== 'paid' || !o.token) return { email: false, whatsapp: false };
  const link = `${linkBase(origin)}/guide/access/${o.token}`;
  const on = channels(env);
  const out = { email: false, whatsapp: false };
  const errors = [];
  if (on.email && o.email) { try { await sendEmail(env, o, link); out.email = true; } catch (e) { errors.push(e.message); } }
  if (on.whatsapp && o.phone) { try { await sendWhatsApp(env, o, link); out.whatsapp = true; } catch (e) { errors.push(e.message); } }
  await env.DB.prepare(`UPDATE guide_orders SET
      email_sent_at = CASE WHEN ? THEN datetime('now') ELSE email_sent_at END,
      whatsapp_sent_at = CASE WHEN ? THEN datetime('now') ELSE whatsapp_sent_at END,
      delivery_error = ? WHERE id = ?`).bind(out.email ? 1 : 0, out.whatsapp ? 1 : 0, errors.join(' | ').slice(0, 500), id).run();
  return { ...out, errors };
}
export { GUIDE };
