// GET /api/geo → { country, rates }
// country: the visitor's country from Vercel's IP lookup (x-vercel-ip-country), e.g. "IN" or "US"; ?country=XX overrides
// it for testing. rates: units of each currency per 1 US dollar, from the free open.er-api.com feed (no key), kept in
// memory for 6 hours, with rough fallback rates if the feed is down. The site uses them only to show prices; the card is
// always charged in rupees (see window.INTL in data/artworks.js). Nothing about the visitor is sent anywhere.
const CURRENCIES = ['USD', 'GBP', 'EUR', 'AED', 'AUD', 'CAD', 'SGD', 'NZD', 'CHF', 'SEK', 'NOK', 'DKK', 'JPY', 'HKD', 'MYR',
  'SAR', 'QAR', 'KWD', 'BHD', 'OMR', 'ZAR', 'NPR', 'LKR', 'BDT', 'THB', 'INR'];
const FALLBACK = {USD: 1, GBP: 0.79, EUR: 0.92, AED: 3.67, AUD: 1.52, CAD: 1.38, SGD: 1.34, NZD: 1.68, CHF: 0.88, SEK: 10.6,
  NOK: 10.9, DKK: 6.9, JPY: 150, HKD: 7.8, MYR: 4.5, SAR: 3.75, QAR: 3.64, KWD: 0.31, BHD: 0.376, OMR: 0.385, ZAR: 18.2,
  NPR: 135, LKR: 300, BDT: 120, THB: 35, INR: 88};
let cache = null;

async function rates() {
  if (cache && Date.now() - cache.at < 6 * 3600e3) return cache.rates;
  try {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch('https://open.er-api.com/v6/latest/USD', {signal: ctl.signal});
    clearTimeout(timer);
    const j = await r.json();
    if (j && j.result === 'success' && j.rates) {
      const out = {};
      for (const c of CURRENCIES) out[c] = Number(j.rates[c]) || FALLBACK[c];
      cache = {at: Date.now(), rates: out};
      return out;
    }
  } catch (e) { /* fall through to the rough rates */ }
  return FALLBACK;
}

module.exports = async (req, res) => {
  const q = new URL(req.url || '/', 'http://x').searchParams.get('country');
  const head = req.headers && (req.headers['x-vercel-ip-country'] || '');
  const country = String(q || head || 'IN').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'IN';
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  // private: the answer depends on the visitor's country, so shared caches must not keep it.
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.end(JSON.stringify({country, rates: await rates()}));
};
