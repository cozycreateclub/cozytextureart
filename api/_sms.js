// Phone login codes by SMS through 2Factor.in (user, 2026-12-14: about ₹0.20 a code, prepaid).
// Needs Vercel env var TWOFACTOR_API_KEY (from the 2Factor dashboard). TWOFACTOR_TEMPLATE is optional: the name of an
// approved OTP template in 2Factor; without it 2Factor uses its own default OTP message.
// API: GET https://2factor.in/API/V1/<key>/SMS/<91XXXXXXXXXX>/<code>[/<template>] → {"Status":"Success","Details":"<session id>"}
const smsKey = () => (process.env.TWOFACTOR_API_KEY || '').trim() || null;

async function sendSms(phone, code) {
  const key = smsKey();
  if (!key) return false;
  const tpl = (process.env.TWOFACTOR_TEMPLATE || '').trim();
  const url = `https://2factor.in/API/V1/${encodeURIComponent(key)}/SMS/91${phone}/${code}` + (tpl ? '/' + encodeURIComponent(tpl) : '');
  try {
    const r = await fetch(url, {signal: AbortSignal.timeout(10000)});
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.Status === 'Success') return true;
    console.error('2factor', r.status, j.Status, String(j.Details || '').slice(0, 120));
  } catch (e) { console.error('2factor', e && e.message); }
  return false;
}

module.exports = {smsKey, sendSms};
