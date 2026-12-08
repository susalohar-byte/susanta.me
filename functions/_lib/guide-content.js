// The paid guide's main content, stored in KV (never in the public site files):
//   guide:read-en / guide:read-bn / guide:read-hi  – the online content page, one self-contained HTML file per language
//   guide:pdf-en  / guide:pdf-bn  / guide:pdf-hi   – the downloadable PDFs
export const SLOTS = {
  'read-en': { kind: 'html', label: 'Content page · English' },
  'read-bn': { kind: 'html', label: 'Content page · বাংলা' },
  'read-hi': { kind: 'html', label: 'Content page · हिंदी' },
  'pdf-en': { kind: 'pdf', label: 'PDF · English' },
  'pdf-bn': { kind: 'pdf', label: 'PDF · বাংলা' },
  'pdf-hi': { kind: 'pdf', label: 'PDF · हिंदी' },
};

// Points the page's own links at the locked addresses: language switch -> /guide/read?lang=xx,
// PDF links -> /guide/pdf/xx, fonts -> /assets/guide/fonts, and keeps it out of search engines.
export function prepareReaderHtml(html) {
  let out = String(html)
    .replace(/https?:\/\/[a-z0-9.-]+\/claude-video-(?:editing|creation)-guide-[a-z0-9]+\/read-(en|bn|hi)\.html/g, '/guide/read?lang=$1')
    .replace(/(["'])read-(en|bn|hi)\.html/g, '$1/guide/read?lang=$2')
    .replace(/(["'])(?:\.\/)?pdf\/[^"']*?-(EN|BN|HI)\.pdf/gi, (m, q, L) => `${q}/guide/pdf/${L.toLowerCase()}`)
    .replace(/url\((["']?)(?:\.\/)?fonts\//g, 'url($1/assets/guide/fonts/');
  if (!/name=["']robots["']/i.test(out)) out = out.replace(/<head[^>]*>/i, (m) => `${m}\n<meta name="robots" content="noindex, nofollow">`);
  return out;
}
