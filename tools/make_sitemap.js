#!/usr/bin/env node
// Write sitemap.xml (home, collection, about, every art room with pieces, every piece, with its front
// image) and robots.txt pointing to it. Run after every catalogue change. Usage: node tools/make_sitemap.js
const fs = require('fs'), path = require('path'), vm = require('vm');

const ROOT = path.dirname(__dirname);
const SITE = 'https://www.cozytextureart.com';
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/artworks.js'), 'utf8'), { window: win });
const { ART_ROOMS } = win;
// Christmas pieces (win.isSeasonal) and rooms with `until` are left out, so the sitemap is right after the season ends;
// rooms with a future `from` join once the sitemap is rebuilt after they open.
const ARTWORKS = win.ARTWORKS.filter(a => !a.hidden && !(win.isSeasonal && win.isSeasonal(a)));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (loc, extra = '') => `  <url>\n    <loc>${esc(SITE + loc)}</loc>${extra}\n  </url>`;

const rooms = ART_ROOMS.filter(r => !r.until && (!win.roomOn || win.roomOn(r)) && (r.listed !== false || r.sets) && ARTWORKS.some(a => win.inRoom(r, a)));
const urls = [
  url('/'), url('/collection'), url('/collection/all'), url('/about'), url('/gifts'), url('/custom-names'), url('/size-guide'),
  ...['terms', 'privacy', 'refunds', 'shipping', 'contact'].map(s => url('/' + s)),
  ...(ARTWORKS.some(a => a.canvas === 'ornament') ? [url('/ornaments')] : []),   // kept baubles stay after Christmas
  ...rooms.map(r => url('/collection/' + r.slug)),
  ...ARTWORKS.map(a => url('/art/' + a.slug,
    `\n    <image:image>\n      <image:loc>${esc(SITE + a.images.front.src)}</image:loc>\n    </image:image>`))
];

fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
  urls.join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
// The home page is served straight from index.html, so its ready-made content and <head> are written into the file here
// (other pages get theirs from api/page.js).
process.chdir(ROOT);
const index = path.join(ROOT, 'index.html'), home = require('../api/_seo').renderPage(fs.readFileSync(index, 'utf8'), '/').html;
if (!home.includes('<div id="pre">')) { console.error('Home page content could not be made'); process.exit(1); }
fs.writeFileSync(index, home);
console.log(`sitemap.xml: ${urls.length} pages (${rooms.length} rooms, ${ARTWORKS.length} pieces); robots.txt written`);
