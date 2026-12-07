// /api/auth: customer login (2026-12-07).
//   GET                                   { enabled, google: <client id or null>, user: {...} | null }
//   POST {action:'send', email}           emails a 6-digit code (10 minutes, 5 tries); same answer whether or not the email has an account
//   POST {action:'verify', email, code}   checks the code, creates the account on first login, sets the session cookie
//   POST {action:'google', credential}    a Google Identity Services ID token; verified with Google, then the same as verify
//   POST {action:'logout'}
// Needs the store (see _store.js). Google sign-in also needs GOOGLE_CLIENT_ID (a public Web client ID from Google Cloud).
const crypto = require('crypto');
const {body, send} = require('./_razorpay');
const {sendMail} = require('./_mail');
const {configured, isLocal, cmd, getJSON, setJSON} = require('./_store');
const A = require('./_auth');

const googleId = () => (process.env.GOOGLE_CLIENT_ID || '').trim() || null;
const CODE_TTL = 600, CODE_TRIES = 5;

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
      if (!configured()) return send(res, 200, {enabled: false, google: null, user: null});
      const email = await A.sessionEmail(req);
      const u = email ? await A.getUser(email) : null;
      return send(res, 200, {enabled: true, google: googleId(), user: A.publicUser(u)});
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
      const rec = A.okEmail(email) ? await getJSON('code:' + email) : null;
      if (!rec) return send(res, 400, {error: 'That code has expired. Please ask for a new one.'});
      const a = Buffer.from(rec.h), c = Buffer.from(A.sha(email + '|' + code));
      if (code.length !== 6 || !crypto.timingSafeEqual(a, c)) {
        rec.tries = (rec.tries || 0) + 1;
        if (rec.tries >= CODE_TRIES) { await cmd('DEL', 'code:' + email); return send(res, 400, {error: 'Too many wrong tries. Please ask for a new code.'}); }
        const ttl = await cmd('TTL', 'code:' + email);
        await setJSON('code:' + email, rec, ttl > 0 ? ttl : 60);
        return send(res, 400, {error: 'That code isn\'t right. Please check the email and try again.'});
      }
      await cmd('DEL', 'code:' + email);
      const u = await A.ensureUser(email);
      await A.startSession(res, email);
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
