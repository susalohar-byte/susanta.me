// Builds the static pages in /public from the shared layout + content.json.
// Run: node scripts/build.mjs
// Lists marked data-cms-list (projects, reviews, posts) are re-filled live from /admin at request time.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { page, head, header, form, TAIL, waIcon, waLink, SITE } from '../functions/_lib/layout.js';
import { esc, slugify, titleHtml, projectsHtml, reviewsHtml, postsHtml, plansHtml, faqsHtml, faqSchemaJson, servicesHtml, homeVideosHtml, ratingCardHtml } from '../functions/_lib/templates.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const C = JSON.parse(readFileSync(join(root, 'scripts/content.json'), 'utf8'));
const S = C.settings;
const out = (file, html) => writeFileSync(join(root, 'public', file), html);
const strip = (s) => String(s).replace(/<[^>]+>/g, '');

/* ---------- small building blocks ---------- */
const mark = (t) => `<span class="mark">${t}</span>`;
const secHead = ({ eyebrow, title, lead, center = false, extra = '' }) => `
        <div class="sec-head${center ? ' sec-head--center' : ''} reveal">
          <div><span class="eyebrow">${eyebrow}</span><h2 class="h-section">${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}</div>${extra}
        </div>`;
const sticker = (t, cls = '') => `<span class="stk ${cls}">${t}</span>`;
const stamp = (text, cls = '') => `<span class="stamp ${cls}" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="stampPath" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"/></defs><text><textPath href="#stampPath">${text}</textPath></text></svg><b>✦</b></span>`;
const doodle = (t) => `<span class="doodle">${t}<img src="/assets/doodles/arrow-services.svg" alt="" width="28" height="32"></span>`;
// Visible breadcrumbs removed by request; BreadcrumbList structured data is still added in head().
const crumbs = () => '';
const faqLd = (variant) => `\n    <script type="application/ld+json" data-cms-faq-schema="${variant}">${faqSchemaJson(C.faqs.filter((f) => f.published), variant)}</script>`;
const ctaBand = (title, sub, btn = 'Book a Free 15-Min Call', msg = "Hi Sushanta! I'd like to book a free 15-minute call.") => `
    <section class="section section--flush-top">
      <div class="container">
        <div class="cta-band reveal-scale">
          <div><h2>${title}</h2><p>${sub}</p></div>
          <div class="cta-band__actions">
            <a href="${waLink(msg)}" target="_blank" rel="noopener noreferrer" class="btn btn--dark">${waIcon(18)} ${btn} <span class="arr">&rarr;</span></a>
            <span class="doodle">Replies in ~15 minutes :)</span>
          </div>
        </div>
      </div>
    </section>
`;
const stats = () => `
        <div class="stats reveal">
          ${[1, 2, 3, 4].map((n) => `<div class="stat"><strong data-count data-cms-text="stat_${n}_value">${esc(S[`stat_${n}_value`])}</strong><span data-cms-text="stat_${n}_label">${esc(S[`stat_${n}_label`])}</span></div>`).join('')}
        </div>`;
const toast = (title, sub) => `<div class="toast"><div class="toast__icon">${waIcon(20, '#128C7E')}</div><div><b>${title}</b><span>${sub}</span></div></div>`;
const PLANS = () => C.plans.filter((p) => p.published);
const proof = `
            <div class="hero__proof">
              <div class="hero__proof-text"><strong>📍 Based in Manbazar, Purulia</strong>Talk in Bengali, Hindi or English · replies in about 15 minutes</div>
            </div>`;
const list = (kind, html, variant = '', cls = '', limit) =>
  `<div class="${cls}" data-cms-list="${kind}"${variant ? ` data-variant="${variant}"` : ''}${limit ? ` data-limit="${limit}"` : ''}>${html}</div>`;
const published = (rows) => rows.filter((r) => r.published);

/* =========================================================
   HOME — full-bleed animated landing page
   ========================================================= */
function home() {
  const mq = ['Lead Generation', 'WhatsApp Automation', 'Meta Ads', 'Website Development', 'Local SEO', 'Google Maps', 'Coaching Centres', 'Clinics', 'Salons', 'Travel Agencies'];
  const reviews = published(C.reviews);
  const body = `
    <section class="hero hero--home">
      <div class="hero__bg"><img src="${S.hero_image}" alt="" width="1376" height="768" fetchpriority="high" data-cms-img="hero_image"></div>
      <div class="hero__glow" aria-hidden="true"></div>
      <div class="container hero__grid hero__grid--center">
        <div class="hero__copy">
          <div class="hero__note"><span data-cms-text="hero_note">${esc(S.hero_note)}</span><img src="/assets/doodles/arrow-hero-left.svg" alt="" width="50" height="24"></div>
          <h1 class="hero__title" data-cms-title="hero_title">${titleHtml(S.hero_title)}</h1>
          <p class="hero__sub" data-cms-text="hero_subtitle">${esc(S.hero_subtitle)}</p>
          <div class="hero__ctas">
            <a href="#contact" class="btn btn--primary">${waIcon(18)} Get a Free Consultation <span class="arr">&rarr;</span></a>
            <a href="/work" class="btn btn--ghost-light">See Results <span class="arr">&rarr;</span></a>
          </div>${proof}
          ${stamp('FREE CONSULTATION • FREE CONSULTATION • ', 'hero__stamp')}
        </div>
        <div class="hero__side" aria-hidden="true">
          <div class="float float--2 hide-sm hero__float-a">${toast('Live in 7 days', 'Website + WhatsApp setup')}</div>
          <div class="float float--3 hide-sm hero__float-b" style="--r: 3deg;"><span class="chip"><span class="dot"></span>AI videos from ₹800</span></div>
        </div>
      </div>
      <div class="hero__scroll" aria-hidden="true"></div>
    </section>

    <div class="marquee-clip"><div class="marquee" aria-hidden="true"><div class="marquee__track">${[...mq, ...mq].map((m) => `<span>${m}</span>`).join('')}</div></div></div>

    <section class="section" id="services">
      <div class="container svc4">
        <div class="svc4__intro reveal">
          <span class="eyebrow">Services</span>
          <h2 class="h-section">Simple solutions. ${mark('Real growth.')}</h2>
          <p class="lead">Everything your business needs to bring in new customers — all in one place, with one partner.</p>
          <div class="svc4__ctas">
            <a href="#contact" class="btn btn--primary">${waIcon(18)} Get a Free Consultation <span class="arr">&rarr;</span></a>
            <a href="/services" class="link-arrow">All services &rarr;</a>
          </div>
          <div class="stk-row">${sticker('✨ All in one place', 'stk--white')}${sticker('🤝 One partner', 'stk--lime')}</div>
        </div>
        ${list('services', servicesHtml(published(C.services), 'home'), 'home', 'svc4__grid')}
      </div>
      <div class="container"><p class="svc4__extra reveal">Also: <a href="/services/web-dev">Websites &amp; Apps</a> · <a href="/services/meta-ads">Meta Ads</a> · <a href="/services/seo-aeo-geo">SEO, AEO &amp; GEO</a> · <a href="/services#speed">Speed Optimization</a> · <a href="/services#support">Ongoing Support</a></p></div>
    </section>

    <section class="section section--flush-top"><div class="container">${stats()}</div></section>

    <section class="section section--soft">
      <div class="container split">
        <div>
          ${secHead({ eyebrow: 'Why work with me', title: `Built for local businesses. ${mark('Built to sell.')}`, lead: 'Most agencies build beautiful but slow websites that never make the phone ring. I build systems that bring in real enquiries.' }).replace('sec-head reveal', 'sec-head reveal" style="margin-bottom: 0')}
          <div class="stk-row reveal">
            ${sticker('⚡ Live in 7 days', 'stk--lime')}${sticker('📱 Mobile-first', 'stk--white')}${sticker('💬 WhatsApp-first', 'stk--navy')}${sticker('🤝 Direct 1-on-1', 'stk--peach')}
          </div>
          <a href="/about" class="link-arrow" style="margin-top: 28px;">More about me &rarr;</a>
        </div>
        <div class="portrait reveal-scale">
          <div class="portrait__ring" aria-hidden="true"></div>
          <img class="portrait__img" src="/assets/images/gen_sushanta_circle.webp" alt="Sushanta Lohar, founder of Sushanta Digital" width="336" height="336" loading="lazy">
          <div class="float" style="left: -24px; top: 30px; --r: -5deg;"><span class="chip">Hi, I'm Sushanta :)</span></div>
          <div class="float float--2 hide-sm" style="right: -30px; bottom: 70px;">${toast('Replied in 2 min', '“Sure! Sending your plan now…”')}</div>
        </div>
      </div>
    </section>

    <section class="section" id="work">
      <div class="container">${secHead({ eyebrow: 'Recent work', title: `Real businesses. ${mark('Real results.')}`, lead: 'From education platforms to AI tools — a few real projects I’ve built. See for yourself.', extra: '<a href="/work" class="btn btn--ghost btn--sm">All case studies <span class="arr">&rarr;</span></a>' })}
        ${list('projects', projectsHtml(published(C.projects), 'bento'), 'bento')}
      </div>
    </section>

    <section class="section section--soft hv-section" id="ai-videos">
      <div class="container hv">
        <div class="hv__intro reveal">
          <span class="eyebrow">AI video production</span>
          <h2 class="h-section">Videos that ${mark('stop the scroll.')}</h2>
          <p class="lead">Reels, ads and explainers made with AI — script, voiceover, captions and music included. Here’s real work. Tap play.</p>
          <ul class="hv__prices" aria-label="AI video prices">
            <li><span>Under 1 min</span><b>₹800</b></li>
            <li><span>1 minute</span><b>₹1,599</b></li>
            <li><span>5 minutes</span><b>₹10,000</b></li>
          </ul>
          <div class="hv__ctas">
            <a href="/services/ai-video" class="btn btn--dark">See AI video details <span class="arr">&rarr;</span></a>
            <a href="${waLink('Hi Sushanta! I want an AI video for my business.')}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost">${waIcon(18)} Order on WhatsApp</a>
          </div>
        </div>
        ${list('videos', homeVideosHtml((C.services.find((s) => s.slug === 'ai-video') || {}).videos), 'ai-video', 'hv-rail')}
      </div>
    </section>

    <section class="section section--navy on-dark" id="process">
      <div class="container">${secHead({ eyebrow: 'How it works', title: `From idea to enquiries in ${mark('7 days')}`, lead: 'No technical hassle. Design, copy, automation and hosting — I handle it all.', center: true })}
        <div class="steps">
          <div class="steps__line" aria-hidden="true"></div>
          ${[['01', '15 minutes', 'Free discovery', 'A quick WhatsApp or phone chat about your business, customers and goals.'],
            ['02', 'Days 1–4', 'Design & build', 'Your mobile-first site and offer, with a private preview link to review.'],
            ['03', 'Days 5–6', 'Automate', 'WhatsApp auto-replies, booking flows and lead tracking in Google Sheets.'],
            ['04', 'Day 7', 'Launch & grow', 'Go live with Google Maps, SEO and ads — and start getting enquiries.']]
            .map(([n, w, t, d]) => `<div class="step reveal"><div class="step__num">${n}</div><span class="step__when">${w}</span><h3>${esc(t)}</h3><p>${d}</p></div>`).join('')}
        </div>
        <div style="text-align: center; margin-top: 60px;"><a href="/process" class="btn btn--primary">See the full process <span class="arr">&rarr;</span></a></div>
      </div>
    </section>

    <section class="section" id="testimonials" data-cms-section="reviews"${reviews.length ? '' : ' hidden'}>
      <div class="container">${secHead({ eyebrow: 'Client love', title: `What local owners ${mark('say')}`, extra: '<a href="/reviews" class="btn btn--ghost btn--sm">All reviews <span class="arr">&rarr;</span></a>' })}</div>
      <div class="reviews-marquee">
        ${list('reviews', reviewsHtml(reviews) + reviewsHtml(reviews).replaceAll('class="review reveal"', 'class="review" aria-hidden="true"'), 'marquee', 'reviews-marquee__track')}
      </div>
    </section>

    <section class="section section--soft" id="pricing">
      <div class="container">${secHead({ eyebrow: 'Transparent pricing', title: `Simple plans that ${mark('pay for themselves')}`, lead: 'One-time cost. No hidden monthly charges.', extra: '<a href="/pricing" class="btn btn--ghost btn--sm">All plans <span class="arr">&rarr;</span></a>' })}
        ${list('plans', plansHtml(PLANS(), 'strip'), 'strip', 'price-strip')}
        <p class="price-strip__note reveal">${sticker('🛡️ 100% satisfaction guarantee', 'stk--white')} ${sticker('💸 50% now, rest after you approve', 'stk--white')}</p>
      </div>
    </section>

    <section class="section" id="faq">
      <div class="container faq-cols">
        <div class="sec-head reveal"><div>
          <span class="eyebrow">FAQ</span>
          <h2 class="h-section">Questions? ${mark('Answered.')}</h2>
          <p class="lead">Straight answers, zero jargon. Still unsure? Just ask on WhatsApp.</p>
          <div style="margin-top: 26px; display: flex; gap: 12px; flex-wrap: wrap;"><a href="/faq" class="btn btn--ghost btn--sm">All FAQs</a><a href="${waLink('Hi Sushanta! I have a question.')}" target="_blank" rel="noopener noreferrer" class="btn btn--dark btn--sm">${waIcon(16)} Ask me</a></div>
        </div></div>
        ${list('faqs', faqsHtml(C.faqs.filter((f) => f.published), 'home'), 'home', 'faq-accordion-wrap reveal')}${faqLd('home')}
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">${secHead({ eyebrow: 'From the blog', title: `Free growth ${mark('playbooks')}`, extra: '<a href="/blog" class="btn btn--ghost btn--sm">All articles <span class="arr">&rarr;</span></a>' })}
        ${list('posts', postsHtml(published(C.posts), 'home'), 'home', 'posts posts--row')}
      </div>
    </section>
`;
  return page({
    path: '/',
    head: { title: 'Sushanta Digital | Digital Marketing for Local Businesses', description: 'Lead generation, WhatsApp automation, Meta ads, websites and AI videos for local businesses in Purulia & West Bengal. Plans from ₹6,999. Free consultation.', preload: S.hero_image },
    body, modal: true,
  });
}

/* =========================================================
   SERVICES — sticky side-nav with scroll-spy panels
   ========================================================= */

function services() {
  const body = `
    <section class="ph ph--navy on-dark">
      <div class="container">
        ${crumbs('Services')}
        <h1 class="ph__title">Services that bring you ${mark('customers')}</h1>
        <p class="ph__lead">One simple system — pick what you need, or I’ll tell you which one will bring in customers fastest. Click any service to see the full details.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        ${list('services', servicesHtml(published(C.services)), 'page', 'svc-index')}
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">${secHead({ eyebrow: 'Add-ons', title: `Extras that multiply ${mark('results')}`, center: true })}
        <div class="cards-3">
          ${[['seo', '📍', 'Local SEO & Google Maps', 'Google Business Profile setup and optimisation so you show up when people nearby search. Part of <a href="/services/seo-aeo-geo">SEO, AEO &amp; GEO</a>.'],
            ['speed', '⚡', 'Speed Optimization', 'Already have a site? We make it load under 2 seconds on mobile so you stop losing visitors.'],
            ['support', '🛠️', 'Ongoing Maintenance', 'Price changes, festive offers, new photos — just text on WhatsApp. Hosting, backups and security handled.']]
            .map(([id, e, t, d]) => `<div class="card reveal" id="${id}"><div class="icon-tile">${e}</div><h3>${esc(t)}</h3><p>${d}</p></div>`).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">${secHead({ eyebrow: 'Who we help', title: `Made for local ${mark('businesses')}`, lead: 'If customers look for you nearby and like to talk before they buy — this system is made for you.' })}
        <div class="industries">
          ${[['🎓', 'Coaching & Tuition'], ['🦷', 'Clinics & Doctors'], ['💇', 'Salons & Spas'], ['✈️', 'Travel Agencies'], ['🍽️', 'Restaurants & Cafés'], ['🏠', 'Real Estate'], ['🛍️', 'Retail Shops'], ['🏋️', 'Gyms & Fitness'], ['⚖️', 'Professional Services']]
            .map(([e, t]) => `<div class="industry reveal"><b>${e}</b>${esc(t)}</div>`).join('')}
        </div>
      </div>
    </section>
${ctaBand('Not sure which service you need?', "Tell me about your business in a 15-minute call. I'll suggest the one thing that will bring you customers fastest — free, no pressure.")}`;
  return page({
    path: '/services',
    head: {
      title: 'Digital Marketing Services in Purulia | Sushanta Digital',
      description: 'Lead generation, WhatsApp automation, Facebook & Instagram ads, websites and AI videos for shops, clinics and coaching centres in Purulia and West Bengal.',
      crumb: [['Services', '/services']],
      schema: [{ '@type': 'OfferCatalog', name: 'Sushanta Digital Services', itemListElement: ['Lead Generation', 'WhatsApp Automation', 'Local Business Promotion', 'Meta Ads Management', 'Website & App Development', 'SEO, AEO & GEO (Google and AI search)', 'Local SEO & Google Business Profile', 'Website Maintenance']
        .map((n) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: n, provider: { '@id': `${SITE}/#business` }, areaServed: 'IN' } })) }],
    },
    body,
  });
}

/* =========================================================
   WORK — light gallery header + filterable case studies
   ========================================================= */
function work() {
  const body = `
    <section class="ph ph--light">
      <div class="container">
        ${crumbs('Work')}
        <div class="ph__row">
          <h1 class="ph__title">Real businesses. ${mark('Real results.')} ${sticker('Live projects ✓', 'stk--lime stk--inline')}</h1>
          <div class="ph-stats reveal">
            <div><strong data-count>3</strong><span>Live projects</span></div>
            <div><strong data-count>7</strong><span>Days to launch</span></div>
            <div><strong data-count>15</strong><span>Min reply time</span></div>
          </div>
        </div>
        <p class="ph__lead">Education platforms, exam preparation and AI tools — see the real projects I’ve built. Tap any image to see a preview.</p>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container">
        ${list('projects', projectsHtml(published(C.projects), 'work'), 'work', 'cases')}
      </div>
    </section>

${ctaBand('Your business could be the next case study.', 'I take on a limited number of projects each month so every client gets my full attention. Grab a slot for a free strategy call.', 'Claim My Free Strategy Call')}`;
  return page({
    path: '/work',
    head: { title: 'Portfolio: Web Platforms & Apps by Sushanta Digital', description: 'Live projects built by Sushanta Lohar: PracticeKoro (Bengali mock-test platform), TelePost (AI quiz generator for Telegram) and TR Solutions Academy.', crumb: [['Work', '/work']] },
    body, modal: true,
  });
}

/* =========================================================
   PRICING — mint header, plans, ROI calculator, comparison
   ========================================================= */
function pricing() {
  const rows = [['Custom pages', '1', 'Up to 5', 'Unlimited'], ['Mobile-first, fast design', 'y', 'y', 'y'], ['WhatsApp click-to-chat', 'y', 'y', 'y'],
    ['WhatsApp auto-reply & lead capture', 'n', 'y', 'Advanced bot'], ['Leads saved to Google Sheets', 'n', 'y', 'y'],
    ['Local SEO & Google Business Profile', 'Maps only', 'y', 'Advanced'], ['Meta ads setup + creatives', 'n', 'n', 'y'],
    ['Pixel & conversion tracking', 'n', 'n', 'y'], ['Free support after launch', 'Guidance', '30 days', '60 days VIP'], ['Delivery time', '5 days', '7 days', '7–10 days']];
  const cell = (v, hot) => `<td${hot ? ' class="hot"' : ''}>${v === 'y' ? '<span class="y" aria-label="Included">✓</span>' : v === 'n' ? '<span class="n" aria-label="Not included">—</span>' : esc(v)}</td>`;
  const range = (id, name, label, min, max, step, value) => `
            <div class="roi__field"><label for="${id}">${label} <output for="${id}"></output></label><input type="range" id="${id}" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
  const body = `
    <section class="ph ph--mint" style="text-align: center;">
      <div class="container">
        ${crumbs('Pricing')}
        <h1 class="ph__title" style="margin: 0 auto;">Plans that ${mark('pay for themselves')}</h1>
        <div class="stk-row" style="justify-content: center; margin-top: 22px;">${sticker('🙌 No hidden fees', 'stk--lime')}${sticker('⚡ Live in 7 days', 'stk--white')}</div>
        <p class="ph__lead" style="margin-left: auto; margin-right: auto;">One-time packages designed around local business budgets. 50% upfront, and the remaining 50% once you love the design.</p>
      </div>
    </section>

    <section class="section section--tight" id="plans" style="scroll-margin-top: 90px;">
      <div class="container">
        ${list('plans', plansHtml(PLANS(), 'cards'), 'cards', 'plans')}
        <div class="guarantee reveal">🛡️ <span><strong>100% satisfaction guarantee:</strong> we revise until you love it — before it goes live.</span></div>
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">${secHead({ eyebrow: 'Worth it?', title: `What could more leads be ${mark('worth')}?`, lead: 'Move the slider to see what a few extra customers a month could mean for your business.', center: true })}
        <div class="roi reveal" id="roi">
          <div class="roi__inputs">
            ${range('roiLeads', 'leads', 'Extra enquiries per month', 10, 300, 5, 60)}
            ${range('roiRate', 'rate', 'Enquiries that become customers', 5, 60, 1, 20)}
            ${range('roiValue', 'value', 'Average value of one customer', 500, 50000, 500, 3000)}
          </div>
          <div class="roi__result">
            <p>Extra revenue every month</p>
            <div class="big-num" data-roi="revenue">₹36,000</div>
            <p><strong data-roi="customers">12</strong> new customers a month · Growth plan pays back in about <strong data-roi="payback">13 days</strong></p>
            <p class="roi__note">An estimate to help you think, not a promise. Real results depend on your offer, market and follow-up.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">${secHead({ eyebrow: 'Compare', title: `What's inside ${mark('each plan')}` })}
        <div class="table-wrap reveal">
          <table class="table">
            <thead><tr><th scope="col">Feature</th><th scope="col">Starter<small>₹6,999</small></th><th scope="col" class="hot">Growth<small>₹14,999</small></th><th scope="col">Full Suite<small>₹24,999</small></th></tr></thead>
            <tbody>${rows.map((r) => `<tr><td>${esc(r[0])}</td>${cell(r[1])}${cell(r[2], true)}${cell(r[3])}</tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section section--flush-top">
      <div class="container">${secHead({ eyebrow: 'Monthly add-ons', title: `Keep the ${mark('leads coming')}`, lead: 'Add these once your system is live, if you like — priced around your goals and budget.' })}
        <div class="cards-3">
          ${[['🎯', 'Lead Generation Retainer', 'Monthly campaigns, landing page tests and a weekly lead report for businesses that want enquiries every day.'],
            ['📣', 'Meta Ads Management', 'Ongoing Facebook & Instagram management with fresh creatives monthly. Ad budget paid directly to Meta.'],
            ['🛠️', 'Care & Maintenance', 'Hosting, backups, security and small updates over WhatsApp after your free support period ends.']]
            .map(([e, t, d]) => `<div class="card reveal"><div class="icon-tile">${e}</div><h3>${esc(t)}</h3><p>${esc(d)}</p><a href="${waLink(`Hi Sushanta! Can I get a quote for ${t}?`)}" target="_blank" rel="noopener noreferrer" class="link-arrow">Get a quote &rarr;</a></div>`).join('')}
        </div>
      </div>
    </section>

    <section class="section section--flush-top">
      <div class="container faq-cols">
        <div class="sec-head reveal"><div><span class="eyebrow">Pricing FAQ</span><h2 class="h-section">Before you ${mark('decide')}</h2><p class="lead">Anything else? Ask me on WhatsApp — I'll answer honestly.</p></div></div>
        ${list('faqs', faqsHtml(C.faqs.filter((f) => f.published), 'pricing'), 'pricing', 'faq-accordion-wrap reveal')}${faqLd('pricing')}
      </div>
    </section>
${ctaBand("Not sure which plan fits? I'll tell you honestly.", "Share your business and budget on WhatsApp. I'll recommend the smallest plan that gets you real results — even if it's the cheapest one.", 'Help Me Choose a Plan', 'Hi Sushanta! Can you help me choose the right plan?')}`;
  return page({
    path: '/pricing',
    head: {
      title: 'Website & Digital Marketing Pricing from ₹6,999 | Sushanta Digital',
      description: 'Transparent one-time pricing for websites, WhatsApp automation and Meta ads for local businesses: Starter ₹6,999, Growth ₹14,999, Full Suite ₹24,999. No hidden fees.',
      crumb: [['Pricing', '/pricing']],
      schema: [{ '@type': 'OfferCatalog', name: 'Website & Growth Packages', itemListElement: PLANS().map((p) => ({ '@type': 'Offer', name: p.name, price: p.price.replace(/,/g, ''), priceCurrency: 'INR', seller: { '@id': `${SITE}/#business` }, url: `${SITE}/pricing#plans` })) }],
    },
    body,
  });
}

/* =========================================================
   ABOUT — editorial layout with arched portrait
   ========================================================= */
function about() {
  const body = `
    <section class="ph ph--soft">
      <div class="container about-hero">
        <div class="about-hero__photo reveal-scale">
          <img src="/assets/images/hero_workspace.jpg" alt="Sushanta Lohar at work in Manbazar, Purulia" width="1376" height="768">
          <div class="float" style="--r: -4deg;"><span class="chip">Hi, I'm Sushanta :)</span></div>
        </div>
        <div>
          ${crumbs('About')}
          <h1 class="ph__title">Your digital partner. ${mark('No fluff.')}</h1>
          <p class="ph__lead">I’m Sushanta Lohar, a growth strategist from Manbazar, Purulia. I help local business owners get more customers online with simple systems, honest advice and direct 1-on-1 support.</p>
          <div class="ph-stats" style="margin-top: 34px;">
            <div><strong data-count>3</strong><span>Languages I work in</span></div>
            <div><strong data-count>7</strong><span>Days avg. launch</span></div>
            <div><strong data-count>15</strong><span>Min reply time</span></div>
          </div>
          <span class="signature">— Sushanta</span>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <p class="pull-quote reveal">"Local businesses don't need expensive jargon. They need <em>paying customers.</em> So I build fast, simple systems that match how Indian customers actually buy."</p>
      </div>
    </section>

    <section class="section section--flush-top">
      <div class="container split">
        <div class="reveal">
          <span class="eyebrow">My story</span>
          <h2 class="h-section">Why I started ${mark('Sushanta Digital')}</h2>
          <p class="lead">I kept meeting hard-working owners — doctors, coaching directors, salon owners, travel agents — who had paid agencies ₹50,000+ for slow template websites that never brought in a single call.</p>
          <p class="lead">People don’t like slow websites, and they love getting instant replies on WhatsApp. So I build for both: lightweight websites, WhatsApp funnels and local ads — measured in enquiries, not likes.</p>
        </div>
        <div class="panel panel--dark reveal">
          <h3>What working with me looks like</h3>
          <ul class="ticks"><li>You talk to me directly — never a junior or a ticket system</li><li>A private preview link before anything goes live</li><li>Plain-language updates on WhatsApp</li><li>Honest advice, even when it means a smaller plan</li><li>Support after launch, not a disappearing act</li></ul>
        </div>
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">${secHead({ eyebrow: 'Values', title: `4 promises. ${mark('Zero nonsense.')}`, center: true })}
        <div class="values">
          ${[['Direct 1-on-1', 'You talk directly with me on WhatsApp at every step, with quick replies and regular previews.'],
            ['7-day launches', 'Agencies take months. My proven process launches your site and lead system in 5–7 days.'],
            ['WhatsApp-first', "Your customers won't fill long forms. I turn your website into a straight path to your WhatsApp."],
            ['Measured in customers', 'Every headline, button and ad is designed — and tracked — to bring qualified enquiries.']]
            .map(([t, d]) => `<div class="value reveal"><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">${secHead({ eyebrow: 'Toolkit', title: `Tools I use to ${mark('grow you')}`, lead: 'Proven, reliable platforms — set up properly, and owned by you.', center: true })}
        <div class="pill-row reveal">${['WhatsApp Business API', 'Meta Ads Manager', 'Google Business Profile', 'Google Search Console', 'Google Sheets automations', 'HTML / CSS / JS', 'Cloudflare', 'Meta Pixel & CAPI', 'Canva & Figma'].map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</div>
      </div>
    </section>
${ctaBand("Let's grow your business together.", "A 15-minute call is all it takes to see if we're a good fit. You'll leave with at least one idea you can use right away.")}`;
  return page({
    path: '/about',
    head: {
      title: 'About Sushanta Lohar, Digital Marketer in Purulia',
      description: 'Sushanta Lohar runs Sushanta Digital from Manbazar, Purulia, building websites, WhatsApp automation and Meta ads for local businesses in West Bengal.',
      crumb: [['About', '/about']], ogType: 'profile', pageType: 'AboutPage',
      schema: [{ '@type': 'Person', '@id': `${SITE}/#sushanta`, name: 'Sushanta Lohar', jobTitle: 'Digital Growth Strategist', worksFor: { '@id': `${SITE}/#business` }, image: `${SITE}/assets/images/gen_sushanta_circle.png`, address: { '@type': 'PostalAddress', addressLocality: 'Manbazar', addressRegion: 'West Bengal', addressCountry: 'IN' } }],
    },
    body,
  });
}

/* =========================================================
   PROCESS — scroll-filled timeline
   ========================================================= */
function processPage() {
  const steps = [
    ['01', 'Days 1 – 2', 'Discovery & content', 'A friendly 15-minute chat about your services, customers, competitors and goals. You send photos, logo and price list on WhatsApp.', 'Page plan, headline copy and a wireframe.'],
    ['02', 'Days 3 – 4', 'Design & mobile-first build', 'I design and code your custom site for phones first, with clear calls-to-action, then share a private preview link.', 'A live preview link + a round of free revisions.'],
    ['03', 'Days 5 – 6', 'WhatsApp funnel & tracking', 'Auto-replies, menus and booking flows on your WhatsApp Business. Leads sync to Google Sheets. Ad creatives prepared if included.', 'Working chatbot demo + Google Sheets lead sync.'],
    ['04', 'Day 7', 'Launch, SEO & Google Maps', 'Domain connected with SSL, site submitted to Google Search Console, Google Business Profile updated and everything tested live.', 'Live website + Maps listing + free support begins.'],
  ];
  const body = `
    <section class="ph ph--navy on-dark">
      <div class="container">
        ${crumbs('Process')}
        <h1 class="ph__title">From idea to enquiries in ${mark('7 days')}</h1>
        <p class="ph__lead">No endless meetings, no technical headaches. Here’s exactly what happens, from our first chat to your first customer enquiry.</p>
        <div class="ph-steps">${steps.map(([n, , t]) => `<span><b>${n}</b>${esc(t)}</span>`).join('')}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="timeline">
          <div class="timeline__rail" aria-hidden="true"><span></span></div>
          ${steps.map(([n, w, t, d, dl]) => `<div class="tl-item"><div class="step__num">${n}</div><div class="tl-card reveal"><span class="step__when">${w}</span><h3>${esc(t)}</h3><p>${d}</p><div class="deliverable">📌 <strong>You get:</strong> ${dl}</div></div></div>`).join('')}
        </div>
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">${secHead({ eyebrow: 'Who does what', title: `You run your business. ${mark('I handle the rest.')}`, center: true })}
        <div class="duo">
          <div class="panel reveal"><h3>📨 What you send me</h3><ul class="ticks">${['Your logo (or we make a simple one)', 'Photos of your work, shop or team', 'List of services and prices', 'WhatsApp Business number', '15 minutes for a kickoff call'].map((x) => `<li>${x}</li>`).join('')}</ul></div>
          <div class="panel panel--dark reveal"><h3>🧰 What I take care of</h3><ul class="ticks">${['Design, copywriting and coding', 'Domain, hosting and SSL setup', 'WhatsApp automation & Google Sheets', 'Google Maps & Search Console', 'Testing on real phones before launch'].map((x) => `<li>${x}</li>`).join('')}</ul></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">${secHead({ eyebrow: 'After launch', title: `Launch day is just ${mark('day one')}` })}
        <div class="cards-3">
          ${[['📈', 'Track', 'See every enquiry in your Google Sheet and know which source it came from.'], ['🛠️', 'Support', '30–60 days of free updates. Price changes, offers, new photos — just WhatsApp me.'], ['🚀', 'Grow', "Once leads flow, we add ads or more pages to scale what's already working."]]
            .map(([e, t, d]) => `<div class="card reveal"><div class="icon-tile">${e}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
        </div>
      </div>
    </section>
${ctaBand('Ready to be live next week?', 'Book your 15-minute kickoff call today. Start now and your website and WhatsApp funnel can be taking enquiries in 7 days.', 'Book My Kickoff Call')}`;
  return page({
    path: '/process',
    head: {
      title: 'Our 7-Day Website & Lead System Process | Sushanta Digital',
      description: 'See exactly how Sushanta Digital takes your local business from idea to live website, WhatsApp automation and Google Maps in 7 days — with zero technical headache.',
      crumb: [['Process', '/process']],
      schema: [{ '@type': 'HowTo', name: 'How Sushanta Digital launches a local business website in 7 days', totalTime: 'P7D', step: steps.map(([, , t, d], i) => ({ '@type': 'HowToStep', position: i + 1, name: t, text: d })) }],
    },
    body,
  });
}

/* =========================================================
   REVIEWS — rating summary + masonry wall
   ========================================================= */
function reviewsPage() {
  const body = `
    <section class="ph ph--navy on-dark">
      <div class="container">
        ${crumbs('Reviews')}
        <div class="ph__row">
          <div>
            <h1 class="ph__title">What clients ${mark('say')}</h1>
            <p class="ph__lead">Real reviews from businesses that worked with Sushanta Digital on websites, WhatsApp automation, Meta ads and AI videos.</p>
          </div>
          <div class="rating-card reveal" data-cms-rating${published(C.reviews).length ? '' : ' hidden'}>${ratingCardHtml(published(C.reviews))}</div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        ${list('reviews', reviewsHtml(published(C.reviews)), 'wall', 'reviews-wall')}
      </div>
    </section>
${ctaBand('Want a review like this about your business?', "Start with a free 15-minute call. I'll show you exactly how we'd get you more enquiries.")}`;
  const reviews = published(C.reviews);
  return page({
    path: '/reviews',
    head: {
      title: 'Client Reviews & Testimonials | Sushanta Digital',
      description: 'Reviews from businesses that worked with Sushanta Digital, Manbazar, Purulia, on websites, WhatsApp automation, Meta ads and AI videos.',
      crumb: [['Reviews', '/reviews']],
    },
    body,
  });
}

/* =========================================================
   FAQ — searchable help centre
   ========================================================= */
function faq() {
  const body = `
    <section class="ph ph--navy on-dark">
      <div class="container">
        ${crumbs('FAQ')}
        <h1 class="ph__title">How can I ${mark('help?')}</h1>
        <p class="ph__lead">Websites, lead generation, WhatsApp automation, ads, pricing and support — simple answers to every question, right here.</p>
        <div class="faq-search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <label for="faqSearch" class="sr-only">Search questions</label>
          <input type="search" id="faqSearch" placeholder="Try “payment”, “WhatsApp” or “Google”…" autocomplete="off">
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container container--wide">
        ${list('faqs', faqsHtml(C.faqs.filter((f) => f.published), 'page'), 'page')}${faqLd('page')}
        <p class="faq-empty">No matching questions. <a href="${waLink('Hi Sushanta! I have a question.')}" target="_blank" rel="noopener noreferrer" class="link-arrow">Ask me on WhatsApp &rarr;</a></p>
      </div>
    </section>
${ctaBand('Still have a question? Just ask.', 'Text me directly on WhatsApp. I usually reply within 15 minutes during working hours.', 'Ask Sushanta on WhatsApp', 'Hi Sushanta! I have a question.')}`;
  return page({
    path: '/faq',
    head: { title: 'FAQ: Websites, Lead Generation, WhatsApp & Ads | Sushanta Digital', description: 'Answers about website timelines, lead generation, WhatsApp automation, Meta ad budgets, pricing, payments and support for local businesses.', crumb: [['FAQ', '/faq']] },
    body,
  });
}

/* =========================================================
   BLOG — magazine layout (posts managed in /admin)
   ========================================================= */
function blog() {
  const posts = published(C.posts);
  const body = `
    <section class="ph ph--light bj-head">
      <div class="container" style="text-align: center;">
        ${sticker('📚 Free playbooks', 'stk--lime')}
        <h1 class="ph__title" style="margin: 22px auto 0;">The Growth ${mark('Journal')}</h1>
        <p class="ph__lead" style="margin-left: auto; margin-right: auto;">Simple, practical guides on lead generation, WhatsApp automation, Meta Ads and local SEO — read in 5 minutes, use today.</p>
      </div>
    </section>

    <section class="section section--tight" id="articles">
      <div class="container bj">
        ${list('posts', postsHtml(posts, 'blog'), 'blog')}
      </div>
    </section>

    <section class="section section--flush-top">
      <div class="container">
        <div class="bj-sub reveal">
          <div>
            <span class="stk stk--white">💌 New every month</span>
            <h2>Get new playbooks on WhatsApp</h2>
            <p>Get new guides on WhatsApp as soon as they’re out. No spam — once a month.</p>
          </div>
          <a href="${waLink('Hi Sushanta! Please send me new growth playbooks on WhatsApp.')}" target="_blank" rel="noopener noreferrer" class="btn btn--dark">${waIcon(18)} Send me playbooks <span class="arr">&rarr;</span></a>
        </div>
      </div>
    </section>
`;
  return page({
    path: '/blog',
    head: {
      title: 'Blog: Lead Generation, WhatsApp & Local SEO Guides | Sushanta Digital',
      description: 'Free practical guides for local businesses on lead generation, WhatsApp automation, Facebook & Instagram ads, Google Maps ranking and fast websites.',
      crumb: [['Blog', '/blog']],
      schema: [{ '@type': 'Blog', name: 'Sushanta Digital Growth Journal', url: `${SITE}/blog` }],
    },
    body,
  });
}

/* =========================================================
   CONTACT — split first fold: info panel + form
   ========================================================= */
function contact() {
  const body = `
    <section class="contact-page">
      <div class="contact-page__info on-dark">
        ${crumbs('Contact')}
        <span class="eyebrow eyebrow--light">Usually replies in 15 minutes</span>
        <h1>Let's discuss ${mark('your project')}</h1>
        <p>Tell me about your business. I’ll personally tell you the best way to get more customers — with honest, clear pricing.</p>
        <div class="channels">
          <a class="channel" href="${waLink("Hi Sushanta! I'd like to discuss my business.")}" target="_blank" rel="noopener noreferrer"><div class="icon-tile">${waIcon(22, '#25D366')}</div><div><b>WhatsApp</b><span data-cms-text="phone_display">${esc(S.phone_display)}</span></div></a>
          <a class="channel" href="tel:+${S.whatsapp}" data-cms-href="phone"><div class="icon-tile">📞</div><div><b>Call</b><span>Mon–Sat, 10am–8pm</span></div></a>
          <a class="channel" href="mailto:${S.email}" data-cms-href="email"><div class="icon-tile">✉️</div><div><b>Email</b><span data-cms-text="email">${esc(S.email)}</span></div></a>
          <div class="channel"><div class="icon-tile">📍</div><div><b>Location</b><span data-cms-text="location">${esc(S.location)}</span></div></div>
        </div>
      </div>
      <div class="contact-page__form">
        <div style="width: 100%; max-width: 560px;">
${form({ textarea: true })}
          <ol class="next-steps">
            <li>I personally review your business, website and Google presence.</li>
            <li>You get a short, free strategy with clear next steps on WhatsApp.</li>
            <li>You decide if you want to go ahead — zero commitment, no spam.</li>
          </ol>
        </div>
      </div>
    </section>
`;
  return page({
    path: '/contact',
    head: {
      title: 'Contact Sushanta Digital, Manbazar, Purulia',
      description: 'Get a free growth consultation for your local business. Contact Sushanta on WhatsApp at +91 95477 71118 or email contact@susanta.me. Usually replies in 15 minutes.',
      crumb: [['Contact', '/contact']],
      pageType: 'ContactPage',
    },
    body, contact: false,
  });
}


/* =========================================================
   LEGAL — Privacy Policy & Terms (simple English)
   ========================================================= */
function legalPage({ path, title, intro, updated, sections, description }) {
  const body = `
    <section class="ph ph--light legal-head">
      <div class="container container--narrow">
        <span class="eyebrow">Legal</span>
        <h1 class="ph__title" style="max-width: none; margin-top: 16px;">${title}</h1>
        <p class="ph__lead">${intro}</p>
        <p class="legal-updated">Last updated: ${updated}</p>
      </div>
    </section>
    <section class="section section--tight">
      <div class="container container--narrow">
        <div class="prose legal">
          ${sections.map(([h, html]) => `<h2>${h}</h2>${html}`).join('\n          ')}
        </div>
      </div>
    </section>
`;
  return page({ path, head: { title: `${title} | Sushanta Digital`, description, crumb: [[title, path]] }, body });
}

const CONTACT_LINES = `<ul><li>WhatsApp / Mobile: <a href="tel:+919547771118" data-cms-href="phone"><span data-cms-text="phone_display">+91 95477 71118</span></a></li><li>Email: <a href="mailto:contact@susanta.me" data-cms-href="email"><span data-cms-text="email">contact@susanta.me</span></a></li><li>Address: <span data-cms-text="location">Manbazar, Purulia, West Bengal</span>, India</li></ul>`;

function privacy() {
  return legalPage({
    path: '/privacy-policy', title: 'Privacy Policy', updated: '31 October 2026',
    description: 'How Sushanta Digital collects, uses and protects the information you share through this website.',
    intro: 'This page explains what information we collect when you use this website, why we collect it, and how we keep it safe. We keep it short and simple.',
    sections: [
      ['Who we are', '<p>Sushanta Digital is run by Sushanta Lohar from Manbazar, Purulia, West Bengal, India. We build websites, WhatsApp automation, lead generation systems and Meta ad campaigns for businesses. In this policy, “we”, “us” and “our” mean Sushanta Digital.</p>'],
      ['What we collect', '<p>When you fill in the enquiry form on this website, we collect:</p><ul><li>Your name and phone number</li><li>Your business type and what you need</li><li>The page you sent the form from, and the ad or website that brought you here (if any)</li></ul><p>When you message us on WhatsApp, call us or email us, we also receive whatever you choose to share in that conversation.</p><p>We do <strong>not</strong> collect payment card details on this website.</p>'],
      ['How we use it', '<ul><li>To reply to your enquiry and give you a quote or advice</li><li>To deliver and support the work you ask us to do</li><li>To understand which pages and ads bring enquiries, so we can improve the website</li></ul><p>We do not sell, rent or trade your information to anyone.</p>'],
      ['WhatsApp', '<p>When you press “Send on WhatsApp”, your details open in the WhatsApp app so you can send them to us. WhatsApp is run by Meta and has its own privacy policy.</p>'],
      ['Where your data is stored', '<p>Enquiries are stored securely on Cloudflare’s servers, which this website runs on. Only Sushanta Digital can see them, through a password-protected admin panel. To protect against spam, we keep a scrambled (hashed) version of your internet address for a short check — not your actual address.</p>'],
      ['Cookies', '<p>This website does not use advertising or tracking cookies. The only cookie is a login cookie used by our own admin panel, which visitors never receive.</p>'],
      ['How long we keep it', '<p>We keep enquiries for as long as they are useful for following up or serving you, and delete them when they are no longer needed — or sooner if you ask.</p>'],
      ['Your choices', '<p>You can ask us at any time to see, correct or delete the information we hold about you. Just contact us using the details below and we will reply within a reasonable time.</p>'],
      ['Changes to this policy', '<p>If we change this policy, we will update the date at the top of this page.</p>'],
      ['Contact us', CONTACT_LINES],
    ],
  });
}

function terms() {
  return legalPage({
    path: '/terms', title: 'Terms & Conditions', updated: '31 October 2026',
    description: 'The terms for working with Sushanta Digital — quotes, payments, revisions, ownership and support.',
    intro: 'These terms explain how we work together. By using this website or hiring Sushanta Digital, you agree to them. If anything is unclear, just ask us on WhatsApp.',
    sections: [
      ['About us', '<p>Sushanta Digital is run by Sushanta Lohar from Manbazar, Purulia, West Bengal, India. We provide website and app development, WhatsApp automation, lead generation, Meta ads and related digital services.</p>'],
      ['Quotes and scope', '<p>Before we start, we agree on what will be delivered (the “scope”) and the price, usually on WhatsApp or email. Prices shown on this website are starting prices and may change for custom work. Anything outside the agreed scope is quoted separately.</p>'],
      ['Payments', '<ul><li>Projects start after a <strong>50% advance</strong> payment.</li><li>The remaining <strong>50%</strong> is paid after you review and approve the work, before it goes live.</li><li>We accept UPI and bank transfer.</li><li>Monthly services (like ads management or maintenance) are paid in advance each month.</li></ul>'],
      ['Timelines and your part', '<p>Our usual timelines (for example, 5–7 days for a website) start once we have the advance payment and the content we need from you — such as your logo, photos, prices and business details. Delays in sharing content or feedback can move the delivery date.</p>'],
      ['Revisions', '<p>We revise the design until you are happy with it, within the agreed scope, before it goes live. Large changes in direction after approval may be charged separately.</p>'],
      ['Third-party costs', '<p>Some things are paid directly to other companies and are not included in our fee unless clearly stated — for example your domain name, hosting, paid WhatsApp Business API usage, and your advertising budget paid to Meta (Facebook/Instagram).</p>'],
      ['Ownership', '<p>Once the full payment is made, the website content and design made for you belong to you. Your domain and ad accounts are kept in your name. We may show the finished work in our portfolio, unless you ask us not to.</p>'],
      ['Results', '<p>We work hard to bring you more enquiries and customers, but results depend on many things outside our control — your offer, prices, market and how quickly you follow up. So we cannot guarantee specific sales or numbers.</p>'],
      ['Refunds', '<p>If you cancel before work has started, we refund the advance. Once work has started, the advance covers the work already done and is not refundable. Fees for work that has been delivered and approved are not refundable.</p>'],
      ['Support', '<p>Free support after launch is included for the period stated in your plan. After that, support and changes are available as a paid monthly plan or per task.</p>'],
      ['Liability', '<p>We are not responsible for losses caused by third-party services (like hosting, WhatsApp, Meta or Google) or by changes made to your website by someone else. Our total liability is limited to the amount you paid us for the work in question.</p>'],
      ['Governing law', '<p>These terms are governed by the laws of India. Any disputes will be handled by the courts of Purulia, West Bengal.</p>'],
      ['Contact us', CONTACT_LINES],
    ],
  });
}

function notFound() {
  return head({ path: '/404', title: 'Page Not Found | Sushanta Digital', description: 'The page you were looking for could not be found.', robots: 'noindex, follow' }) + header('') + `
  <main id="main">
    <section class="nf">
      <div class="container">
        <div class="big-num">404</div>
        <h1 class="ph__title" style="color: #fff; margin: 10px auto 20px;">This page took a ${mark('wrong turn')}</h1>
        <p class="ph__lead" style="color: rgba(255,255,255,.7); margin: 0 auto 30px;">The page you're looking for doesn't exist. Let's get you back on track.</p>
        <div class="ph__ctas" style="justify-content: center;"><a href="/" class="btn btn--primary">Back to Home &rarr;</a><a href="/services" class="btn btn--ghost-light">See Services &rarr;</a></div>
      </div>
    </section>
  </main>
` + TAIL;
}

/* =========================================================================
   DIGITAL MARKETING IN PURULIA — location landing page
   ========================================================================= */
function purulia() {
  const areas = ['Purulia town', 'Manbazar', 'Raghunathpur', 'Jhalda', 'Balarampur', 'Adra', 'Hura', 'Barabazar', 'Bankura district'];
  const prices = [
    ['Website', 'from ₹6,999', 'One-time. Mobile-first site with WhatsApp button and Google Maps setup.', '/pricing'],
    ['AI video', 'from ₹800', 'Reels and ads under 1 minute. ₹1,599 for 1 minute, ₹10,000 for 5 minutes.', '/services/ai-video'],
    ['Growth & Automation', '₹14,999', 'Website plus WhatsApp automation and lead tracking in Google Sheets.', '/pricing'],
    ['Meta ads', 'from ₹200/day', 'Suggested ad budget, paid to Meta from your own account. Setup fee extra.', '/services/meta-ads'],
  ];
  const faqs = [
    ['Do you work with businesses in Purulia town and nearby towns?', 'Yes. I’m based in Manbazar, Purulia, and work with businesses across Purulia district, Bankura and the rest of West Bengal. Everything runs on WhatsApp, phone calls and screen-sharing, so distance is never a problem.'],
    ['How much does a website cost for a Purulia business?', 'A one-page Starter website is ₹6,999, the Growth & Automation plan with WhatsApp automation is ₹14,999, and the Full Digital Suite is ₹24,999. All are one-time payments: 50% to start and 50% after you approve the design.'],
    ['How fast can my business be online?', 'Most projects go live within 5 to 7 working days. A simple Starter website can be ready in 3–4 days, and you get a private preview link to check on your phone before launch.'],
    ['How much should a local business in Purulia spend on Facebook and Instagram ads?', 'For a shop or clinic targeting people within 5–15 km, ₹200 to ₹400 a day is usually enough to start getting regular enquiries. We start small, measure, then scale what works.'],
    ['Can you make videos for my business without a shoot?', 'Yes. AI videos need no camera, studio or actors. A Reel under 1 minute costs ₹800 and is usually ready in 1–2 days, with script, voiceover in Bengali, Hindi or English, captions and music.'],
  ];
  const body = `
    <section class="ph ph--navy on-dark">
      <div class="container">
        <span class="eyebrow eyebrow--light">Purulia · West Bengal</span>
        <h1 class="ph__title">Digital Marketing Agency in ${mark('Purulia')}</h1>
        <p class="ph__lead">Sushanta Digital is based in Manbazar, Purulia. I help shops, clinics, coaching centres and other local businesses in Purulia district get more enquiries with websites, WhatsApp automation, Facebook &amp; Instagram ads and AI videos.</p>
        <div class="ph__ctas">
          <a href="${waLink('Hi Sushanta! I have a business in Purulia and want more customers.')}" target="_blank" rel="noopener noreferrer" class="btn btn--primary">${waIcon(18)} Get a free plan on WhatsApp <span class="arr">&rarr;</span></a>
          <a href="/pricing" class="btn btn--ghost-light">See all prices</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">${secHead({ eyebrow: 'Areas served', title: `Working with businesses ${mark('across Purulia')}`, lead: 'One person handles your project from first chat to launch, in Bengali, Hindi or English.' })}
        <ul class="area-list reveal">${areas.map((a) => `<li>📍 ${a}</li>`).join('')}</ul>
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">${secHead({ eyebrow: 'Services', title: `Everything you need to ${mark('get found')}`, lead: 'Pick one service or combine them into one simple system.', extra: '<a href="/services" class="btn btn--ghost btn--sm">All services <span class="arr">&rarr;</span></a>' })}
        ${list('services', servicesHtml(published(C.services)), 'page', 'svc-index')}
      </div>
    </section>

    <section class="section">
      <div class="container">${secHead({ eyebrow: 'Prices', title: `Clear prices for ${mark('local budgets')}`, lead: 'No hidden monthly charges. Monthly services like ad management are optional.' })}
        <div class="price-cards">
          ${prices.map(([n, pr, d, href]) => `<a href="${href}" class="price-card reveal"><span>${n}</span><b>${pr}</b><p>${d}</p></a>`).join('')}
        </div>
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">${secHead({ eyebrow: 'Why a local partner', title: `Someone who knows ${mark('your market')}`, center: true })}
        <div class="cards-3">
          ${[['🗣️', 'Talk in your language', 'Plan your website, ads and videos in Bengali, Hindi or English — whatever is easiest for you.'], ['⚡', 'Live in about 7 days', 'Design, copy, WhatsApp setup, Google Maps and hosting handled for you. You just send photos and details.'], ['📈', 'Built for enquiries', 'Every page and ad is made to bring calls and WhatsApp messages, and every lead is tracked.']]
            .map(([e, t, d]) => `<div class="card reveal"><div class="icon-tile">${e}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">${secHead({ eyebrow: 'FAQ', title: `Questions from ${mark('Purulia businesses')}` })}
        ${faqsHtml(faqs.map(([question, answer]) => ({ category: 'Common questions', question, answer })))}
      </div>
    </section>
${ctaBand('Ready to get more customers in Purulia?', 'Send a WhatsApp message with your business name. I’ll reply with a free, simple plan — usually within 15 minutes.', 'Get My Free Plan')}`;
  return page({
    path: '/digital-marketing-purulia',
    head: {
      title: 'Digital Marketing Agency in Purulia | Sushanta Digital',
      description: 'Websites from ₹6,999, WhatsApp automation, Meta ads and AI videos from ₹800 for shops, clinics and coaching centres in Purulia, Manbazar and Bankura.',
      crumb: [['Digital marketing in Purulia', '/digital-marketing-purulia']],
      schema: [
        { '@type': 'Service', '@id': `${SITE}/digital-marketing-purulia#service`, name: 'Digital marketing in Purulia', serviceType: 'Digital marketing', provider: { '@id': `${SITE}/#business` },
          areaServed: [{ '@type': 'AdministrativeArea', name: 'Purulia district', sameAs: 'https://en.wikipedia.org/wiki/Purulia_district' }, { '@type': 'AdministrativeArea', name: 'Bankura district', sameAs: 'https://en.wikipedia.org/wiki/Bankura_district' }],
          offers: [{ '@type': 'Offer', name: 'Starter Website', price: '6999', priceCurrency: 'INR' }, { '@type': 'Offer', name: 'AI video under 1 minute', price: '800', priceCurrency: 'INR' }] },
        { '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      ],
    },
    body,
  });
}

function guide() {
  const buy = waLink('Hi Sushanta! I want to buy the "Make Viral Videos with Claude" guide (₹499) and pay by UPI.');
  const body = readFileSync(join(root, 'scripts/guide-body.html'), 'utf8').replace('{{BUY}}', buy).replace('{{WA}}', waIcon(18)) + String.raw`
    <script>
    (function(){
      var w=document.querySelector('.vg'); if(!w) return;
      var saved=null; try{saved=localStorage.getItem('vg-lang')}catch(e){}
      var q=new URLSearchParams(location.search), nav=(navigator.language||'').slice(0,2);
      function lang(){return w.getAttribute('data-lang')}
      function set(l){w.setAttribute('data-lang',l);try{localStorage.setItem('vg-lang',l)}catch(e){}
        w.querySelectorAll('[data-set]').forEach(function(b){var on=b.dataset.set===l;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});}
      w.querySelectorAll('[data-set]').forEach(function(b){b.addEventListener('click',function(){set(b.dataset.set)})});
      // Hero cover stack: front card swipes away to the back on click, tap, swipe or every few seconds.
      var stack=w.querySelector('.vg-stack');
      if(stack){
        var cards=[].slice.call(stack.querySelectorAll('.vg-card')), busy=false, timer=null, pend=null;
        var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
        function front(){return cards.filter(function(c){return c.dataset.pos==='0'})[0];}
        function next(dir){
          if(busy) return; busy=true;
          var f=front(); f.classList.add(dir>0?'is-out-r':'is-out-l');
          pend=setTimeout(function(){pend=null;
            cards.forEach(function(c){c.dataset.pos=String((+c.dataset.pos+2)%3);});
            f.classList.remove('is-out-l','is-out-r');
            setTimeout(function(){busy=false;},420);
          }, still?0:340);
        }
        function bring(l){
          // Finish any swipe in progress first, so the chosen edition really ends up in front.
          if(pend){clearTimeout(pend);pend=null;var f=front();f.classList.remove('is-out-l','is-out-r');cards.forEach(function(c){c.dataset.pos=String((+c.dataset.pos+2)%3);});busy=false;}
          var tries=0;while(front().dataset.cover!==l&&tries++<3){cards.forEach(function(c){c.dataset.pos=String((+c.dataset.pos+2)%3);});}}
        function auto(){clearInterval(timer);if(!still) timer=setInterval(function(){if(!document.hidden) next(-1);},4200);}
        var x0=null, moved=false;
        stack.addEventListener('pointerdown',function(e){x0=e.clientX;moved=false;});
        stack.addEventListener('pointerup',function(e){if(x0===null)return;var dx=e.clientX-x0;x0=null;if(Math.abs(dx)>30){moved=true;next(dx>0?1:-1);auto();}});
        stack.addEventListener('click',function(){if(moved){moved=false;return;}next(-1);auto();});
        stack.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '||e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();next(e.key==='ArrowRight'?1:-1);auto();}});
        stack.addEventListener('mouseenter',function(){clearInterval(timer);});
        stack.addEventListener('mouseleave',auto);
        setTimeout(function(){bring(lang());auto();},0); // after the saved language is applied
        w.querySelectorAll('[data-set]').forEach(function(b){b.addEventListener('click',function(){bring(b.dataset.set);auto();})});
      }
      set(['en','bn','hi'].indexOf(q.get('lang'))>=0?q.get('lang'):(saved||(nav==='bn'||nav==='hi'?nav:'en')));
      if(q.get('locked')) w.querySelector('.vg-locked').hidden=false;

      var MSG={
        busy:{en:'Opening secure payment…',bn:'নিরাপদ পেমেন্ট খুলছে…',hi:'सुरक्षित भुगतान खुल रहा है…'},
        fill:{en:'Please enter your name, a valid email and your WhatsApp number.',bn:'নাম, সঠিক ইমেইল আর WhatsApp নম্বর দিন।',hi:'कृपया नाम, सही ईमेल और WhatsApp नंबर डालें।'},
        off:{en:'Online payment isn’t switched on yet. Please use “Pay by UPI on WhatsApp” below.',bn:'অনলাইন পেমেন্ট এখনও চালু হয়নি। নিচের “WhatsApp-এ UPI” অপশনটা ব্যবহার করুন।',hi:'ऑनलाइन भुगतान अभी चालू नहीं है। नीचे “WhatsApp पर UPI” विकल्प इस्तेमाल करें।'},
        net:{en:'Couldn’t connect. Check your internet and try again.',bn:'কানেক্ট হচ্ছে না। ইন্টারনেট দেখে আবার চেষ্টা করুন।',hi:'कनेक्ट नहीं हो पाया। इंटरनेट देखकर फिर कोशिश करें।'},
        verify:{en:'Checking your payment…',bn:'পেমেন্ট যাচাই হচ্ছে…',hi:'भुगतान जाँचा जा रहा है…'},
        both:{en:'📲 This link is also on its way to your WhatsApp and email.',bn:'📲 এই লিংকটা আপনার WhatsApp আর ইমেইলেও চলে যাচ্ছে।',hi:'📲 यह लिंक आपके WhatsApp और ईमेल पर भी आ रहा है।'},
        mail:{en:'📧 This link is also on its way to your email.',bn:'📧 এই লিংকটা আপনার ইমেইলেও চলে যাচ্ছে।',hi:'📧 यह लिंक आपके ईमेल पर भी आ रहा है।'},
        wa:{en:'📲 This link is also on its way to your WhatsApp.',bn:'📲 এই লিংকটা আপনার WhatsApp-এও চলে যাচ্ছে।',hi:'📲 यह लिंक आपके WhatsApp पर भी आ रहा है।'}
      };
      function t(k){return (MSG[k]||{})[lang()]||MSG[k].en}
      function owned(){w.querySelector('.vg-owned').hidden=false;w.querySelector('.vg-pay').hidden=true;w.querySelector('.vg-alt').hidden=true;
        w.querySelectorAll('.vg-hero__cta').forEach(function(a){a.href='/guide/read'});w.querySelectorAll('.vg-signin').forEach(function(a){a.hidden=true});}
      fetch('/api/guide/me',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(d){if(d&&d.access){owned();w.querySelector('.vg-locked').hidden=true;}}).catch(function(){});

      function err(form,msg){var e=form.querySelector('.vg-pay__err');e.textContent=msg||'';e.hidden=!msg;}
      function done(d){w.querySelector('.vg-pay').hidden=true;w.querySelector('.vg-alt').hidden=true;var box=w.querySelector('.vg-done');box.hidden=false;
        box.querySelector('.vg-done__link').value=d.access_url;
        var s=d.sent||{}, k=s.email&&s.whatsapp?'both':s.email?'mail':s.whatsapp?'wa':'';
        if(k){var p=document.createElement('p');p.className='vg-owned__msg vg-done__sent';p.textContent=t(k);box.insertBefore(p,box.querySelector('.btn'));}
        sync&&sync(); box.scrollIntoView({block:'center'});}
      function post(url,data){return fetch(url,{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify(data)})
        .then(function(r){return r.json().catch(function(){return {}}).then(function(j){j._status=r.status;return j})});}
      function loadRzp(){return new Promise(function(ok,no){if(window.Razorpay)return ok();var s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});}

      var pay=w.querySelector('.vg-pay'), btn=pay&&pay.querySelector('.vg-pay__btn');
      if(btn) pay.addEventListener('submit',function(e){
        e.preventDefault(); err(pay,'');
        var f=Object.fromEntries(new FormData(pay)); f.lang=lang();
        if(!f.name.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())||f.phone.replace(/\D/g,'').length<10) return err(pay,t('fill'));
        btn.disabled=true; err(pay,t('busy'));
        Promise.all([post('/api/guide/order',f),loadRzp().catch(function(){})]).then(function(r){
          var o=r[0];
          if(o._status===503&&o.fallback){btn.disabled=false;return err(pay,t('off'));}
          if(!o.order_id||!window.Razorpay){btn.disabled=false;return err(pay,o.error||t('net'));}
          err(pay,'');
          var rzp=new Razorpay({key:o.key,amount:o.amount,currency:o.currency,order_id:o.order_id,name:'Sushanta Digital',description:o.product,
            prefill:{name:o.name,email:o.email,contact:o.phone},theme:{color:'#A3E635'},
            modal:{ondismiss:function(){btn.disabled=false;}},
            handler:function(res){err(pay,t('verify'));post('/api/guide/verify',res).then(function(d){btn.disabled=false;if(d.ok){done(d);setTimeout(function(){location.href=d.read_url+'?welcome=1&lang='+lang();},1500);}else err(pay,d.error||t('net'));}).catch(function(){btn.disabled=false;err(pay,t('net'))});}});
          rzp.on('payment.failed',function(x){btn.disabled=false;err(pay,(x&&x.error&&x.error.description)||t('net'));});
          rzp.open();
        }).catch(function(){btn.disabled=false;err(pay,t('net'));});
      });

      // Mobile buy bar: shows after the hero, hides while the price box is on screen or once the guide is unlocked.
      var bar=w.querySelector('.vg-bar'), hero=w.querySelector('.vg-hero'), buyBox=document.getElementById('buy'), past=false, atBuy=false;
      function sync(){var show=past&&!atBuy&&w.querySelector('.vg-owned').hidden&&w.querySelector('.vg-done').hidden;bar.hidden=!show;document.body.classList.toggle('vg-bar-on',show);}
      if(bar&&'IntersectionObserver' in window){
        new IntersectionObserver(function(e){past=!e[0].isIntersecting;sync();}).observe(hero);
        new IntersectionObserver(function(e){atBuy=e[0].isIntersecting;sync();},{rootMargin:'0px 0px -20% 0px'}).observe(buyBox);
      }

      // "Already bought?" sign-in: email or mobile -> one-time code -> guide opens on this device.
      var det=w.querySelector('.vg-restore'), login=w.querySelector('.vg-login'), codeF=w.querySelector('.vg-code'), key='';
      var LM={sentE:{en:'We sent a 6-digit code to your email ',bn:'আপনার ইমেইলে ৬ সংখ্যার কোড পাঠানো হয়েছে ',hi:'आपके ईमेल पर 6 अंकों का कोड भेजा गया '},
        sentW:{en:'We sent a 6-digit code on WhatsApp to ',bn:'WhatsApp-এ ৬ সংখ্যার কোড পাঠানো হয়েছে ',hi:'WhatsApp पर 6 अंकों का कोड भेजा गया '},
        id:{en:'Enter the email or mobile number you used when paying.',bn:'যে ইমেইল বা মোবাইল নম্বর দিয়ে পেমেন্ট করেছেন সেটা দিন।',hi:'जिस ईमेल या मोबाइल नंबर से भुगतान किया, वह डालें।'},
        sending:{en:'Sending…',bn:'পাঠানো হচ্ছে…',hi:'भेजा जा रहा है…'}};
      function lt(k){return LM[k][lang()]||LM[k].en}
      function openLogin(){if(!det||!w.querySelector('.vg-owned').hidden)return;det.open=true;setTimeout(function(){det.scrollIntoView({block:'center'});login.querySelector('input').focus({preventScroll:true});},60);}
      if(q.get('locked')||q.get('paid')||location.hash==='#open') openLogin();
      if(q.get('paid')){var pn=document.createElement('p');pn.className='vg-code__sent';pn.textContent={en:'✓ Payment done! Enter the WhatsApp number you paid with to open your guide.',bn:'✓ পেমেন্ট হয়ে গেছে! গাইড খুলতে যে WhatsApp নম্বর দিয়ে পেমেন্ট করেছেন সেটা দিন।',hi:'✓ भुगतान हो गया! गाइड खोलने के लिए जिस WhatsApp नंबर से भुगतान किया, वह डालें।'}[lang()]||'';login.insertBefore(pn,login.firstChild);}
      w.querySelectorAll('a[href="#open"]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();openLogin();});});
      login.addEventListener('submit',function(e){
        e.preventDefault(); err(login,'');
        var id=login.querySelector('[name=id]').value.trim();
        if(!(id.indexOf('@')>0||id.replace(/\D/g,'').length>=10)) return err(login,lt('id'));
        var btnS=login.querySelector('button'); btnS.disabled=true; err(login,lt('sending'));
        post('/api/guide/login/start',{id:id,lang:lang()}).then(function(d){
          btnS.disabled=false;
          if(!d.ok) return err(login,d.error||t('net'));
          if(d.direct){location.href=d.read_url+'?lang='+lang();return;}
          err(login,''); key=d.key; login.hidden=true; codeF.hidden=false;
          codeF.querySelector('.vg-code__sent').textContent=(d.channel==='email'?lt('sentE'):lt('sentW'))+d.sentTo;
          codeF.querySelector('input').value=''; codeF.querySelector('input').focus();
        }).catch(function(){btnS.disabled=false;err(login,t('net'))});
      });
      codeF.addEventListener('submit',function(e){
        e.preventDefault(); err(codeF,'');
        post('/api/guide/login/verify',{key:key,code:codeF.querySelector('input').value}).then(function(d){
          if(d.ok) location.href=d.read_url+'?lang='+lang(); else err(codeF,d.error||t('net'));
        }).catch(function(){err(codeF,t('net'))});
      });
      codeF.querySelector('input').addEventListener('input',function(e){if(e.target.value.replace(/\D/g,'').length===6) codeF.requestSubmit();});
      codeF.querySelector('.vg-code__back').addEventListener('click',function(){codeF.hidden=true;login.hidden=false;err(codeF,'');login.querySelector('input').focus();});
    })();
    </script>
`;
  return page({
    path: '/claude-video-creation',
    head: {
      title: 'Claude Video Creation Guide (English, Bangla, Hindi)',
      description: 'Create videos with Claude step by step: animated and stickman Reels, AI video clips and edited footage. Guide + 68 copy-ready prompts in 3 languages, ₹499.',
      crumb: [['Video Guide', '/claude-video-creation']],
      image: '/assets/images/og-guide.jpg',
      ogType: 'product',
      schema: [{ '@type': 'Book', '@id': `${SITE}/claude-video-creation#guide`, name: 'Make Viral Videos with Claude: Claude Video Creation Guide', bookFormat: 'https://schema.org/EBook', inLanguage: ['en', 'bn', 'hi'], numberOfPages: 59,
        description: 'Step-by-step guide to editing videos and making animated, stickman and AI videos with Claude, plus an Instagram Reels growth system.',
        image: `${SITE}/assets/guide/cover2-en.jpg`, url: `${SITE}/claude-video-creation`, author: { '@id': `${SITE}/#sushanta` }, publisher: { '@id': `${SITE}/#business` },
        offers: { '@type': 'Offer', price: '499', priceCurrency: 'INR', availability: 'https://schema.org/InStock', url: `${SITE}/claude-video-creation#buy` } }],
    },
    body,
    contact: false,
  });
}

const pages = { 'index.html': home(), 'services.html': services(), 'work.html': work(), 'pricing.html': pricing(), 'about.html': about(),
  'process.html': processPage(), 'reviews.html': reviewsPage(), 'faq.html': faq(), 'blog.html': blog(), 'contact.html': contact(), 'privacy-policy.html': privacy(), 'terms.html': terms(), 'digital-marketing-purulia.html': purulia(), 'claude-video-creation.html': guide(), '404.html': notFound() };
for (const [file, html] of Object.entries(pages)) out(file, html);
console.log(`Built ${Object.keys(pages).length} pages`);
