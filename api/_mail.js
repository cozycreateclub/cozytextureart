// Order emails, sent from the studio's own Gmail through nodemailer. Needs environment variables GMAIL_USER
// (cozytextureart@gmail.com) and GMAIL_APP_PASSWORD (a Google app password, not the account password).
// Without them, sendMail() does nothing and returns false, so payments still work.
const nodemailer = require('nodemailer');

let transport = null;
function mailer() {
  const user = (process.env.GMAIL_USER || '').trim(), pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!user || !pass) return null;
  return transport || (transport = nodemailer.createTransport({service: 'gmail', auth: {user, pass}}));
}

async function sendMail({to, subject, text, html, replyTo}) {
  const t = mailer();
  if (!t || !to) return false;
  try {
    await t.sendMail({from: `Cozy Texture Art <${process.env.GMAIL_USER.trim()}>`, to, subject, text, html, replyTo});
    return true;
  } catch (e) {
    console.error('mail failed', e && e.message);
    return false;
  }
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const {delivery} = require('./_razorpay');
const inr = n => '₹ ' + Number(n).toLocaleString('en-IN');

// One order = one email to the buyer and one to the studio, built from the Razorpay order notes.
// items: [{slug, title, price}] for every painting in the order (one for Buy now, several from the cart).
function orderEmails({notes, items, amount, paymentId, orderId, test, site}) {
  const price = inr((amount || 0) / 100);
  if (!items || !items.length) items = [{slug: notes.slug || '', title: notes.painting, price: null}];
  items = items.map(i => i.text ? {...i, title: `${i.title} “${i.text}”`} : i);
  const own = items.filter(i => i.text), many = items.length > 1;
  const link = s => `${site}/art/${s}`;
  const names = items.map(i => i.title);
  const named = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  const what = many ? `${items.length} paintings` : items[0].title;
  const listText = items.map(i => `- ${i.title}${i.price ? ` · ${inr(i.price)}` : ''} (${link(i.slug)})`).join('\n');
  const addr = [notes.address, [notes.city, notes.region, notes.pincode].filter(Boolean).join(' '), notes.country].filter(Boolean).join(', ');
  const first = (notes.name || '').trim().split(' ')[0] || 'there';
  const tag = test ? ' [TEST]' : '';
  const testLine = test ? 'This was a test-mode payment: no real money moved.\n\n' : '';
  // Sale orders: notes.sale_off (percent) and notes.gift (free magnet title, or "Surprise me").
  const off = Number(notes.sale_off) || 0, gift = notes.gift || '';
  const giftText = gift ? (gift === 'Surprise me' ? 'a surprise Christmas magnet' : `the ${gift} magnet`) : '';
  const saleLine = off ? `Sale: ${off}% off, already taken off the prices above\n` : '';
  // notes.shipping_inr: the shipping fee charged (0 when the order reached the free-delivery amount).
  const ship = Number(notes.shipping_inr) || 0, shipLine = ship ? `Shipping: ${inr(ship)}\n` : '';
  // Ornament offers (notes.offer, notes.offer_inr): free ornament with a painting, any-4 bundle.
  const offerOff = Number(notes.offer_inr) || 0, offerLine = offerOff ? `Offer: − ${inr(offerOff)} (${notes.offer})\n` : '';
  // Dispatch and arrival: India from window.DELIVERY; abroad (notes.country set) the 5–7 day dispatch only.
  const D = delivery(notes.country, (items.find(i => i.made) || {}).made), when = `dispatched within ${D.days} days.${D.arrives ? ` Estimated arrival: ${D.arrives}.` : ''}`;
  const buyerText = `Hi ${first},

Thank you. ${named} ${many ? 'are' : 'is'} yours.

${testLine}${many ? 'Paintings' : 'Painting'}:
${listText}
${gift ? `Free gift: ${giftText}\n` : ''}${saleLine}${offerLine}${shipLine}Paid: ${price}
Payment reference: ${paymentId}
Delivering to: ${notes.name}, ${addr}
Phone: ${notes.phone}

Your ${many ? 'paintings' : 'painting'} will be wrapped and packed by hand and ${when} Tracking details will follow by email or message once ${many ? 'they ship' : 'it ships'}.

${own.length ? `Your text will be made exactly like this: ${own.map(i => `“${i.text}”`).join(', ')}. If a letter is wrong, please reply today.\n\n` : ''}If anything needs changing, just reply to this email.

Warmly,
Priyanka
Cozy Texture Art · ${site}`;
  const p = s => `<p style="margin:0 0 14px;font:15px/1.6 Georgia,serif;color:#2B2622">${s}</p>`;
  const buyerHtml = `<div style="max-width:560px;padding:24px;background:#F7F4EF">
${p(`Hi ${esc(first)},`)}
${p(`Thank you. ${items.map(i => `<a href="${esc(link(i.slug))}" style="color:#8E5A55">${esc(i.title)}</a>`).join(many ? ', ' : '')} ${many ? 'are' : 'is'} yours.`)}
${many ? p(items.map(i => `${esc(i.title)}${i.price ? ` · ${esc(inr(i.price))}` : ''}`).join('<br>')) : ''}
${gift ? p(`And free with your order: ${esc(giftText)}, in the same parcel.`) : ''}
${test ? p('<em>This was a test-mode payment: no real money moved.</em>') : ''}
${p(`${offerOff ? `<strong>Offer:</strong> − ${esc(inr(offerOff))} (${esc(notes.offer)})<br>` : ''}${ship ? `<strong>Shipping:</strong> ${esc(inr(ship))}<br>` : ''}<strong>Paid:</strong> ${esc(price)}<br><strong>Payment reference:</strong> ${esc(paymentId)}<br><strong>Delivering to:</strong> ${esc(notes.name)}, ${esc(addr)}<br><strong>Phone:</strong> ${esc(notes.phone)}`)}
${p(`Your ${many ? 'paintings' : 'painting'} will be wrapped and packed by hand and ${when} Tracking details will follow by email or message once ${many ? 'they ship' : 'it ships'}.`)}
${own.length ? p(`Your text will be made exactly like this: <strong>${own.map(i => esc(`“${i.text}”`)).join(', ')}</strong>. If a letter is wrong, please reply today.`) : ''}
${p('If anything needs changing, just reply to this email.')}
${p(`Warmly,<br>Priyanka<br><a href="${esc(site)}" style="color:#8E5A55">Cozy Texture Art</a>`)}
</div>`;
  const studioText = `New order${test ? ' (TEST MODE, no real money)' : ''}
${own.map(i => `\nTO MAKE: ${i.title}, exactly as typed\n`).join('')}
${many ? `Paintings (${items.length})` : 'Painting'}:
${listText}
${gift ? `FREE MAGNET TO PACK: ${gift === 'Surprise me' ? 'buyer chose Surprise me, pick any' : gift}\n` : ''}${saleLine}${offerLine}${shipLine}Paid: ${price}
Payment: ${paymentId}
Order: ${orderId}

Name: ${notes.name}
Email: ${notes.email || '(not given)'}
Phone: ${notes.phone}
Address: ${addr}

Remember to mark ${many ? 'these paintings' : 'this painting'}${gift ? ' and the free magnet' : ''} sold on the website (ornaments: lower their stock).${own.length ? ' Pieces made with a text stay available: do not mark those sold.' : ''}`;
  return {
    buyer: {to: notes.email, subject: `${tag ? '[TEST] ' : ''}Your Cozy Texture Art order: ${what}`, text: buyerText, html: buyerHtml},
    studio: {to: process.env.GMAIL_USER && process.env.GMAIL_USER.trim(), subject: `Order paid${tag}: ${what}${gift ? ' + free magnet' : ''} · ${price}`, text: studioText, replyTo: notes.email || undefined}
  };
}

// For the setup check in create-order (GET ?mailcheck): signs in to Gmail without sending anything.
async function mailStatus() {
  const t = mailer();
  if (!t) return {configured: false, ok: false};
  try { await t.verify(); return {configured: true, ok: true}; }
  catch (e) { return {configured: true, ok: false, error: String(e && (e.responseCode || e.code) || 'failed')}; }
}

module.exports = {sendMail, orderEmails, mailStatus};
