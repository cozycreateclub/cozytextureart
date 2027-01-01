// What Google (and link previews on WhatsApp, Instagram, Facebook) see for each page, before any code runs (user, 2026-12-18).
// headFor(path) gives the title, description, main address (canonical), preview image, whether to index it, and
// product details for painting and ornament pages. api/page.js puts these into index.html; index.html keeps them in
// step on in-page route changes (setHead). Files starting with "_" in /api are not deployed as endpoints.
const fs = require('fs'), path = require('path'), vm = require('vm');
const {sale, saleOff, salePrice} = require('./_razorpay');

const {renderBody} = require('./_ssr');

const SITE = 'https://www.cozytextureart.com', ARTIST = 'Cozy Texture Art';
const HOME_DESC = 'Hand-sculpted texture art in soft pastels: one-of-one pieces built in layers of texture paste, painted and sealed by Cozy Texture Art.';
const HOME_IMG = '/images/art/gingham-garden/front.webp';

function load(file) { const win = {}; vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), 'data', file), 'utf8'), {window: win}); return win; }
const clip = (s, n = 158) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:.\s]+$/, '') + '…'; };
const dims = (p, d) => d && d.sizeText ? d.sizeText(p) : '';   // same text as the site
const isOrn = p => p.canvas === 'ornament' || p.canvas === 'magnet';

function headFor(pathname) {
  const d = load('artworks.js'), pol = load('policies.js').POLICIES || [];
  const parts = String(pathname || '/').replace(/\/+$/, '').split('/').filter(Boolean);
  const page = (title, desc, extra = {}) => ({title: title ? `${title} · ${ARTIST}` : ARTIST, desc: clip(desc || HOME_DESC),
    canonical: SITE + (parts.length ? '/' + parts.join('/') : '/'), image: HOME_IMG, index: true, status: 200, ...extra});
  const missing = () => page('Page not found', '', {index: false, status: 404});
  const [a, b] = parts;
  if (!a) return page('', HOME_DESC, {title: `${ARTIST} · Hand-sculpted texture art`});
  if (a === 'art') {
    const p = (d.ARTWORKS || []).find(x => x.slug === b);
    if (!p || p.soon) return missing();   // `soon`: waiting for its launch date (`from`)
    const xmas = !(d.seasonOver && d.seasonOver()), kind = isOrn(p) ? `hand-sculpted ${xmas ? 'Christmas' : 'hanging'} ornament` : 'hand-sculpted texture painting';
    const desc = `${p.title}, a ${kind}${dims(p, d) ? `, ${dims(p, d)}` : ''}. ${p.concept || p.holds || ''}`;
    const img = p.images && p.images.front && p.images.front.src || HOME_IMG;
    const s = sale(), price = p.price ? salePrice(p.price, saleOff(p, s)) : 0;
    const product = {'@context': 'https://schema.org', '@type': 'Product', name: p.title, description: clip(p.concept || desc, 500),
      image: [SITE + img], brand: {'@type': 'Brand', name: ARTIST}, url: `${SITE}/art/${p.slug}`,
      ...(p.size ? {size: dims(p, d), width: {'@type': 'QuantitativeValue', value: p.size.w || p.size.d, unitCode: 'CMT'}, height: {'@type': 'QuantitativeValue', value: p.size.h || p.size.d, unitCode: 'CMT'}} : {}),
      ...(price ? {offers: {'@type': 'Offer', price: String(price), priceCurrency: 'INR', url: `${SITE}/art/${p.slug}`,
        availability: p.status === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut', itemCondition: 'https://schema.org/NewCondition'}} : {})};
    return page(isOrn(p) ? `${p.title}, ${xmas ? 'Christmas' : 'hanging'} ornament` : `${p.title}, texture art`, desc,
      {image: img, index: !p.hidden, type: 'product', product});
  }
  if (a === 'collection') {
    if (!b) return page('Collection', 'Every hand-sculpted texture painting by Cozy Texture Art, in soft pastels, florals and seascapes. One of one, made in India.');
    if (b === 'all') return page('All pieces', 'All hand-sculpted texture paintings and ornaments by Cozy Texture Art, newest first.');
    const r = (d.ART_ROOMS || []).find(x => (x.slug === b || (x.aliases || []).includes(b)) && (!d.roomOn || d.roomOn(x)));
    // Renamed rooms (aliases) answer at their old address, with the new one as canonical.
    return r ? page(r.name, `${r.sub ? r.sub + '. ' : ''}${r.text || ''}`, {canonical: `${SITE}/collection/${r.slug}`}) : missing();
  }
  if (a === 'about') return page('About the artist', 'Meet the artist behind Cozy Texture Art: every piece is sculpted by hand with a palette knife, layer by layer, in soft pastel colours.');
  if (a === 'ornaments' && !(d.ARTWORKS || []).some(x => isOrn(x) && !x.hidden)) return missing();
  if (a === 'custom-names') return page('Custom name paintings', 'A name you choose, sculpted in texture paste with flowers, arches or scales: for a nursery, a welcome board, a name plate or a gift. From ₹ 2,499; the canvas size sets the price. Made in 7–10 days by Cozy Texture Art.');
  if (a === 'size-guide') return page('Size guide', 'Canvas sizes drawn to scale above a sofa: 20 cm round (8 in), 30 × 40 cm (12 × 16 in), 40 × 50 cm (16 × 20 in) and 50 × 40 cm (20 × 16 in), with where each one fits best.');
  if (a === 'ornaments') return d.seasonOver && d.seasonOver()
    ? page('Hanging ornaments', 'Hand-sculpted hanging baubles in texture paste, 7.5 cm (3 in): florals, tides and soft patterns. Only one or two of each design.')
    : page('Christmas ornaments', 'Hand-sculpted Christmas ornaments in texture paste, 7.5 cm (3 in), only one or two of each design. Any 4 for ₹ 999 in India.');
  if (a === 'gifts') return page('Gifts under ₹ 2,000', 'Small hand-sculpted texture art gifts under ₹ 2,000: mini paintings that are easy to wrap, with free delivery in India from ₹ 999.');
  if (['cart', 'account', 'wishlist'].includes(a)) return page({cart: 'Your cart', account: 'Your account', wishlist: 'Your wishlist'}[a], '', {index: false});
  const po = pol.find(x => x.slug === a);
  if (po) return page(po.title, po.intro || '');
  return missing();
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Who the site is (home page) and where a page sits (breadcrumbs, every other indexed page).
function structured(h) {
  if (!h.index || h.status !== 200) return [];
  const parts = h.canonical.slice(SITE.length).split('/').filter(Boolean), ld = o => ({'@context': 'https://schema.org', ...o});
  if (!parts.length) return [
    ld({'@type': 'Organization', '@id': SITE + '/#studio', name: ARTIST, url: SITE + '/', logo: SITE + '/images/artist/avatar.webp', description: HOME_DESC,
      founder: {'@type': 'Person', name: 'Priyanka Meena'}, sameAs: ['https://www.instagram.com/cozytextureart/']}),
    ld({'@type': 'WebSite', name: ARTIST, url: SITE + '/', publisher: {'@id': SITE + '/#studio'}})];
  const own = h.title.replace(` · ${ARTIST}`, '').replace(/, (texture art|(hanging|Christmas) ornament)$/, '');
  const trail = [['Home', '/'], ...(parts[0] === 'art' || parts.length > 1 ? [['Collection', '/collection']] : []), [own, '/' + parts.join('/')]];
  return [ld({'@type': 'BreadcrumbList', itemListElement: trail.map(([name, to], i) => ({'@type': 'ListItem', position: i + 1, name, item: SITE + to}))})];
}
// Replace everything between <!--seo--> and <!--/seo--> in index.html's <head>.
function renderHead(h) {
  const img = SITE + h.image;
  return [`<title>${esc(h.title)}</title>`,
    `<meta name="description" content="${esc(h.desc)}">`,
    `<link rel="canonical" href="${esc(h.canonical)}">`,
    `<meta name="robots" content="${h.index ? 'index, follow' : 'noindex, follow'}">`,
    `<meta property="og:site_name" content="${ARTIST}">`,
    `<meta property="og:type" content="${h.type || 'website'}">`,
    `<meta property="og:title" content="${esc(h.title)}">`,
    `<meta property="og:description" content="${esc(h.desc)}">`,
    `<meta property="og:url" content="${esc(h.canonical)}">`,
    `<meta property="og:image" content="${esc(img)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ...[h.product, ...structured(h)].filter(Boolean).map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`)].filter(Boolean).join('\n');
}
function renderPage(html, pathname) {
  const h = headFor(pathname);
  // The page content goes between <!--pre--> and <!--/pre--> (api/_ssr.js). Not for pages about the visitor (cart…) or 404s.
  const body = h.index && h.status === 200 ? renderBody(html, pathname) : '';
  return {status: h.status, html: html.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, () => `<!--seo-->\n${renderHead(h)}\n<!--/seo-->`)
    .replace(/<!--pre-->[\s\S]*?<!--\/pre-->/, () => `<!--pre-->${body ? `<div id="boot" class="over">${ARTIST}</div><div id="pre">${body}</div>` : `<div id="boot">${ARTIST}</div>`}<!--/pre-->`)};
}
module.exports = {headFor, renderHead, renderPage, SITE};
