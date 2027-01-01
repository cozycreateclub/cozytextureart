// POST /api/verify-payment  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
// Checks HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET) against Razorpay's signature. Only a match counts as paid;
// it then emails the buyer a confirmation and the studio the order (see _mail.js) and returns the order details.
const crypto = require('crypto');
const {keys, catalogue, saleExclude, salePrice, saleOff, body, send, razorpay} = require('./_razorpay');
const {sendMail, orderEmails} = require('./_mail');
const store = require('./_store');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, {error: 'Use POST'});
  const k = keys();
  if (!k) return send(res, 500, {error: 'Payments are not set up yet'});

  const {razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature} = body(req);
  if (!orderId || !paymentId || !signature) return send(res, 400, {error: 'Missing payment details'});

  const expected = crypto.createHmac('sha256', k.secret).update(orderId + '|' + paymentId).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return send(res, 400, {error: 'Payment could not be verified'});

  const order = await razorpay('GET', '/orders/' + encodeURIComponent(orderId), k);
  const notes = (order.data && order.data.notes) || {};
  const amount = order.data && order.data.amount;
  const site = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'www.cozytextureart.com');
  // One order can hold several paintings (the cart): notes.slug lists them comma-separated.
  const cat = catalogue();
  let own = {}; try { own = JSON.parse(notes.custom_text || '{}') || {}; } catch (e) {}   // {slug: the buyer's text}
  const items = String(notes.slug || '').split(',').filter(Boolean).map(s => {
    const a = cat.find(x => x.slug === s) || {};
    // The price actually charged: notes.sale_off is the sale percent at the time of the order.
    // Canvases the sale leaves out (SALE.exclude: ornaments, magnets) were charged their normal price.
    const off = saleOff(a, {off: Number(notes.sale_off) || 0, exclude: saleExclude()});
    return {slug: s, title: a.title || s, text: own[s] || '', made: a.personal ? a.personal.made : null, price: a.price ? salePrice(a.price, off) : null};
  });
  const mail = orderEmails({notes, items, amount, paymentId, orderId, test: k.id.startsWith('rzp_test_'), site});
  const [buyerEmailed, studioEmailed] = await Promise.all([sendMail(mail.buyer), sendMail(mail.studio)]);
  // The buyer's account (if any) caches its order list for 10 minutes; drop it so this order shows straight away.
  if (notes.email && store.configured()) await store.cmd('DEL', 'orders:' + String(notes.email).trim().toLowerCase()).catch(() => {});
  return send(res, 200, {verified: true, order_id: orderId, payment_id: paymentId, amount, notes, buyerEmailed, studioEmailed});
};
