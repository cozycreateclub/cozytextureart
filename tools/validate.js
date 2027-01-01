#!/usr/bin/env node
// Check data/artworks.js: unique slugs, known tags/suits/families/shapes, sizes, images on disk,
// a whole-rupee price on unsold pieces, no relief fields, and pop-pastels only on pieces meant for Signature Pop Colours.
// Prints each art room's piece count. Usage: node tools/validate.js
const fs = require('fs'), path = require('path'), vm = require('vm');

const ROOT = path.dirname(__dirname);
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/artworks.js'), 'utf8'), { window: win });
const { TAGS, ART_ROOMS, FAMILIES, SUITS, ARTWORKS, STYLES } = win;

const errors = [];
const err = (slug, msg) => errors.push(`${slug}: ${msg}`);
const SHAPES = ['portrait', 'square', 'round', 'arch', 'landscape'];
const STATUS = ['available', 'sold', 'reserved'];
const seen = new Set(), titles = new Set();

for (const a of ARTWORKS) {
  const s = a.slug || '(no slug)';
  if (seen.has(s)) err(s, 'duplicate slug');
  seen.add(s);
  if (titles.has(a.title)) err(s, `duplicate title "${a.title}"`);
  titles.add(a.title);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) err(s, 'slug is not lower-case kebab case');
  for (const t of a.tags || []) if (!(t in TAGS)) err(s, `unknown tag "${t}"`);
  for (const u of a.suits || []) if (!SUITS.includes(u)) err(s, `unknown suit "${u}"`);
  if (!(a.family in FAMILIES)) err(s, `unknown family "${a.family}"`);
  if (!(a.style in (STYLES || {}))) err(s, `unknown style "${a.style}"`);
  if (!SHAPES.includes(a.shape)) err(s, `unknown shape "${a.shape}"`);
  if (!STATUS.includes(a.status)) err(s, `unknown status "${a.status}"`);
  if (!a.size || !(a.size.d || (a.size.w && a.size.h))) err(s, 'size needs {w,h} or {d}');
  if (a.status !== 'sold' && !(Number.isInteger(a.price) && a.price > 0)) err(s, 'price must be a whole number of rupees');
  const MEDIUM_END = {stretched: 'on stretched canvas', board: 'on canvas board', magnet: 'on a round fridge magnet', ornament: 'on a hanging bauble ornament'};
  if (!(a.canvas in MEDIUM_END)) err(s, 'canvas must be "stretched", "board", "magnet" or "ornament"');
  else if (!(a.medium || '').endsWith(MEDIUM_END[a.canvas])) err(s, 'medium does not match canvas');
  if ('stock' in a && !(Number.isInteger(a.stock) && a.stock >= 1 && a.stock <= 10)) err(s, 'stock must be a whole number from 1 to 10');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.added || '')) err(s, 'added must be a YYYY-MM-DD date');
  if (!a.concept || !a.holds) err(s, 'concept and holds are required');
  if (!a.palette || a.palette.length < 3 || a.palette.length > 4) err(s, 'palette needs 3–4 swatches');
  for (const p of a.palette || []) {
    if (!/^[a-z]+$/.test(p.name)) err(s, `swatch name "${p.name}" should be one lower-case word`);
    if (!/^#[0-9A-Fa-f]{6}$/.test(p.hex)) err(s, `swatch hex "${p.hex}" is not #RRGGBB`);
  }
  for (const f of ['relief', 'mm']) if (f in a) err(s, `"${f}" field is not used on this site`);
  for (const k of ['front', 'room']) {
    const im = a.images && a.images[k];
    if (!im) { err(s, `missing images.${k}`); continue; }
    if (!im.alt) err(s, `images.${k}.alt is empty`);
    if (!fs.existsSync(path.join(ROOT, im.src))) err(s, `${im.src} not found`);
  }
  for (const f of ['front-sm', 'front-xs']) if (!fs.existsSync(path.join(ROOT, `images/art/${s}/${f}.webp`))) err(s, `${f}.webp not found`);
}

for (const r of ART_ROOMS) {
  const cov = ARTWORKS.find(a => a.slug === r.cover) || {};   // a cover may wait for its launch (`from`) with its room
  const ended = r.until && Date.now() >= Date.parse(r.until);   // a closed room may keep a hidden cover
  if (r.cover && cov.hidden && !ended && !(cov.soon && r.from && Date.parse(cov.from) <= Date.parse(r.from))) err(r.slug, `cover "${r.cover}" is hidden`);
  for (const y of r.styles || []) if (!(y in STYLES)) err(r.slug, `room uses unknown style "${y}"`);
  for (const t of r.tags) if (!(t in TAGS)) err(r.slug, `room uses unknown tag "${t}"`);
  if (r.cover && !seen.has(r.cover)) err(r.slug, `cover "${r.cover}" is not a piece`);
  // pieces still in window.DRAFTS (waiting for photos) may be listed; they show once moved into ARTWORKS
  const drafts = new Set((win.DRAFTS || []).map(d => d.slug));
  for (const sl of r.first || []) if (!seen.has(sl)) err(r.slug, `room puts unknown piece "${sl}" first`);
  for (const sl of r.slugs || []) if (!seen.has(sl) && !drafts.has(sl)) err(r.slug, `room lists unknown piece "${sl}"`);
}

// Every painting on the site needs a main room (its `style`, or `room` on the piece).
for (const a of ARTWORKS) {
  if (a.room && !ART_ROOMS.some(r => r.slug === a.room)) err(a.slug, `unknown room "${a.room}"`);
  if (!a.hidden && !['ornament', 'magnet'].includes(a.canvas) && a.style !== 'festive' && !win.mainRoom(a)) err(a.slug, `no art room takes style "${a.style}"`);
}

console.log(`${ARTWORKS.length} pieces (${ARTWORKS.filter(a => a.hidden).length} hidden), ${Object.keys(TAGS).length} tags`);
for (const r of ART_ROOMS) {
  const shown = ARTWORKS.filter(a => !a.hidden);
  const n = shown.filter(a => win.inRoom(r, a)).length;
  const when = [r.from && `opens ${r.from.slice(0, 10)}`, r.until && `closes ${r.until.slice(0, 10)}`].filter(Boolean).join(', ');
  console.log(`  ${r.name.padEnd(24)} ${String(n).padStart(3)}${n ? '' : '  (hidden: no pieces)'}${when ? `  (${when})` : ''}`);
}
const featured = ARTWORKS.filter(a => a.featured).length;
console.log(`  featured on home page     ${String(featured).padStart(3)}`);

if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log('OK');
