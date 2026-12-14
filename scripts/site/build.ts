// Builds the landing page from site/ into site-dist/, ready for GitHub Pages.
// The domain and links live in site/site.json, so moving to another domain is a one-line change.
// Usage: node scripts/site/build.ts
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SRC = 'site';
const OUT = 'site-dist';
const PAGES = ['index.html', 'privacy/index.html', '404.html'];
const INDEXED = [
  { page: 'index.html', path: '/' },
  { page: 'privacy/index.html', path: '/privacy/' },
];

const cfg = JSON.parse(readFileSync(join(SRC, 'site.json'), 'utf8')) as Record<string, string>;
const url = cfg.url.replace(/\/$/, '');
// Path prefix for local links, e.g. '/kitty-slide' while the site lives at <user>.github.io/kitty-slide.
const base = new URL(url).pathname.replace(/\/$/, '');
const host = new URL(url).host;

// The date a page last changed in git, so sitemap and policy dates only move when the text does.
function changed(file: string): Date {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', join(SRC, file)], { encoding: 'utf8' }).trim();
    if (out) return new Date(out);
  } catch {
    // not in a git checkout: fall back to today
  }
  return new Date();
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
const long = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const css = readFileSync(join(SRC, 'style.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};,>])\s*/g, '$1')
  .replace(/:\s+/g, ':')
  .replace(/;}/g, '}')
  .trim();

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const page of PAGES) {
  const vars: Record<string, string> = {
    CSS: css,
    URL: url,
    BASE: base,
    APK: cfg.apk,
    GUIDE: cfg.guide,
    CREDITS: cfg.credits,
    CONTACT: cfg.contact,
    YEAR: String(new Date().getUTCFullYear()),
    UPDATED: long(changed(page)),
  };
  const html = readFileSync(join(SRC, page), 'utf8')
    .replace(/\{\{(\w+)\}\}/g, (m, k: string) => {
      if (!(k in vars)) throw new Error(`${page}: unknown placeholder ${m}`);
      return vars[k];
    })
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
  mkdirSync(dirname(join(OUT, page)), { recursive: true });
  writeFileSync(join(OUT, page), html + '\n');
}

cpSync(join(SRC, 'img'), join(OUT, 'img'), { recursive: true });
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`);
writeFileSync(
  join(OUT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    INDEXED.map((p) => `  <url><loc>${url}${p.path}</loc><lastmod>${iso(changed(p.page))}</lastmod></url>\n`).join('') +
    '</urlset>\n',
);
// A custom domain needs a CNAME file; the default github.io address must not have one.
if (!host.endsWith('.github.io')) writeFileSync(join(OUT, 'CNAME'), host + '\n');
// GitHub Pages would otherwise run Jekyll over the folder.
writeFileSync(join(OUT, '.nojekyll'), '');

console.log(`built ${PAGES.length} pages for ${url} into ${OUT}/`);
