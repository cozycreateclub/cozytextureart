// /api/auth: customer login (2026-12-07).
//   GET                                   { enabled, google: <client id or null>, user: {...} | null }
//   POST {action:'send', email}           emails a 6-digit code (10 minutes, 5 tries); same answer whether or not the email has an account
//   POST {action:'verify', email, code}   checks the code, creates the account on first login, sets the session cookie
//   POST {action:'google', credential}    a Google Identity Services ID token; verified with Google, then the same as verify
//   POST {action:'logout'}
//   Phone login (2026-12-14, SMS via 2Factor, see _sms.js):
//   POST {action:'phone-send', phone}         texts a 6-digit code (10 minutes, 5 tries)
//   POST {action:'phone-verify', phone, code} a number already proven on an account logs straight in ({user});
//                                             otherwise {ticket, match}: match is the masked email of an account that has
//                                             this number in its details or a past order, or null
//   POST {action:'phone-confirm', ticket}     "yes, that's my account": links the number to it and logs in
//   POST {action:'verify', email, code, ticket}  the email login, which also links the ticket's number to that account
// Needs the store (see _store.js). Google sign-in also needs GOOGLE_CLIENT_ID (a public Web client ID from Google Cloud).
const crypto = require('crypto');
const {body, send} = require('./_razorpay');
const {sendMail} = require('./_mail');
const {smsKey, sendSms, codeVia} = require('./_sms');
const {keys, razorpay} = require('./_razorpay');
const {configured, isLocal, cmd, getJSON, setJSON} = require('./_store');
const A = require('./_auth');

const googleId = () => (process.env.GOOGLE_CLIENT_ID || '').trim() || null;
const CODE_TTL = 600, CODE_TRIES = 5, TICKET_TTL = 900, SMS_PER_DAY = 300;
// Phone login (user, 2026-12-18): 'test' = only for visitors who opened the site with ?phonetest (the page then sends
// phonetest with its requests), so it can be tried on the live site before customers see it. true = everyone, false = off.
// Codes go by voice call until TWOFACTOR_TEMPLATE is set (see _sms.js).
const PHONE_LOGIN = 'test';
const wantsTest = (req, b) => /[?&]phonetest\b/.test(req.url || '') || !!(b && b.phonetest);
const phoneOn = (req, b) => (PHONE_LOGIN === true || (PHONE_LOGIN === 'test' && wantsTest(req, b))) && (!!smsKey() || isLocal());

// Checks a stored code record; returns null when right, else the error to show (and counts the wrong try).
async function checkCode(key, subject, code, what) {
  const rec = await getJSON(key);
  if (!rec) return 'That code has expired. Please ask for a new one.';
  const a = Buffer.from(rec.h), c = Buffer.from(A.sha(subject + '|' + code));
  if (code.length === 6 && crypto.timingSafeEqual(a, c)) { await cmd('DEL', key); return null; }
  rec.tries = (rec.tries || 0) + 1;
  if (rec.tries >= CODE_TRIES) { await cmd('DEL', key); return 'Too many wrong tries. Please ask for a new code.'; }
  const ttl = await cmd('TTL', key);
  await setJSON(key, rec, ttl > 0 ? ttl : 60);
  return `That code isn't right. Please check the ${what} and try again.`;
}

// The email of the most recent paid order whose phone was this number (Razorpay keeps the buyer's contact), or null.
async function orderEmailFor(phone) {
  const k = keys();
  if (!k) return null;
  for (let page = 0; page < 5; page++) {
    const {status, data} = await razorpay('GET', `/payments?count=100&skip=${page * 100}`, k);
    if (status !== 200 || !data || !Array.isArray(data.items)) break;
    const hit = data.items.find(p => ['captured', 'refunded'].includes(p.status) && A.normPhone(p.contact) === phone && A.okEmail(A.normEmail(p.email)));
    if (hit) return A.normEmail(hit.email);
    if (data.items.length < 100) break;
  }
  return null;
}

// Links a proven number to an account: phone login then goes straight in, and blank account phone is filled.
async function linkPhone(phone, email) {
  await cmd('SET', 'phone:' + phone, email);
  const u = await A.ensureUser(email, {phone});
  return u;
}
async function takeTicket(ticket) {
  if (!ticket || String(ticket).length > 100) return null;
  const k = 'pticket:' + A.sha(ticket), t = await getJSON(k);
  if (t) await cmd('DEL', k);
  return t;
}

async function verifyGoogle(credential) {
  const id = googleId();
  if (!id || !credential || String(credential).length > 4096) return null;
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
  if (!r.ok) return null;
  const t = await r.json().catch(() => ({}));
  const okIss = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  if (t.aud !== id || !okIss || String(t.email_verified) !== 'true' || Number(t.exp) * 1000 < Date.now()) return null;
  return {email: A.normEmail(t.email), name: String(t.name || '').slice(0, 80)};
}

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      if (!configured()) return send(res, 200, {enabled: false, google: null, phone: false, user: null});
      const email = await A.sessionEmail(req);
      const u = email ? await A.getUser(email) : null;
      return send(res, 200, {enabled: true, google: googleId(), phone: phoneOn(req), phoneVia: codeVia(), user: A.publicUser(u)});
    }
    if (req.method !== 'POST') return send(res, 405, {error: 'Use POST'});
    if (!A.jsonPost(req)) return send(res, 415, {error: 'Send JSON'});
    if (!configured()) return send(res, 503, {error: 'Accounts are not set up yet'});
    const b = body(req), action = b.action;

    if (action === 'logout') { await A.endSession(req, res); return send(res, 200, {ok: true}); }

    if (action === 'send') {
      const email = A.normEmail(b.email);
      if (!A.okEmail(email)) return send(res, 400, {error: 'Please check your email address'});
      if (!(await A.underLimit('send', email, 5, 3600)) || !(await A.underLimit('sendip', A.clientIp(req), 20, 3600)))
        return send(res, 429, {error: 'Too many codes asked for. Please try again in an hour.'});
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
      await setJSON('code:' + email, {h: A.sha(email + '|' + code), tries: 0}, CODE_TTL);
      const sent = await sendMail({to: email, subject: `${code} is your Cozy Texture Art login code`,
        text: `Your login code is ${code}\n\nIt works for 10 minutes. If you didn't ask for it, you can ignore this email.\n\nCozy Texture Art · https://www.cozytextureart.com`,
        html: `<div style="max-width:480px;padding:24px;background:#F7F4EF;font:15px/1.6 Georgia,serif;color:#2B2622"><p style="margin:0 0 12px">Your login code is</p><p style="margin:0 0 16px;font:600 32px/1 Georgia,serif;letter-spacing:.2em">${code}</p><p style="margin:0 0 12px">It works for 10 minutes. If you didn't ask for it, you can ignore this email.</p><p style="margin:0;color:#7A7067">Cozy Texture Art</p></div>`});
      if (!sent) {
        // Local dev without Gmail set up: show the code in the dev server's terminal only, never in the response.
        if (isLocal()) { console.log(`[dev] login code for ${email}: ${code}`); return send(res, 200, {ok: true}); }
        await cmd('DEL', 'code:' + email);
        return send(res, 502, {error: 'The code email could not be sent. Please try again, or use Google.'});
      }
      return send(res, 200, {ok: true});
    }

    if (action === 'verify') {
      const email = A.normEmail(b.email), code = String(b.code || '').replace(/\D/g, '');
      if (!A.okEmail(email)) return send(res, 400, {error: 'That code has expired. Please ask for a new one.'});
      const err = await checkCode('code:' + email, email, code, 'email');
      if (err) return send(res, 400, {error: err});
      const t = await takeTicket(b.ticket);
      const u = t && t.phone ? await linkPhone(t.phone, email) : await A.ensureUser(email);
      await A.startSession(res, email);
      return send(res, 200, {user: A.publicUser(u), linked: !!(t && t.phone)});
    }

    if (action === 'phone-send') {
      const phone = A.normPhone(b.phone);
      if (!phone) return send(res, 400, {error: 'Please enter a 10-digit Indian mobile number'});
      if (!phoneOn(req, b)) return send(res, 503, {error: 'Phone login isn\'t ready yet. Please use your email.'});
      if (!(await A.underLimit('sms', phone, 5, 3600)) || !(await A.underLimit('smsip', A.clientIp(req), 10, 3600)))
        return send(res, 429, {error: 'Too many codes asked for. Please try again in an hour, or use your email.'});
      // A cap on texts a day, so a flood of requests can't spend the 2Factor credit.
      if (!(await A.underLimit('smsday', new Date().toISOString().slice(0, 10), SMS_PER_DAY, 86400)))
        return send(res, 429, {error: 'Phone codes are busy right now. Please use your email.'});
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
      await setJSON('pcode:' + phone, {h: A.sha(phone + '|' + code), tries: 0}, CODE_TTL);
      if (!(await sendSms(phone, code))) {
        if (isLocal() && !smsKey()) { console.log(`[dev] phone code for ${phone}: ${code}`); return send(res, 200, {ok: true}); }
        await cmd('DEL', 'pcode:' + phone);
        return send(res, 502, {error: 'The code could not be sent. Please try again, or use your email.'});
      }
      return send(res, 200, {ok: true, via: codeVia()});
    }

    if (action === 'phone-verify') {
      const phone = A.normPhone(b.phone), code = String(b.code || '').replace(/\D/g, '');
      if (!phone) return send(res, 400, {error: 'That code has expired. Please ask for a new one.'});
      const err = await checkCode('pcode:' + phone, phone, code, 'text');
      if (err) return send(res, 400, {error: err});
      const linked = await cmd('GET', 'phone:' + phone);
      if (linked) {
        const u = await A.ensureUser(linked, {phone});
        await A.startSession(res, linked);
        return send(res, 200, {user: A.publicUser(u)});
      }
      const cand = (await cmd('GET', 'phint:' + phone)) || await orderEmailFor(phone).catch(() => null);
      const ticket = crypto.randomBytes(24).toString('base64url');
      await setJSON('pticket:' + A.sha(ticket), {phone, cand: cand || null}, TICKET_TTL);
      return send(res, 200, {ticket, match: cand ? A.maskEmail(cand) : null});
    }

    if (action === 'phone-confirm') {
      const t = await takeTicket(b.ticket);
      if (!t || !t.cand) return send(res, 400, {error: 'That took too long. Please ask for a new code.'});
      const u = await linkPhone(t.phone, t.cand);
      await A.startSession(res, t.cand);
      return send(res, 200, {user: A.publicUser(u)});
    }

    if (action === 'google') {
      if (!(await A.underLimit('google', A.clientIp(req), 30, 3600))) return send(res, 429, {error: 'Please try again in a little while.'});
      const g = await verifyGoogle(b.credential);
      if (!g || !A.okEmail(g.email)) return send(res, 400, {error: 'Google sign-in didn\'t work. Please try again, or use an email code.'});
      const u = await A.ensureUser(g.email, {name: g.name});
      if (!u.google) { u.google = true; await setJSON('user:' + g.email, u); }
      await A.startSession(res, g.email);
      return send(res, 200, {user: A.publicUser(u)});
    }

    return send(res, 400, {error: 'Unknown action'});
  } catch (e) {
    console.error('auth', e && e.message);
    return send(res, e.status || 500, {error: e.status === 503 ? e.message : 'Something went wrong. Please try again.'});
  }
};
