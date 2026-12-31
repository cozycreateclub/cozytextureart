// POST /api/create-order  { slugs: [...] (or slug), buyer: { name, email, phone, address, city, pincode }, gift? }
// Creates one Razorpay order for up to MAX_ITEMS paintings (the cart, or a single Buy now) at their catalogue prices
// and returns { order_id, amount, currency, key_id, title }. A sold painting answers 409 with { sold: [slugs] }.
// During a sale (window.SALE) every painting is charged at the sale price, and an order whose sale total reaches
// SALE.freeMagnetOver gets one free magnet: `gift` is a magnet slug or 'surprise'. Both are saved in the order notes.
// The buyer's delivery details ride along as order notes, so they show in the Razorpay dashboard next to the payment.
// GET returns { enabled, mode } so the site knows whether to show Buy now (test keys stay hidden from visitors);
// GET ?mailcheck also reports whether the order-email Gmail sign-in works.
const {keys, catalogue, sale, saleOff, offers, salePrice, shipFee, intl, intlPrice, intlShip, personalText, body, send, razorpay} = require('./_razorpay');
const {mailStatus} = require('./_mail');

const clip = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
const MAX_ITEMS = 10;

module.exports = async (req, res) => {
  const k = keys();
  if (req.method === 'GET') {
    const status = {enabled: !!k, mode: k ? (k.id.startsWith('rzp_live_') ? 'live' : 'test') : null};
    // ?mailcheck signs in to the order-email Gmail account without sending, and reports only ok / error code.
    if (/[?&]mailcheck\b/.test(req.url || '')) status.mail = await mailStatus();
    return send(res, 200, status);
  }
  if (req.method !== 'POST') return send(res, 405, {error: 'Use POST'});
  if (!k) return send(res, 500, {error: 'Payments are not set up yet'});

  const {slug, slugs, gift, texts, buyer = {}} = body(req);
  // Delivery outside India uses the international prices and shipping (window.INTL), and only once she has
  // switched on international card payments (INTL.payOnline); until then those buyers send an order request.
  const country = String(buyer.country || 'IN').toUpperCase().slice(0, 2), abroad = country !== 'IN';
  if (abroad && !(intl() && intl().payOnline)) return send(res, 400, {error: 'International orders are taken by email for now'});
  // A slug may repeat up to the piece's `stock` (ornaments come 2 of each); everything else is one of one.
  const list = (Array.isArray(slugs) ? slugs : [slug]).map(s => String(s || '')).filter(Boolean);
  if (!list.length) return send(res, 400, {error: 'Your cart is empty'});
  if (list.length > MAX_ITEMS) return send(res, 400, {error: `Up to ${MAX_ITEMS} pieces per order, please`});
  const want = [...new Set(list)], count = s => list.filter(x => x === s).length;
  const all = catalogue(), items = [], sold = [];
  for (const s of want) {
    const piece = all.find(a => a.slug === s);
    if (!piece || piece.hidden) return send(res, 404, {error: 'One of these paintings is no longer on the site', sold: [s]});
    if (piece.status !== 'available') { sold.push(piece); continue; }
    const stock = piece.stock > 0 ? piece.stock : 1;
    if (count(s) > stock) return send(res, 409, {error: `Only ${stock} of ${piece.title} ${stock > 1 ? 'are' : 'is'} available.`, sold: []});
    for (let n = 0; n < count(s); n++) items.push(piece);
  }
  if (sold.length) return send(res, 409, {
    error: `${sold.map(p => p.title).join(' and ')} ${sold.length > 1 ? 'have' : 'has'} just found a home, so it's been taken out of your order.`,
    sold: sold.map(p => p.slug)
  });
  // Pieces made with the buyer's own text (`personal`): no payment without a text she can make (window.personalText).
  const own = {};
  for (const p of items) if (p.personal) {
    own[p.slug] = personalText(p, texts && typeof texts === 'object' ? texts[p.slug] : '');
    if (!own[p.slug]) return send(res, 400, {error: `Please check the text for ${p.title}: up to ${p.personal.max} letters or numbers.`});
  }
  const named = p => own[p.slug] ? `${p.title} “${own[p.slug]}”` : p.title, hasOwn = Object.keys(own).length > 0;
  const s = sale(), off = s ? s.off : 0;
  const unit = p => abroad ? intlPrice(p.price, saleOff(p, s)) : salePrice(p.price, saleOff(p, s));
  const cents = items.map(p => Math.round(unit(p) * 100));
  const saleUsed = items.some(p => saleOff(p, s)) ? off : 0;   // ornament-only orders get no sale note
  if (cents.some(c => !Number.isInteger(c) || c < 100)) return send(res, 400, {error: 'One of these paintings has no price yet'});
  // Ornament offers (free ornament with a painting; any 4 ornaments for ₹ 999 in India) come off before shipping.
  const deal = offers(items, unit, abroad);
  const itemsCents = cents.reduce((a, c) => a + c, 0) - Math.round(deal.off * 100), total = itemsCents / 100;
  if (itemsCents < 100) return send(res, 400, {error: 'Please add a piece to pay for'});
  const ship = abroad ? intlShip(items) : shipFee(total), amount = itemsCents + ship * 100;
  // Free magnet: only when the sale total qualifies. A magnet that isn't available (or is in the order) becomes a surprise.
  let giftName = '';
  if (!abroad && s && s.freeMagnetOver > 0 && total >= s.freeMagnetOver) {
    const g = all.find(a => a.slug === String(gift || '') && a.canvas === 'magnet' && a.status === 'available' && !a.hidden && !want.includes(a.slug));
    giftName = g ? g.title : 'Surprise me';
  }
  const slugList = items.map(p => p.slug).join(',');
  if (slugList.length > 255) return send(res, 400, {error: 'Please split this into two orders'});
  // Same delivery checks as the Buy form, so a bad address or number can't reach an order.
  const t = f => clip(buyer[f], 255);
  let phone = t('phone').replace(/\D/g, '');
  if (t('name').replace(/[^\p{L}]/gu, '').length < 2 || /\d/.test(t('name'))) return send(res, 400, {error: 'Please check your name'});
  if (!/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(t('email'))) return send(res, 400, {error: 'Please check your email address'});
  if (t('address').length < 10 || t('address').split(' ').length < 2 || !/\p{L}/u.test(t('address'))) return send(res, 400, {error: 'Please add the full delivery address'});
  if (!/^\p{L}[\p{L} .'-]+$/u.test(t('city'))) return send(res, 400, {error: 'Please check the city name'});
  if (abroad) {
    if (phone.length < 7 || phone.length > 15) return send(res, 400, {error: 'Please add a phone number with its country code'});
    if (!/^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/.test(t('pincode'))) return send(res, 400, {error: 'Please check the postcode'});
    buyer.phone = '+' + phone;
  } else {
    if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2); else if (phone.length === 11 && phone.startsWith('0')) phone = phone.slice(1);
    if (!/^[6-9]\d{9}$/.test(phone)) return send(res, 400, {error: 'Please enter a 10-digit Indian mobile number'});
    if (!/^[1-9]\d{5}$/.test(t('pincode'))) return send(res, 400, {error: 'PIN codes are 6 digits'});
    buyer.phone = '+91 ' + phone;
  }

  const {status, data} = await razorpay('POST', '/orders', k, {
    amount, currency: 'INR', receipt: clip(`${items.length > 1 ? 'cart' + items.length : items[0].slug}-${Date.now()}`, 40),
    notes: {
      // Razorpay takes 15 notes at most, so custom_text ({slug: text}) replaces the item count.
      // slug holds every painting, comma-separated; verify-payment reads it back to list them in the emails.
      painting: clip(items.map(named).join(' + '), 255), slug: slugList, price_inr: String(total + ship), ...(hasOwn ? {custom_text: JSON.stringify(own)} : {items: String(items.length)}), shipping_inr: String(ship),
      ...(saleUsed ? {sale_off: String(saleUsed)} : {}),
      ...(deal.off ? {offer: clip([deal.freeN ? `${deal.freeN} free ornament${deal.freeN > 1 ? 's' : ''} -${deal.freeOff}` : '', deal.bundleN ? `${deal.bundleN} × any-4 bundle -${deal.bundleOff}` : '', deal.setN ? `set price (${(deal.setNames || []).join(', ')}) -${deal.setOff}` : ''].filter(Boolean).join(', '), 255), offer_inr: String(deal.off)} : {}), ...(giftName ? {gift: giftName} : {}),
      name: clip(buyer.name, 255), email: clip(buyer.email, 255), phone: clip(buyer.phone, 255),
      address: clip(buyer.address, 255), city: clip(buyer.city, 255), pincode: clip(buyer.pincode, 20),
      ...(abroad ? {country, region: clip(buyer.region, 60)} : {})
    }
  });
  if (status === 401) return send(res, 401, {error: 'Payment keys were rejected'});
  if (status >= 300 || !data.id) return send(res, 500, {error: (data.error && data.error.description) || 'Could not start the payment'});
  return send(res, 200, {order_id: data.id, amount: data.amount, currency: data.currency, key_id: k.id, title: items.length > 1 ? `${items.length} pieces` : items[0].title, gift: giftName || null, sale_off: saleUsed, shipping: ship, offer_off: deal.off});
};
