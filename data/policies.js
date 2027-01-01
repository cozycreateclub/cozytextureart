// Cozy Texture Art — policy pages (Terms, Privacy, Refunds, Shipping, Contact), shown at /<slug>.
// Written 2026-11-24 for the Razorpay website check, from her pricing guide (docs/pricing.md) and the site.
// Each section has a heading `h` and either paragraphs `p` or a bullet list `list` (or both).
// Refund defaults (no change-of-mind returns, 48-hour damage window, refunds in 5–7 working days) confirmed by
// her 2026-11-24. The Contact page shows the city only (Bangalore), by her choice.
window.POLICY_UPDATED = '13 December 2026';
window.POLICIES = [
  {
    slug: 'terms', name: 'Terms & Conditions', title: 'Terms & Conditions',
    intro: 'These terms apply when you buy a painting or order a custom piece from Cozy Texture Art at cozytextureart.com. By placing an order, you agree to them.',
    sections: [
      { h: 'Who we are', p: ['Cozy Texture Art is run by Priyanka Meena, who makes every piece by hand. You can reach the studio at cozytextureart@gmail.com.'] },
      { h: 'The paintings', list: [
        'Every piece is an original, sculpted and painted by hand.',
        'Pieces are made by hand from texture paste and acrylic colour, so knife marks, ridges and small variations are part of the work, not faults.',
        'Colours on screen can differ slightly from the painting, depending on your display and the light in the photo.',
        'Pieces are sold unframed.',
        'Sizes are given in centimetres, width × height, and may vary by a few millimetres.'
      ] },
      { h: 'Prices and payment', list: [
        'Prices are in Indian rupees and include packing. Delivery anywhere in India is free on orders of ₹ 999 or more; below that, a flat ₹ 200 delivery charge is added at checkout.',
        'Visitors outside India see international prices in their own currency, converted at the day\'s exchange rate. Payment is taken in Indian rupees, and the buyer\'s bank converts it. Shipping abroad is added at checkout. Import duties and taxes in the buyer\'s country are paid by the buyer.',
        'A piece is yours once payment is received in full. Until then, it may be sold to someone else.',
        'Prices may change at any time, but the price you paid is the price you pay.',
        'Payments are handled by a secure payment provider. Card and bank details go to the provider and are never seen or stored by the studio.'
      ] },
      { h: 'Custom orders', list: [
        'A custom piece is made to order in your choice of colours, design or size. The price is confirmed by email before you pay anything, and a quote is valid for 7 days.',
        'We first discuss what you’d like and agree a plan. The full amount is then paid before work starts, and it is non-refundable once work has started.',
        'One colour and layout mock-up and one round of changes are included.',
        'Custom pieces take about 2–3 weeks, because each layer of texture paste has to dry fully. You get updates and photos while it is being made, and the shipping details by email once it is dispatched.',
        'A design sold on the site with your own name or text is different: you pay the price shown at checkout, and it is made exactly as you typed it in 7–10 days, then dispatched.',
        'Custom pieces cannot be returned.'
      ] },
      { h: 'Copyright', p: ['All paintings, photos and text on this site belong to Cozy Texture Art. Buying a painting gives you the painting itself, not the right to copy, print or sell images of it.'] },
      { h: 'Changes and contact', p: ['These terms may be updated from time to time; the date at the top shows the latest version. They are governed by the laws of India. For any question, write to cozytextureart@gmail.com.'] }
    ]
  },
  {
    slug: 'privacy', name: 'Privacy Policy', title: 'Privacy Policy',
    intro: 'This page explains what information cozytextureart.com collects, why, and what you can ask the studio to do with it.',
    sections: [
      { h: 'What is collected', list: [
        'When you send an enquiry: your name, email address and message, plus the painting you asked about.',
        'When you buy: your name, phone number, email and delivery address, and the payment status. Card, UPI and bank details are handled by the payment provider and are never seen or stored by the studio.',
        'When you make an account: your email address, the delivery details you choose to save (name, phone, address, city and PIN code) and your wishlist. If you log in with Google, the site receives your name and email from Google, nothing else.',
        'When you browse: basic visit information from the hosting service, and the pages and paintings you view, through the Meta Pixel (see below).'
      ] },
      { h: 'How it is used', list: [
        'To reply to your enquiry and send quotes.',
        'To pack, ship and support your order.',
        'To log you in, fill in checkout for you, keep your wishlist, and show your past orders (looked up by your email in the payment provider\'s records).',
        'To understand which paintings people look at and to show relevant ads on Instagram and Facebook.'
      ], p: ['Your information is never sold.'] },
      { h: 'Services that help run the site', list: [
        'Vercel hosts the website.',
        'Upstash (through Vercel) stores account details, wishlists and login sessions. A login cookie keeps you signed in for up to 60 days; it is used for nothing else.',
        'If you log in with your mobile number, 2Factor (an Indian SMS service) receives the number only to text you the login code. Your number is then linked to your account, so it can be used to log in next time.',
        'Google, only if you choose "Continue with Google", confirms who you are under its own privacy policy. Login codes are sent from the studio\'s Gmail.',
        'FormSubmit and Web3Forms deliver enquiry messages to the studio\'s email.',
        'Meta (Facebook and Instagram) receives visit information through the Meta Pixel, which uses cookies. You can limit ad tracking in your Facebook or Instagram ad settings, or block cookies in your browser.',
        'A payment provider processes payments, under its own privacy policy.',
        'Courier partners receive your name, phone and address to deliver your order.'
      ] },
      { h: 'Your choices', p: ['You can change your saved details or delete your account at any time on the Your account page. You can also ask to see, correct or delete the information the studio holds about you by writing to cozytextureart@gmail.com. Order records may be kept as long as the law requires.'] }
    ]
  },
  {
    slug: 'refunds', name: 'Refund & Cancellation', title: 'Refund & Cancellation Policy',
    intro: 'Each piece is one of one and packed with care. Here is what happens if something needs to change or goes wrong.',
    sections: [
      { h: 'Cancelling an order', list: [
        'Ready-made paintings: you can cancel any time before the piece is dispatched, for a full refund.',
        'Custom pieces: paid in full before work starts. If you cancel before work starts, you get a full refund; once work has started, the payment is non-refundable.'
      ] },
      { h: 'Returns', list: [
        'Ready-made paintings are not returnable for a change of mind, since each piece is one of one.',
        'Custom pieces cannot be returned.'
      ] },
      { h: 'PIN code not serviceable', p: ['If your PIN code is not serviced by any of the popular courier partners, you will be told by email or message and refunded the full amount you paid, including any delivery charge.'] },
      { h: 'Damaged in transit', p: ['If your painting arrives damaged, email cozytextureart@gmail.com within 48 hours of delivery with photos of the piece and the packaging (an unboxing video helps). The studio will offer a repair, a replacement of similar value or a full refund, whichever suits you.'] },
      { h: 'How refunds are paid', p: ['Approved refunds go back to the original payment method within 5–7 working days. Your bank may take a few more days to show it.'] }
    ]
  },
  {
    slug: 'shipping', name: 'Shipping Policy', title: 'Shipping Policy',
    intro: 'Every painting is wrapped and packed by hand before it leaves the studio.',
    sections: [
      { h: 'Within India', list: [
        'Delivery anywhere in India is free on orders of ₹ 999 or more. Orders below ₹ 999 pay a flat ₹ 200 delivery charge, shown in the cart before you pay.',
        'Ready-made paintings and ornaments are dispatched within 2–3 days of payment.',
        'The courier usually takes another 3–6 days, so most orders arrive 5–9 days after you pay. These are estimates: remote areas, holidays and courier delays can add time.', // same numbers as window.DELIVERY in data/artworks.js
        'If your PIN code is not serviced by any of the popular courier partners, the studio will let you know and refund the full amount you paid, including any delivery charge.',
        'Custom pieces ship as soon as they are finished and fully dry, with the shipping details sent by email.',
        'Tracking details are sent by email or message once the piece is dispatched.'
      ] },
      { h: 'Outside India', list: [
        'Shipping abroad is a flat charge per order, shown at checkout before you pay. It depends on the biggest piece in the order: ornaments and magnets on their own about US$ 14, paintings up to 30 cm about US$ 28, up to 40 cm about US$ 40, and larger paintings about US$ 51 (charged in Indian rupees).',
        'International orders are paid by card at checkout, through Razorpay, in Indian rupees.',
        'If no reliable courier delivers to your address, you get a full refund of anything paid.',
        'Import duties and taxes in your country are paid by the buyer.'
      ] },
      { h: 'Delivery problems', p: ['If your parcel is delayed or arrives damaged, write to cozytextureart@gmail.com. For damage, see the Refund & Cancellation Policy.'] }
    ]
  },
  {
    slug: 'contact', name: 'Contact', title: 'Contact',
    intro: 'Questions about a painting, an order or a custom piece? Every message gets a personal reply, usually within a few hours.',
    sections: [
      { h: 'Instagram', p: ['The quickest way to reach me is a DM on Instagram.', '@cozytextureart · instagram.com/cozytextureart'] },
      { h: 'Email', p: ['cozytextureart@gmail.com'] },
      { h: 'About a painting', p: ['Each painting page has a DM button that copies a message about that piece for you. Use it to ask a question or for a custom size. An email form is there too if you are not on Instagram.'] },
      { h: 'Studio', p: ['Cozy Texture Art, run by Priyanka Meena. Bangalore, India.'] } // city only (user, 2026-11-24); no street address or phone
    ]
  }
];
