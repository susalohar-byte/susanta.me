// Fills static pages with live content from /admin (D1) before they reach the visitor.
import { getSettings, listRows } from './_lib/db.js';
import { titleHtml, projectsHtml, reviewsHtml, postsHtml, plansHtml, faqsHtml, servicesHtml, homeVideosHtml, ratingCardHtml, faqSchemaJson, markLang, isBengali, guideReelsHtml } from './_lib/templates.js';
import { SITE } from './_lib/layout.js';

const SAFE_URL = /^(\/(?!\/)|https:\/\/)[^\s"'<>]*$/;

// Security headers on every response, and sensible caching for static files.
const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
};
function finish(response, path) {
  const res = new Response(response.body, response);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
  const type = res.headers.get('content-type') || '';
  if (res.ok && path.startsWith('/assets/')) res.headers.set('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
  if (path.startsWith('/guide/') || path.startsWith('/api/guide/')) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  else if (res.ok && /^\/(styles\.css|script\.js|site\.webmanifest)$/.test(path)) res.headers.set('Cache-Control', 'public, max-age=600, stale-while-revalidate=3600');
  if (type.includes('text/html')) res.headers.delete('Access-Control-Allow-Origin');
  return res;
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  // One URL per page: /services/x/ and /services/x.html (same for blog) redirect to /services/x.
  const dup = url.pathname.match(/^\/(services|blog)\/([a-z0-9-]+)(?:\/|\.html)$/);
  if (dup) return Response.redirect(`${url.origin}/${dup[1]}/${dup[2]}${url.search}`, 301);
  // Copy links inside the guide PDFs point to /claude-video-creation-guide-k7x2p9/read-xx.html#p-N:
  // send them to the locked reader (the #p-N part is kept by the browser). Non-buyers land on sign-in.
  const pdfLink = url.pathname.match(/^\/claude-video-(?:creation|editing)-guide-[a-z0-9]+\/read-(en|bn|hi)(?:\.html)?$/);
  if (pdfLink) return Response.redirect(`${url.origin}/guide/read?lang=${pdfLink[1]}`, 302);
  // The Video Guide moved from /claude-video-editing to /claude-video-creation.
  if (/^\/claude-video-editing(?:\/|\.html)?$/.test(url.pathname)) return Response.redirect(`${url.origin}/claude-video-creation${url.search}`, 301);
  if (url.pathname === '/favicon.ico') return Response.redirect(`${url.origin}/assets/images/favicon-32.png`, 301);
  return finish(await handle(context, url), url.pathname);
}

async function handle({ request, env, next }, url) {
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin') || url.pathname.startsWith('/media/') || url.pathname.startsWith('/guide/')) return next();

  const response = await next();
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html') || !env.DB) return response;

  let settingsPromise;
  const settings = () => (settingsPromise ??= getSettings(env).catch(() => ({})));
  const lists = {};
  const list = (table, opts) => (lists[table] ??= listRows(env, table, { publishedOnly: true, ...opts }).catch(() => null));

  const setAttr = (attr, key, valid = (v) => SAFE_URL.test(v)) => ({
    async element(el) {
      const v = (await settings())[el.getAttribute(key)];
      if (v && valid(v)) el.setAttribute(attr, v);
    },
  });

  const rewriter = new HTMLRewriter()
    .on('[data-cms-img]', setAttr('src', 'data-cms-img'))
    .on('link[data-cms-favicon]', {
      async element(el) {
        const v = (await settings()).favicon;
        if (v && SAFE_URL.test(v)) el.setAttribute('href', v);
      },
    })
    .on('link[data-cms-preload]', {
      async element(el) {
        const v = (await settings()).hero_image;
        if (v && SAFE_URL.test(v)) el.setAttribute('href', v);
      },
    })
    .on('meta[data-cms-og]', {
      async element(el) {
        // Only swap the site-wide default; pages with their own share image keep it.
        if (!(el.getAttribute('content') || '').endsWith('/assets/images/og-hero.jpg')) return;
        const v = (await settings()).og_image;
        if (v && SAFE_URL.test(v)) el.setAttribute('content', v.startsWith('/') ? SITE + v : v);
      },
    })
    .on('[data-cms-text]', {
      async element(el) {
        const v = (await settings())[el.getAttribute('data-cms-text')];
        if (!v) return;
        el.setInnerContent(v);
        if (isBengali(v)) el.setAttribute('lang', 'bn');
        else if (el.getAttribute('lang') === 'bn') el.removeAttribute('lang');
      },
    })
    .on('[data-cms-title]', {
      async element(el) {
        const v = (await settings())[el.getAttribute('data-cms-title')];
        if (v) el.setInnerContent(markLang(titleHtml(v)), { html: true });
      },
    })
    .on('[data-cms-href]', {
      async element(el) {
        const s = await settings();
        const kind = el.getAttribute('data-cms-href');
        if (kind === 'email' && s.email && /^[^\s@"<>]+@[^\s@"<>]+$/.test(s.email)) el.setAttribute('href', `mailto:${s.email}`);
        if (kind === 'phone') {
          let d = String(s.phone_display || s.whatsapp || '').replace(/\D/g, '');
          if (d.length === 10) d = `91${d}`;
          if (d.length >= 8) el.setAttribute('href', `tel:+${d}`);
        }
      },
    })
    .on('[data-cms-wa-text]', {
      async element(el) {
        const d = String((await settings()).whatsapp || '');
        if (!/^\d{8,15}$/.test(d)) return;
        el.setInnerContent(d.length === 12 && d.startsWith('91') ? `+91 ${d.slice(2, 7)} ${d.slice(7)}` : `+${d}`);
      },
    })
    .on('[data-cms-social]', {
      async element(el) {
        const v = (await settings())[el.getAttribute('data-cms-social')];
        if (v && /^https:\/\//.test(v)) {
          el.setAttribute('href', v);
          el.removeAttribute('hidden');
        }
      },
    })
    .on('a[href*="wa.me/"]', {
      async element(el) {
        const n = (await settings()).whatsapp;
        if (n && /^\d{8,15}$/.test(n)) el.setAttribute('href', el.getAttribute('href').replace(/wa\.me\/\d+/, `wa.me/${n}`));
      },
    })
    .on('script[data-cms-sameas]', {
      // Social profiles from /admin → sameAs on the business and founder, so AI and search link them to this site.
      async element(el) {
        const s = await settings();
        const ok = (v) => v && /^https:\/\/[^\s"'<>]+$/.test(v);
        const links = ['instagram', 'facebook', 'linkedin', 'youtube', 'gbp_url'].map((k) => s[k]).filter(ok);
        if (!links.length) return el.remove();
        const graph = [{ '@id': `${SITE}/#business`, sameAs: links, ...(ok(s.gbp_url) ? { hasMap: s.gbp_url } : {}) }];
        if (s.linkedin && links.includes(s.linkedin)) graph.push({ '@id': `${SITE}/#sushanta`, sameAs: [s.linkedin] });
        el.setInnerContent(JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c'), { html: true });
      },
    })
    .on('script[data-cms-faq-schema]', {
      async element(el) {
        const rows = await list('faqs');
        if (rows) el.setInnerContent(faqSchemaJson(rows, el.getAttribute('data-cms-faq-schema')), { html: true });
      },
    })
    // Review areas follow the live reviews in /admin: shown when any are published, hidden when none.
    .on('[data-cms-section="reviews"]', {
      async element(el) {
        const rows = await list('reviews');
        if (!rows) return;
        if (rows.length) el.removeAttribute('hidden'); else el.setAttribute('hidden', '');
      },
    })
    .on('[data-cms-rating]', {
      async element(el) {
        const rows = await list('reviews');
        if (!rows) return;
        if (rows.length) { el.setInnerContent(ratingCardHtml(rows), { html: true }); el.removeAttribute('hidden'); } else el.setAttribute('hidden', '');
      },
    })
    .on('meta[name="robots"]', {
      async element(el) {
        if (url.pathname !== '/reviews') return;
        const rows = await list('reviews');
        if (rows && !rows.length) el.setAttribute('content', 'noindex, follow');
      },
    })
    .on('[data-cms-reels]', {
      async element(el) {
        const v = (await settings()).guide_reels;
        const html = v ? guideReelsHtml(v) : '';
        if (html) el.setInnerContent(html, { html: true });
      },
    })
    .on('[data-cms-list]', {
      async element(el) {
        const kind = el.getAttribute('data-cms-list');
        const variant = el.getAttribute('data-variant') || '';
        const limit = Number(el.getAttribute('data-limit')) || undefined;
        let html = null;
        if (kind === 'projects') {
          const rows = await list('projects');
          if (rows) html = projectsHtml(limit ? rows.slice(0, limit) : rows, variant);
        } else if (kind === 'reviews') {
          const rows = await list('reviews');
          if (rows) html = reviewsHtml(limit ? rows.slice(0, limit) : rows);
          if (rows && variant === 'marquee') html += html.replaceAll('class="review reveal"', 'class="review" aria-hidden="true"');
        } else if (kind === 'posts') {
          const rows = await list('posts');
          if (rows) html = postsHtml(rows, variant);
        } else if (kind === 'plans') {
          const rows = await list('plans');
          if (rows) html = plansHtml(rows, variant);
        } else if (kind === 'services') {
          const rows = await list('services');
          if (rows) html = servicesHtml(rows, variant);
        } else if (kind === 'videos') {
          const rows = await list('services');
          if (rows) html = homeVideosHtml((rows.find((s) => s.slug === (variant || 'ai-video')) || {}).videos);
        } else if (kind === 'faqs') {
          const rows = await list('faqs');
          if (rows) html = faqsHtml(rows, variant);
        }
        if (html !== null) el.setInnerContent(markLang(html), { html: true });
      },
    });

  return rewriter.transform(response);
}
