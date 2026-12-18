// Phone login codes through 2Factor.in (user, 2026-12-14: about ₹0.20 a code, prepaid).
// Needs Vercel env var TWOFACTOR_API_KEY (from the 2Factor dashboard).
// Without TWOFACTOR_TEMPLATE the code goes as a VOICE call (user, 2026-12-18): plain SMS isn't delivered in India until a
// DLT-approved template and sender exist, and 2Factor stopped falling back to calls on its own (2026-12-15).
// With TWOFACTOR_TEMPLATE (the exact name of an approved OTP template in 2Factor) it goes as an SMS.
// API: GET  https://2factor.in/API/V1/<key>/SMS/91XXXXXXXXXX/<code>/<template>
//      POST https://2factor.in/API/V1/<key>/VOICE/91XXXXXXXXXX/<code>   → {"Status":"Success","Details":"<session id>"}
const smsKey = () => (process.env.TWOFACTOR_API_KEY || '').trim() || null;
const smsTemplate = () => (process.env.TWOFACTOR_TEMPLATE || '').trim() || null;
const codeVia = () => smsTemplate() ? 'sms' : 'voice';

async function sendSms(phone, code) {
  const key = smsKey();
  if (!key) return false;
  const tpl = smsTemplate(), base = `https://2factor.in/API/V1/${encodeURIComponent(key)}`;
  const url = tpl ? `${base}/SMS/91${phone}/${code}/${encodeURIComponent(tpl)}` : `${base}/VOICE/91${phone}/${code}`;
  try {
    const r = await fetch(url, {method: tpl ? 'GET' : 'POST', signal: AbortSignal.timeout(10000)});
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.Status === 'Success') { console.log('2factor ok', codeVia(), String(j.Details || '').slice(0, 60)); return true; }
    console.error('2factor', codeVia(), r.status, j.Status, String(j.Details || '').slice(0, 120));
  } catch (e) { console.error('2factor', codeVia(), e && e.message); }
  return false;
}

module.exports = {smsKey, sendSms, codeVia};
