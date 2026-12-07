// Uploads the paid "Make Viral Videos with Claude" guide to private KV storage.
// Source files live in private/guide/src (git-ignored, never deployed as public files):
//   read-en.html, read-bn.html, read-hi.html  and  pdf/Make-Viral-Videos-with-Claude-{EN,BN,HI}.pdf
// Usage: node scripts/upload-guide.mjs --remote   (live site)
//        node scripts/upload-guide.mjs --local    (local testing with wrangler pages dev)
// To replace the PDFs later: drop the new files into private/guide/src/pdf with the same names and run it again.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'private/guide/src');
const out = join(root, 'private/guide/build');
const where = process.argv.includes('--remote') ? '--remote' : process.argv.includes('--local') ? '--local' : null;
if (!where) { console.error('Add --remote (live) or --local (testing).'); process.exit(1); }
mkdirSync(out, { recursive: true });

const LANGS = ['en', 'bn', 'hi'];
const files = [];
for (const l of LANGS) {
  let html = readFileSync(join(src, `read-${l}.html`), 'utf8');
  html = html
    .replace(/https?:\/\/[a-z0-9.-]+\/claude-video-editing-guide-[a-z0-9]+\/read-(en|bn|hi)\.html/g, '/guide/read?lang=$1')
    .replace(/value="read-(en|bn|hi)\.html"/g, 'value="/guide/read?lang=$1"')
    .replace(/href="pdf\/Make-Viral-Videos-with-Claude-(EN|BN|HI)\.pdf"/g, (m, L) => `href="/guide/pdf/${L.toLowerCase()}"`)
    .replace(/url\("fonts\//g, 'url("/assets/guide/fonts/');
  if (!html.includes('name="robots"')) html = html.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">');
  const leftovers = html.match(/yoursite\.com|read-(en|bn|hi)\.html|"pdf\//g);
  if (leftovers) console.warn(`read-${l}.html still has old links:`, [...new Set(leftovers)]);
  const f = join(out, `read-${l}.html`);
  writeFileSync(f, html);
  files.push([`guide:read-${l}`, f]);
  const pdf = join(src, `pdf/Make-Viral-Videos-with-Claude-${l.toUpperCase()}.pdf`);
  if (!existsSync(pdf)) { console.error('Missing', pdf); process.exit(1); }
  files.push([`guide:pdf-${l}`, pdf]);
}
for (const [key, path] of files) {
  execFileSync('npx', ['wrangler', 'kv', 'key', 'put', key, '--path', path, '--binding', 'MEDIA_KV', where], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
  console.log(`Uploaded ${key}`);
}
