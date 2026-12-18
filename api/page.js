// /api/page: serves index.html for a site page with that page's title, description, canonical address, preview image and
// product details already in <head> (see _seo.js), so search engines and link previews see them. vercel.json rewrites
// every page address here as /api/page?r=<path>. Unknown pieces and rooms get status 404.
const fs = require('fs'), path = require('path');
const {renderPage} = require('./_seo');

module.exports = (req, res) => {
  const url = new URL(req.url, 'http://x');
  const r = '/' + String(url.searchParams.get('r') || '').replace(/^\/+/, '').slice(0, 200);
  let out;
  try { out = renderPage(fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8'), r); }
  catch (e) { console.error('page', r, e); out = {status: 200, html: fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8')}; }
  res.statusCode = out.status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // The CDN keeps each page for 10 minutes; a new deploy clears it.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400');
  res.end(out.html);
};
