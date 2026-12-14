// Customer accounts (2026-12-07): sessions, user records and request checks shared by api/auth.js and api/account.js.
// Keys in the store (see _store.js):
//   user:<email>        {email, name, phone, address, city, pincode, created, google}   (email is lower-case)
//   wish:<email>        ["slug", ...]                                                   the wishlist
//   sess:<sha256(tok)>  "<email>", expires after SESSION_DAYS                           the cookie holds tok only
//   code:<email>        {h: sha256(email|code), tries}, expires after 10 minutes        email login codes
//   pcode:<phone>       {h: sha256(phone|code), tries}, expires after 10 minutes        SMS login codes (phone = 10 digits)
//   phone:<phone>       "<email>"   a number proven by an SMS code, linked to that account (phone login goes straight in)
//   phint:<phone>       "<email>"   a number typed into account details (not proven): phone login offers that account
//   pticket:<sha(t)>    {phone, cand}, 15 minutes: a proven number waiting to be linked to an email
//   rl:<what>:<who>     counters for rate limits
//   orders:<email>      cached order list from Razorpay, 10 minutes
const crypto = require('crypto');
const {cmd, getJSON, setJSON, isLocal} = require('./_store');

const COOKIE = 'cozy_sess', SESSION_DAYS = 60;
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const normEmail = e => String(e || '').trim().toLowerCase();
// A 10-digit Indian mobile (6-9 first), from +91 / 0 / spaced forms; '' if it isn't one.
function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2); else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
}
// pr•••@gmail.com: enough for someone to recognise their own email, not enough to learn a stranger's.
const maskEmail = e => { const [u, d] = String(e).split('@'); return (u.length <= 2 ? u[0] : u.slice(0, 2)) + '•••@' + d; };
const okEmail = e => /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(e) && e.length <= 254;

function cookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function setCookie(res, value, maxAge) {
  // Secure everywhere except the plain-http local dev server.
  const secure = isLocal() ? '' : '; Secure';
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`);
}

async function startSession(res, email) {
  const tok = crypto.randomBytes(32).toString('base64url');
  await cmd('SET', 'sess:' + sha(tok), email, 'EX', String(SESSION_DAYS * 86400));
  setCookie(res, tok, SESSION_DAYS * 86400);
}
async function endSession(req, res) {
  const tok = cookies(req)[COOKIE];
  if (tok) await cmd('DEL', 'sess:' + sha(tok));
  setCookie(res, '', 0);
}
// The logged-in email, or null.
async function sessionEmail(req) {
  const tok = cookies(req)[COOKIE];
  if (!tok || tok.length > 100) return null;
  return (await cmd('GET', 'sess:' + sha(tok))) || null;
}

const PROFILE = ['name', 'phone', 'address', 'city', 'pincode'];
async function getUser(email) { return (await getJSON('user:' + email)) || null; }
async function ensureUser(email, extra = {}) {
  const u = (await getUser(email)) || {email, name: '', phone: '', address: '', city: '', pincode: '', created: new Date().toISOString()};
  for (const [k, v] of Object.entries(extra)) if (v && !u[k]) u[k] = v;
  await setJSON('user:' + email, u);
  return u;
}
const publicUser = u => u && ({email: u.email, ...Object.fromEntries(PROFILE.map(k => [k, u[k] || ''])), google: !!u.google});

// Counts hits on rl:<what>:<who> in a window; true while under the limit.
async function underLimit(what, who, max, windowSec) {
  const k = `rl:${what}:${sha(who).slice(0, 24)}`;
  const n = await cmd('INCR', k);
  if (n === 1) await cmd('EXPIRE', k, String(windowSec));
  return n <= max;
}

// POSTs must be JSON: a plain cross-site form can't send that without a preflight, so this blocks CSRF along with SameSite.
const jsonPost = req => /application\/json/i.test(req.headers['content-type'] || '');
const clientIp = req => String(req.headers['x-forwarded-for'] || req.socket && req.socket.remoteAddress || '').split(',')[0].trim() || 'unknown';

module.exports = {sha, normEmail, normPhone, maskEmail, okEmail, startSession, endSession, sessionEmail, getUser, ensureUser, publicUser, PROFILE, underLimit, jsonPost, clientIp};
