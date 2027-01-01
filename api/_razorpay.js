// Shared helpers for the Razorpay functions. Files starting with "_" in /api are not deployed as endpoints.
// Keys come only from environment variables (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET); the secret never leaves the server.
const fs = require('fs'), path = require('path'), vm = require('vm');

function keys() {
  // Trim: keys pasted into the Vercel dashboard can pick up stray spaces or line breaks.
  const id = (process.env.RAZORPAY_KEY_ID || '').trim(), secret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  return id && secret ? {id, secret} : null;
}

// The catalogue is the source of truth for prices, so a buyer can never change what they pay.
function data() {
  const win = {};
  vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), 'data', 'artworks.js'), 'utf8'), {window: win});
  return win;
}
function catalogue() { return data().ARTWORKS || []; }
// Canvases the sale leaves at full price (SALE.exclude), whether or not a sale is running now.
const saleExclude = () => (data().SALE || {}).exclude || [];

// The sale running right now (window.SALE in data/artworks.js, between its start and end), or null.
// salePrice rounds the same way as priceNow in index.html, so the site and the charge always match.
function sale(now = Date.now()) {
  const s = data().SALE;
  return s && s.off > 0 && now >= Date.parse(s.start) && now < Date.parse(s.end) ? s : null;
}
// The sale percent for one piece: 0 when there's no sale or its canvas is excluded (SALE.exclude).
const saleOff = (p, s) => s && !(s.exclude || []).includes(p.canvas) ? s.off : 0;
const salePrice = (price, off) => off ? Math.round(Number(price) * (100 - off) / 100) : Number(price);
// Shipping fee for an order whose items come to `total` rupees (window.SHIPPING; same rule as shipFee in index.html).
function shipFee(total) {
  const s = data().SHIPPING;
  return s && s.fee > 0 && total < (Number(s.freeOver) || 0) ? Number(s.fee) : 0;
}

// Delivery times for an order placed now (window.DELIVERY, India only; abroad keeps 5–7 days to dispatch, no arrival date).
function delivery(country, made) {   // made: [min, max] days when the order holds a piece made to order
  const d = data();
  if (made) return {days: made.join('–'), arrives: country && country !== 'IN' || !d.DELIVERY ? '' : d.arrivesBy(undefined, made)};
  return country && country !== 'IN' || !d.DELIVERY ? {days: '5–7', arrives: ''} : {days: d.DELIVERY.dispatch.join('–'), arrives: d.arrivesBy()};
}

// International orders (window.INTL; same rules as intlPrice / intlShip in index.html).
// A piece abroad costs markup × its India price in US dollars, rounded to a tidy price, charged in rupees at usdInr.
const roundUsd = u => u < 10 ? Math.max(1, Math.ceil(u)) : u < 100 ? Math.round((u + 1) / 5) * 5 - 1 : Math.round((u + 1) / 10) * 10 - 1;
function intl() { return data().INTL || null; }
function intlPrice(price, off) {
  const I = intl(); const usd = roundUsd(Number(price) * I.markup / I.usdInr);
  return (off ? Math.round(usd * (100 - off) / 100) : usd) * I.usdInr;
}
// Flat fee by the longest side of the biggest piece; ornaments and magnets on their own ship as small gifts.
const longest = p => (p.canvas === 'magnet' || p.canvas === 'ornament') ? 0 : Math.max(Number(p.size && (p.size.w || p.size.d)) || 0, Number(p.size && (p.size.h || p.size.d)) || 0);
function intlShip(items) {
  const I = intl(); if (!items.length) return 0;
  const big = Math.max(...items.map(longest));
  const fee = big === 0 ? I.ship.gifts : big <= 30 ? I.ship.upTo30 : big <= 40 ? I.ship.upTo40 : I.ship.larger;
  return Math.round(fee / I.usdInr) * I.usdInr;  // whole dollars, like intlShip in index.html
}

// Vercel parses JSON bodies; the local dev server passes a string or object.
function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch (e) { return {}; }
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function razorpay(method, route, k, payload) {
  const r = await fetch('https://api.razorpay.com/v1' + route, {
    method,
    headers: {'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(k.id + ':' + k.secret).toString('base64')},
    body: payload ? JSON.stringify(payload) : undefined
  });
  const j = await r.json().catch(() => ({}));
  return {status: r.status, data: j};
}

// Ornament offers (window.OFFERS / window.offerSplit in data/artworks.js, the same function the site uses).
function offers(items, priceOf, abroad) {
  const d = data(); return d.offerSplit ? d.offerSplit(items, priceOf, abroad) : {freeN: 0, freeOff: 0, bundleN: 0, bundleOff: 0, off: 0};
}

const personalText = (p, t) => { const d = data(); return d.personalText ? d.personalText(p, t) : ''; };
module.exports = {personalText, keys, catalogue, saleExclude, sale, saleOff, offers, salePrice, shipFee, delivery, intl, intlPrice, intlShip, body, send, razorpay};
