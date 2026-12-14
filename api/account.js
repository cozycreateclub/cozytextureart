// /api/account: the logged-in customer's details, wishlist and orders (2026-12-07). Every call needs the session cookie.
//   GET                                     { user, wishlist: [slugs] }
//   GET ?orders                             { orders: [...] } paid orders for the account's email, looked up in Razorpay
//   POST {action:'profile', name, phone, address, city, pincode}   saves delivery details (blank fields allowed)
//   POST {action:'wishlist', slugs:[...]}   replaces the wishlist (unknown slugs dropped, up to 200)
//   POST {action:'delete'}                  deletes the account, its wishlist and its sessions' cookie (orders stay in Razorpay)
const {keys, catalogue, body, send, razorpay} = require('./_razorpay');
const {configured, cmd, getJSON, setJSON} = require('./_store');
const A = require('./_auth');

const clip = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
const WISH_MAX = 200, ORDER_CACHE = 600, PAGES = 5;

// Same rules as the delivery form (checkBuyer in index.html and create-order), but every field may be left blank.
function checkProfile(b) {
  const p = {name: clip(b.name, 80), address: clip(b.address, 255), city: clip(b.city, 60), pincode: clip(b.pincode, 6)};
  let phone = String(b.phone || '').replace(/\D/g, '');
  if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2); else if (phone.length === 11 && phone.startsWith('0')) phone = phone.slice(1);
  p.phone = phone;
  if (p.name && (p.name.replace(/[^A-Za-z]/g, '').length < 2 || /\d/.test(p.name))) return {error: 'Please check your name'};
  if (phone && !/^[6-9]\d{9}$/.test(phone)) return {error: 'Please enter a 10-digit Indian mobile number'};
  if (p.address && (p.address.length < 10 || p.address.split(' ').length < 2 || !/[A-Za-z]/.test(p.address))) return {error: 'Please add the full delivery address'};
  if (p.city && !/^[A-Za-z][A-Za-z .'-]+$/.test(p.city)) return {error: 'Please check the city name'};
  if (p.pincode && !/^[1-9]\d{5}$/.test(p.pincode)) return {error: 'PIN codes are 6 digits'};
  return {p};
}

// Paid orders for this email: scans the most recent Razorpay payments (newest first) and keeps the ones paid with it.
async function ordersFor(email) {
  const cached = await getJSON('orders:' + email);
  if (cached) return cached;
  const k = keys();
  if (!k) return [];
  const cat = catalogue(), out = [];
  for (let page = 0; page < PAGES; page++) {
    const {status, data} = await razorpay('GET', `/payments?count=100&skip=${page * 100}`, k);
    if (status !== 200 || !data || !Array.isArray(data.items)) break;
    for (const pmt of data.items) {
      if (A.normEmail(pmt.email) !== email || !['captured', 'refunded'].includes(pmt.status)) continue;
      let slugs = String((pmt.notes && pmt.notes.slug) || '');
      if (!slugs && pmt.order_id) { const o = await razorpay('GET', '/orders/' + pmt.order_id, k); slugs = String((o.data && o.data.notes && o.data.notes.slug) || ''); }
      const items = slugs.split(',').filter(Boolean).map(s => { const a = cat.find(x => x.slug === s); return {slug: s, title: a ? a.title : s}; });
      const refunded = pmt.status === 'refunded' || pmt.refund_status === 'full';
      out.push({id: pmt.id, date: new Date(pmt.created_at * 1000).toISOString(), amount: pmt.amount / 100, items,
        status: refunded ? 'Refunded' : pmt.refund_status === 'partial' ? 'Partly refunded' : 'Paid', test: k.id.startsWith('rzp_test_')});
    }
    if (data.items.length < 100) break;
  }
  await setJSON('orders:' + email, out, ORDER_CACHE);
  return out;
}

module.exports = async (req, res) => {
  try {
    if (!configured()) return send(res, 503, {error: 'Accounts are not set up yet'});
    const email = await A.sessionEmail(req);
    if (!email) return send(res, 401, {error: 'Please log in'});

    if (req.method === 'GET') {
      if (/[?&]orders\b/.test(req.url || '')) return send(res, 200, {orders: await ordersFor(email)});
      const [u, wish] = await Promise.all([A.getUser(email), getJSON('wish:' + email)]);
      return send(res, 200, {user: A.publicUser(u || await A.ensureUser(email)), wishlist: wish || []});
    }
    if (req.method !== 'POST') return send(res, 405, {error: 'Use POST'});
    if (!A.jsonPost(req)) return send(res, 415, {error: 'Send JSON'});
    const b = body(req);

    if (b.action === 'profile') {
      const {p, error} = checkProfile(b);
      if (error) return send(res, 400, {error});
      const u = (await A.getUser(email)) || await A.ensureUser(email);
      Object.assign(u, p, {updated: new Date().toISOString()});
      await setJSON('user:' + email, u);
      // Phone login then offers this account for this number (it isn't proven until an SMS code is used).
      if (p.phone) await cmd('SET', 'phint:' + p.phone, email);
      return send(res, 200, {user: A.publicUser(u)});
    }
    if (b.action === 'wishlist') {
      const all = new Set(catalogue().filter(a => !a.hidden).map(a => a.slug));
      const slugs = [...new Set((Array.isArray(b.slugs) ? b.slugs : []).map(String))].filter(s => all.has(s)).slice(0, WISH_MAX);
      await setJSON('wish:' + email, slugs);
      return send(res, 200, {wishlist: slugs});
    }
    if (b.action === 'delete') {
      const u = await A.getUser(email), ph = u && A.normPhone(u.phone), gone = ['user:' + email, 'wish:' + email, 'orders:' + email];
      if (ph) for (const k of ['phone:' + ph, 'phint:' + ph]) if ((await cmd('GET', k)) === email) gone.push(k);
      await cmd('DEL', ...gone);
      await A.endSession(req, res);
      return send(res, 200, {ok: true});
    }
    return send(res, 400, {error: 'Unknown action'});
  } catch (e) {
    console.error('account', e && e.message);
    return send(res, e.status || 500, {error: e.status === 503 ? e.message : 'Something went wrong. Please try again.'});
  }
};
