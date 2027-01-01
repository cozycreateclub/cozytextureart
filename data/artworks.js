// Cozy Texture Art — catalogue data. The site renders everything from this file.
// Add a piece: run tools/add_art.py for its images, then add an entry to ARTWORKS (see TEMPLATE below).

// Tag vocabulary. Every tag on a piece must be listed here; the label is what visitors see.
window.TAGS = {
  // subject
  florals: 'Florals',
  botanical: 'Botanical',
  landscape: 'Landscape',
  seascape: 'Seascape',
  celestial: 'Celestial',
  abstract: 'Abstract',
  geometric: 'Geometric',
  arches: 'Arches',
  // colour story
  earthy: 'Earthy tones',
  'pop-pastels': 'Pop pastels',
  gradient: 'Gradient',
  neutrals: 'Neutrals',
  // mood
  calm: 'Calm',
  joyful: 'Joyful',
  spiritual: 'Spiritual',
  minimal: 'Minimal',
  // occasion
  christmas: 'Christmas'
};

// Art rooms (five since 2026-12-31, user: "too many art rooms"): every painting hangs in ONE main room, decided by
// window.mainRoom: an open hand-picked collection that lists it in `slugs`, else the piece's own `room`, else the room
// whose `styles` include the piece's `style`. The Gift Room (`maxPrice`) repeats the small ones. `listed: false` gives a
// room no card or tab while its page keeps working; `aliases` are old addresses that redirect.
// The Christmas Room (until 1 Jan) still goes by `tags`. window.inRoom(room, piece) is the one test every page uses.
// Rooms with no pieces are hidden. `cover` (optional) is the slug of the piece whose photo fronts the room.
// A room with `maxPrice` holds every available piece priced below it instead of matching tags; `href` sends its
// card to its own page and `label` replaces the "Room 0N" counter on the card. `coverImage` (optional) is a photo
// used as the room's cover instead of a piece's front, e.g. a group shot.
// Sale (user, 2026-12-01): `off` percent comes off every price between `start` and `end` (India time), on the
// site and at checkout (api/create-order reads this same object, so the server charges the sale price). Orders whose
// sale total reaches `freeMagnetOver` get one Christmas magnet free: the buyer picks it at checkout, or "Surprise me".
// Outside the dates the site shows normal prices again on its own. Set `off: 0` to switch the sale off early.
// Christmas sale 2 (user, 2026-12-15: "Yes, 20% till 24 Dec"): paintings only. `exclude` lists canvases that keep
// their normal price (ornaments and magnets keep ₹ 299 and the "any 4 for ₹ 999" offer). `what` names what's on sale
// in the bar and banner. freeMagnetOver is 0: the free ornament with every painting (OFFERS) is the one gift rule.
window.SALE = {
  name: 'Christmas sale',
  off: 20,
  start: '2026-12-15T00:00:00+05:30',
  end: '2026-12-24T23:59:59+05:30',
  exclude: ['ornament', 'magnet'],
  what: 'every painting',
  freeMagnetOver: 0
};
// Shipping within India (user, 2026-12-13): free when the order total reaches freeOver, otherwise a flat fee.
// index.html (cart, Pay button) and api/create-order (the charge) both read this, so they always match.
window.SHIPPING = { freeOver: 999, fee: 200 };

// Delivery times within India (user, 2026-12-16): dispatched in 2–3 days. `transit` is the courier's time after that, an
// estimate from Bangalore to anywhere in India. Arrival = dispatch + transit, so 5–9 days after the order. Change the
// numbers here; the Shipping Policy (data/policies.js) repeats them in words. Orders abroad are not covered by this.
// window.arrivesBy(from) gives the estimated dates in India time, e.g. "21–25 Dec": used by index.html and api/_mail.js.
window.DELIVERY = { dispatch: [2, 3], transit: [3, 6] };
window.arrivesBy = function (from, made) {   // made: [min, max] days for a piece made to order, instead of dispatch
  var W = window.DELIVERY, D = { dispatch: made || W.dispatch, transit: W.transit }, at = function (n) {
    var d = new Date((from || Date.now()) + 5.5 * 3600e3 + n * 864e5); // shifted to India time, read as UTC
    return [d.getUTCDate(), ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]];
  }, a = at(D.dispatch[0] + D.transit[0]), b = at(D.dispatch[1] + D.transit[1]);
  return a[1] === b[1] ? a[0] + '–' + b[0] + ' ' + b[1] : a.join(' ') + ' – ' + b.join(' ');
};

// Ornament offers (user, 2026-12-14, for the ornaments ad). Ornaments = hanging baubles and magnets (`canvas`
// 'ornament' or 'magnet'). Between now and `end` (India time), while `on` is true:
//   - freeWithPainting: one ornament free for every painting in the order (the cheapest ornaments go free).
//   - bundle: in India, the ornaments left after that are charged in groups of `size` for `price` (any 4 for ₹ 999);
//     any left over pay their own price. Abroad the bundle doesn't apply (the free ornament still does).
// Free delivery (SHIPPING.freeOver) is checked against the total after these savings, so a 4-ornament bundle ships free.
// window.offerSplit is the one place the maths lives: index.html (cart, Pay button) and api/create-order (the charge)
// both call it, so the site and the charge always agree. Set `on: false` to switch the offers off.
window.OFFERS = {
  on: true,
  end: '2026-12-31T23:59:59+05:30',
  freeWithPainting: true,
  bundle: { size: 4, price: 999 }
};
// items: one entry per piece in the order (repeats included); priceOf(item) gives what it costs before offers.
// Returns { freeN, freeOff, bundleN, bundleOff, off } in rupees, where off = freeOff + bundleOff.
window.offerSplit = function (items, priceOf, abroad, now) {
  // Sets first: each complete set in the order takes its `off` percent off those pieces.
  var left = items.slice(), setN = 0, setOff = 0, setNames = [];
  (window.SETS || []).forEach(function (st) {
    var have = st.pieces.every(function (sl) { return left.some(function (p) { return p.slug === sl; }); });
    if (!have || !(st.off > 0)) return;
    var sum = 0;
    st.pieces.forEach(function (sl) { var i = left.findIndex(function (p) { return p.slug === sl; }); sum += priceOf(left[i]); left.splice(i, 1); });
    var o = Math.round(sum * st.off / 100);
    if (o > 0) { setN++; setOff += o; setNames.push(st.name); }
  });
  var O = window.OFFERS, none = {freeN: 0, freeOff: 0, bundleN: 0, bundleOff: 0, setN: setN, setOff: setOff, setNames: setNames, off: setOff};
  if (!O || !O.on || (now || Date.now()) >= Date.parse(O.end)) return none;
  var small = function (p) { return p.canvas === 'ornament' || p.canvas === 'magnet'; };
  var paintings = items.filter(function (p) { return !small(p); }).length;
  var orn = items.filter(small).map(priceOf).sort(function (a, b) { return a - b; });
  var freeN = O.freeWithPainting ? Math.min(paintings, orn.length) : 0;
  var freeOff = orn.slice(0, freeN).reduce(function (a, n) { return a + n; }, 0);
  var rest = orn.slice(freeN).sort(function (a, b) { return b - a; }), B = O.bundle, bundleN = 0, bundleOff = 0;
  if (!abroad && B && B.size > 1 && B.price > 0) for (var i = 0; i + B.size <= rest.length; i += B.size) {
    var g = rest.slice(i, i + B.size).reduce(function (a, n) { return a + n; }, 0);
    if (g > B.price) { bundleN++; bundleOff += g - B.price; }
  }
  return {freeN: freeN, freeOff: freeOff, bundleN: bundleN, bundleOff: bundleOff, setN: setN, setOff: setOff, setNames: setNames, off: freeOff + bundleOff + setOff};
};

// International orders (user, 2026-12-13). Visitors outside India see prices in their own currency:
// each piece costs `markup` × its India price, turned into US dollars at `usdInr` and rounded to a tidy price
// ($9, $24, $59, $99, $159, $289…), then converted from dollars for other currencies at today's rate.
// The card is charged that dollar price × usdInr, in rupees. Shipping abroad is a flat fee in rupees,
// set by the longest side of the biggest piece in the order (ornaments and magnets alone: `gifts`).
// payOnline: international buyers pay by card through Razorpay (International Payments switched on by her, 2026-12-13).
// Set it to false to go back to order requests by email.
window.INTL = {
  markup: 2.5,
  usdInr: 88,
  ship: { gifts: 1200, upTo30: 2500, upTo40: 3500, larger: 4500 },
  payOnline: true
};


// Custom name paintings (user, 2026-12-27, page /custom-names): a name in a texture she picks (flowers, arches, scales), for nurseries, welcome boards,
// name plates and gifts. `price` is the starting price; the canvas size sets the final one.
// price in INR (shown in the visitor's currency), days to make, lastOrder (India date) after which the page stops
// promising Valentine's delivery. photos: add sample shots as {src: '/images/custom-names/1.webp', alt: '…'}; the
// gallery shows only when there are some.
window.CUSTOM_NAMES = { price: 2499, days: '7–10', lastOrder: '2027-01-22',
  // Shown as cards at the top of the page: a design to order with your own text, and a finished word piece.
  pieces: ['name-in-daisies', 'grow'] };

// Pieces made with the buyer's own text (user, 2026-12-31): `personal: { max, made }` on a piece: the most characters, and
// the days to make it. One text per design per order. The site, api/create-order and the emails all use this check;
// it returns the tidied text, or '' when it can't be made (empty, too long, or letters other than Latin ones).
window.personalText = function (p, text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  return p && p.personal && t && Array.from(t).length <= p.personal.max && /^[\p{Script=Latin}\p{M}0-9 &'’.!-]+$/u.test(t) && /[\p{L}0-9]/u.test(t) ? t : '';
};

// Pairs and sets (user, 2026-12-27): pieces made to hang together. Each piece can still be bought on its own; when every
// piece of a set is in one order, `off` percent comes off those pieces (window.offerSplit, so the cart and the charge
// agree; user, 2026-12-27: 20%). `photo`: the pieces hung together in a room, made with tools/sets (see its README).
// Pieces waiting for photos (none now): {slug, title, size, …}. Not on the site; validate.js lets rooms and sets list them.
window.DRAFTS = [];

window.SETS = [
  // Breathing Room sets (user, 2026-12-27). A set shows once two of its pieces are on the site (DRAFTS don't count).
  { slug: 'unfolding-pair', name: 'Slow Unfolding and Where Calm Meets', pieces: ['sage-steps', 'blush-over-sage'], off: 20, photo: '/images/sets/breathing-room.jpg' },
  { slug: 'reach-pair', name: 'Morning Reach and Gentle Return', pieces: ['morning-reach', 'gentle-return'], off: 20, photo: '/images/sets/reach-pair.jpg' },
  { slug: 'quiet-pair', name: 'Quiet Dawn and Quiet Dusk', pieces: ['quiet-dawn', 'quiet-dusk'], off: 20, photo: '/images/sets/quiet-pair.jpg' },
  { slug: 'ocean-waves', name: 'Ocean Waves pair', pieces: ['ocean-waves-no-1', 'ocean-waves-no-2'], off: 20, photo: '/images/sets/ocean-waves.jpg' },
  { slug: 'lilac-dahlias', name: 'Lilac Dahlia pair', pieces: ['lilac-dahlia-no-1', 'lilac-dahlia-no-2'], off: 20, photo: '/images/sets/lilac-dahlias.jpg' }
];

window.ART_ROOMS = [
  { slug: 'christmas-room', name: 'The Christmas Room', sub: 'Christmas paintings and gifts, with ornaments and magnets from ₹ 299',
    text: 'Hanging bauble ornaments and round fridge magnets sculpted in texture paste: blossoms, tulips, snowflakes, wreaths and little trees. Small enough to post, sweet enough to collect. Alongside them, festive paintings and a handpicked set of florals, checks and swirls that make lovely Christmas gifts.',
    tags: ['christmas'], lead: ['festive'], until: '2026-12-31T17:00:00+05:30', saleSub: 'Christmas paintings and gifts, paintings 20% off for the sale', label: 'New · Christmas', cover: 'frost-tree',
    coverImage: '/images/rooms/christmas-room.webp' },
  // Breathing Room (user, 2026-12-27, launches 3 Jan; first called Sage and Clay, whose address still works through
  // `aliases`): a hand-picked collection, listed by slug in `slugs` (in this order) instead of by tag. The five new
  // pieces carry the same `from` in ARTWORKS, so they appear with the room.
  // `from` keeps the room off the site (rooms list, its page, sitemap) until then.
  { slug: 'breathing-room', aliases: ['sage-and-clay'], name: 'Breathing Room', sub: 'Calm for your walls, and a little for you',
    text: 'Soft sage, oat and clay, sculpted slowly in layers of texture paste. Pieces about breath, pause and space, made to sit quietly with linen, wood and plants.',
    tags: [], slugs: ['soft-assembly', 'sage-steps', 'blush-over-sage', 'morning-reach', 'gentle-return', 'quiet-dawn', 'quiet-dusk'], from: '2027-01-03T00:00:00+05:30', label: 'New collection', cover: 'soft-assembly',
    photo: '/images/sets/breathing-room-all.jpg' },   // `photo`: the room opens with its pieces hung together in a room
  { slug: 'bloom-room', aliases: ['ombre-room'], name: 'The Bloom Room', sub: 'Flowers, stems and leaves',
    text: 'Flowers built petal by petal, each one sculpted in texture paste and lifted off the canvas with the tip of the knife.',
    tags: [], styles: ['dahlias', 'blooms', 'bouquets', 'meadows', 'swirls'], cover: 'mint-garden',
    // `first`: pieces that open the room, in this order (user, 2026-12-31: round florals on top).
    first: ['sunlit-garden', 'lavender-hill', 'morning-tulips', 'tulip-moon', 'mint-garden'] },
  // Names and words (user, 2027-01-01). `more`: a closing note with a link, here to the custom order form.
  { slug: 'name-room', name: 'The Name Room', sub: 'Names and words, in flowers',
    text: 'Raised letters with flowers sculpted around them. Add your own name to a design, or take home a finished piece.',
    tags: [], styles: ['names'], first: ['name-in-daisies'], label: 'New · Add your name', cover: 'grow', coverImage: '/images/art/grow/room.webp',
    more: { title: 'Another name in mind?', text: 'For a longer name, another size, or arches and scales instead of flowers, tell me what you’d like and I’ll make it for you.', link: 'Ask for a custom name →', href: '/custom-names' } },
  { slug: 'shore-room', aliases: ['the-grove'], name: 'The Shore Room', sub: 'Waves, tides and water',
    text: 'Ridged sand, slow tides and still ponds. Water you can run a hand across.',
    tags: [], styles: ['waves'], cover: 'sunset-swell' },
  // Scales, checks and rows; took over from the Pop and Earth rooms, which were about colour (user, 2026-12-31).
  { slug: 'pattern-room', aliases: ['pop-room', 'signature-pop', 'earth-room', 'clay-room'], name: 'The Pattern Room', sub: 'Scales, checks and rows',
    text: 'One small mark, made again and again until it fills the canvas: rounded scales, woven checks and neat rows, each pressed by hand.',
    tags: [], styles: ['scales', 'checks', 'blocks', 'whimsy'], cover: 'seafoam-scales' },
  { slug: 'gift-room', name: 'The Gift Room', sub: 'Ornaments and small paintings under ₹ 2,000',
    text: 'Hanging ornaments and small paintings, sculpted by hand. Easy to wrap, with free delivery in India on orders of ₹ 999 or more.',
    tags: [], maxPrice: 2000, href: '/gifts', label: 'Under ₹ 2,000', cover: 'tulip-moon' },
  // Ornaments (user, 2026-12-14): every available bauble and magnet, by canvas instead of tags; the card opens /ornaments.
  // Part of the Gift Room since 2026-12-31 (`listed: false`: no card, but its pages still work).
  { slug: 'ornaments', listed: false, name: 'Christmas Ornaments', sub: 'Hanging baubles and magnets, 7.5 cm, from ₹ 299',
    text: 'Hanging bauble ornaments and round fridge magnets, sculpted by hand in texture paste. Only one or two of each design.',
    // After Christmas (user, 2026-12-27) the room stays with the non-Christmas baubles (SEASON_KEEP), as `afterChristmas`.
    afterChristmas: { name: 'Hanging Ornaments', sub: 'Hand-sculpted hanging baubles, 7.5 cm, ₹ 299', label: 'Small gifts · ₹ 299',
      text: 'Hanging baubles sculpted by hand in texture paste: florals, tides and soft patterns. For a window, a doorknob, a car mirror or a gift tag.' },
    tags: [], canvas: ['ornament', 'magnet'], href: '/ornaments', label: 'New · Any 4 for ₹ 999', cover: 'lilac-blossom-bauble' },
  // Pairs and Sets (user, 2026-12-27): every piece in window.SETS, shown set by set on a wall, with the set price.
  // Not a room since 2026-12-31: the "Shop as a pair" strip under the art rooms leads here.
  { slug: 'pairs-and-sets', listed: false, name: 'Pairs and Sets', sub: 'Made to hang together, with a price for the set',
    text: 'Paintings made side by side, in the same colours and texture. Buy one on its own, or the whole set for less.',
    tags: [], sets: true, slugs: window.SETS.reduce(function (a, st) { return a.concat(st.pieces); }, []),
    label: 'New · Buy together', cover: 'ocean-waves-no-1' }
];

// Styles: families of paintings that look alike (same technique or motif), so the site can hang them side by side
// for easy scanning and buying in sets (user, 2026-11-24). Every piece has one `style`.
// The order here is the order of the groups in All paintings (user, 2026-12-31: colour blocks first, ornaments last).
window.STYLES = {
  blocks: 'Colour blocks and bands',
  scales: 'Scales and dabs',
  waves: 'Waves and shores',
  swirls: 'Swirls, leaves and feathers',
  meadows: 'Meadows and stems',
  bouquets: 'Bouquets in vases',
  dahlias: 'Dahlias',
  blooms: 'Pressed blooms',
  checks: 'Checks and tiles',
  whimsy: 'Whimsy',
  names: 'Names and words',
  festive: 'Christmas paintings',
  christmas: 'Christmas magnets',
  ornaments: 'Christmas ornaments'
};
// Palette families for the collection filter.
window.FAMILIES = {
  warm: { label: 'Blush & butter', dots: ['#EFC6C6', '#F3E3B0', '#F2CDB0'] },
  green: { label: 'Sage & pistachio', dots: ['#C9D8C1', '#D9E4BF', '#CFE6DA'] },
  cool: { label: 'Powder & lilac', dots: ['#C6D8E8', '#D8CDE9', '#C8BEDF'] },
  neutral: { label: 'Oat & clay', dots: ['#EDE3D2', '#E4C7B1', '#D7CBBB'] }
};

window.SUITS = ['Living room', 'Bedroom', 'Entryway', 'Dining', 'Kitchen', 'Kids room', 'Study'];

/* TEMPLATE — copy, fill in, and add to ARTWORKS. Keep fields in this order.
{
  slug: 'lilac-doorway',                 // URL: /art/lilac-doorway (lower-case, hyphens)
  title: 'Lilac Doorway',                // 2–3 words: place, time or feeling + material/colour. Series use "No."
  year: 2026,
  added: '2026-11-19',                  // date it went on the site; newest pieces show first
  price: 1199,                           // website price in INR, incl. packaging and shipping within India; see docs/pricing.md
  concept: '',                           // 2–3 lines on what the piece is and how it was made (shown in the exhibit and on the piece page)
  holds: '',                             // "What it holds": one brief note on what it represents
  size: { w: 60, h: 90 },                // cm, width × height. Round works: { d: 70 }
  depth: '',                             // optional, e.g. '3 cm' (canvas depth)
  medium: 'Acrylic colour mixed into texture paste, on stretched canvas', // or "…, on canvas board" to match canvas
  canvas: 'stretched',                    // 'stretched' (stretched canvas) or 'board' (canvas board)
  shape: 'portrait',                     // portrait | square | round | arch | landscape
  family: 'cool',                        // warm | green | cool | neutral
  style: 'blooms',                       // one key of STYLES: look-alike pieces are shown together
  palette: [ { name: 'lilac', hex: '#C8BEDF' } ],   // 3–4 pigments from the photo; one lower-case word each
  tags: ['arches', 'calm'],              // from TAGS: the filter and search (rooms go by `style`, see ART_ROOMS)
  suits: ['Bedroom', 'Entryway'],        // from SUITS
  status: 'available',                   // available | sold | reserved
  featured: false,                       // true = picked for the home page's Featured row (after pinned pieces)
  pinned: 0,                             // optional: 1, 2… puts the piece first everywhere (lowest first) and leads the featured row
  pair: '',                              // optional: slug of its partner; the piece page shows the two together
  images: {
    front: { src: '/images/art/lilac-doorway/front.webp', w: 1200, h: 1600, alt: '' },
    room:  { src: '/images/art/lilac-doorway/room.webp',  w: 1600, h: 1200, alt: '' }
  }
}
*/
window.ARTWORKS = [
  // ── Names and words (user, 2026-12-31) ──
  {
    slug: 'name-in-daisies',
    title: 'Name in Daisies',
    year: 2026,
    added: '2026-12-31',
    price: 3599,
    personal: { max: 7, made: [7, 10] },
    concept: 'Your name or word in raised yellow letters on pale blue, with white daisies, small yellow flowers and green leaves sculpted around it. Shown here with SAMIRA: yours is made fresh with the text you choose.',
    holds: 'A name that matters to you, with a garden growing around it.',
    size: { w: 30, h: 23 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, with raised letters, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'cool',
    style: 'names',
    palette: [{ name: 'sky', hex: '#A3C6C6' }, { name: 'butter', hex: '#CBBE62' }, { name: 'white', hex: '#EFE9E8' }, { name: 'leaf', hex: '#8FA468' }],
    tags: ['florals', 'botanical', 'joyful'],
    suits: ['Kids room', 'Entryway', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/name-in-daisies/front.webp', w: 1600, h: 1224, alt: 'Name in Daisies: the name SAMIRA in raised yellow letters on pale blue, with white daisies and small yellow flowers around it' },
      room:  { src: '/images/art/name-in-daisies/room.webp',  w: 1600, h: 1600, label: 'In hand', alt: 'The SAMIRA sample of Name in Daisies held in one hand' }
    }
  },
  {
    slug: 'grow',
    title: 'Grow',
    year: 2026,
    added: '2026-12-31',
    price: 3599,
    concept: 'The word Grow in raised turquoise letters on soft blush beige. Turquoise blooms, cream and taupe roses and little white flowers are sculpted around it, petal by petal, with curling green vines.',
    holds: 'A small daily reminder that good things take their time.',
    size: { w: 30, h: 23 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, with raised letters, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'cool',
    style: 'names',
    palette: [{ name: 'turquoise', hex: '#5FB9BC' }, { name: 'blush', hex: '#CDB3A3' }, { name: 'taupe', hex: '#A68E79' }, { name: 'leaf', hex: '#9DAE77' }],
    tags: ['florals', 'botanical', 'calm'],
    suits: ['Kids room', 'Entryway', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/grow/front.webp', w: 1600, h: 1224, alt: 'Grow: the word Grow in raised turquoise letters on blush beige, with turquoise, cream and taupe flowers around it' },
      room:  { src: '/images/art/grow/room.webp',  w: 1600, h: 1600, label: 'In hand', alt: 'Grow held in one hand' }
    }
  },
  // ── Round florals (user, 2026-12-31) ──
  {
    slug: 'sunlit-garden',
    title: 'Sunlit Garden',
    year: 2026,
    added: '2026-12-31',
    price: 1999,
    concept: 'A round canvas painted soft aqua, with a garden growing up from the lower edge. Two large butter-yellow blooms with brown centres sit among little pink roses, tiny white and pink flowers and fresh green leaves, each petal pressed in texture paste.',
    holds: 'A summer garden at its fullest, gathered into one small circle.',
    size: { d: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'round',
    family: 'cool',
    style: 'meadows',
    palette: [{ name: 'aqua', hex: '#8CC4C4' }, { name: 'butter', hex: '#D9BF68' }, { name: 'rose', hex: '#EE8FB0' }, { name: 'leaf', hex: '#7A9A55' }],
    tags: ['florals', 'botanical', 'joyful'],
    suits: ['Bedroom', 'Entryway', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/sunlit-garden/front.webp', w: 1600, h: 1600, alt: 'Sunlit Garden: a round aqua canvas with two large butter-yellow flowers, small pink roses, white blossoms and green leaves in raised texture' },
      room:  { src: '/images/art/sunlit-garden/room.webp',  w: 1600, h: 1200, alt: 'Sunlit Garden standing on a dark wooden dresser between a speaker and a potted plant' }
    }
  },
  {
    slug: 'lavender-hill',
    title: 'Lavender Hill',
    year: 2026,
    added: '2026-12-31',
    price: 1999,
    concept: 'A round canvas in fresh spring green, with wildflowers rising across it. Sprigs of lavender, pink and lilac blooms and small green leaves are pressed petal by petal in texture paste, with dotted yellow grasses and a soft wash of white behind them.',
    holds: 'A walk up a green hill, with lavender brushing past on both sides.',
    size: { d: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'round',
    family: 'cool',
    style: 'meadows',
    palette: [{ name: 'moss', hex: '#A9B96B' }, { name: 'lavender', hex: '#A48CCB' }, { name: 'pink', hex: '#EE9DBB' }, { name: 'leaf', hex: '#6FA463' }],
    tags: ['florals', 'botanical', 'joyful'],
    suits: ['Bedroom', 'Entryway', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lavender-hill/front.webp', w: 1600, h: 1600, alt: 'Lavender Hill: a round spring-green canvas with raised lavender sprigs, pink and lilac flowers, green leaves and dotted yellow grasses' },
      room:  { src: '/images/art/lavender-hill/room.webp',  w: 1600, h: 1200, alt: 'Lavender Hill standing on a dark wooden dresser between a speaker and a potted plant' }
    }
  },
  {
    slug: 'morning-tulips',
    title: 'Morning Tulips',
    year: 2026,
    added: '2026-12-31',
    price: 1999,
    concept: 'A round canvas that fades from pale blue sky to soft mint, with a field of tulips swaying across it. Each white and lemon cup is pressed in a few strokes of paste, on fine green stems with sage leaves and sprays of tiny white dots.',
    holds: 'An early morning in a tulip field, before anyone else is awake.',
    size: { d: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'round',
    family: 'cool',
    style: 'meadows',
    palette: [{ name: 'sky', hex: '#9CC6CB' }, { name: 'mint', hex: '#92CDA6' }, { name: 'lemon', hex: '#E3D867' }, { name: 'white', hex: '#EFE9E8' }],
    tags: ['florals', 'botanical', 'calm'],
    suits: ['Bedroom', 'Entryway', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/morning-tulips/front.webp', w: 1600, h: 1600, alt: 'Morning Tulips: a round canvas fading from pale blue to mint, with raised white and lemon tulips on fine green stems' },
      room:  { src: '/images/art/morning-tulips/room.webp',  w: 1600, h: 1200, alt: 'Morning Tulips standing on a dark wooden dresser between a speaker and a potted plant' }
    }
  },
  // ── Signature Pop Colours ──
  {
    slug: 'sherbet-rows',
    title: 'Sherbet Rows',
    year: 2026,
    added: '2026-10-18',
    price: 5599,
    concept: 'Eighty-one dabs of texture paste, each pressed down and pulled with the palette knife in a single stroke, so every one ends in a soft, rounded lip. Nine rows in three bands, bubblegum, lemon and aqua, laid over a faint pencil grid that still shows between them.',
    holds: 'A sweet-shop counter on a summer holiday, every row a different flavour. It is about the quiet joy of doing one small, satisfying thing again and again until it adds up to something bright.',
    size: { w: 30, h: 40 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'warm',
    style: 'scales',
    palette: [
      { name: 'bubblegum', hex: '#D594B4' },
      { name: 'blush', hex: '#E0C2D3' },
      { name: 'lemon', hex: '#ECEB76' },
      { name: 'aqua', hex: '#9BD0C7' }
    ],
    tags: ['pop-pastels', 'joyful', 'abstract', 'geometric'],
    suits: ['Living room', 'Kids room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/sherbet-rows/front.webp', w: 1200, h: 1600, alt: 'Sherbet Rows: nine rows of rounded texture-paste dabs in bubblegum pink, lemon and aqua on white canvas' },
      room:  { src: '/images/art/sherbet-rows/room.webp',  w: 1600, h: 1200, alt: 'Sherbet Rows on a white wall above a mustard armchair beside a brass floor lamp' }
    }
  },
  {
    slug: 'lilac-dahlia-no-1',
    title: 'Lilac Dahlia No. 1',
    year: 2026,
    added: '2026-10-18',
    price: 3599,
    concept: 'One full bloom built from the outside in: a ring of orchid petals, then rings that soften to lilac and finally white, each petal pressed down with the rounded tip of the knife so it overlaps the one before. A cluster of raised orchid dots sits at the centre.',
    holds: 'The way a flower opens, slowly and then all at once. It is a reminder that softness can hold a quiet kind of strength.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'cool',
    style: 'dahlias',
    palette: [
      { name: 'orchid', hex: '#CF8ED2' },
      { name: 'lilac', hex: '#E7D5E9' },
      { name: 'milk', hex: '#F3EFF2' },
      { name: 'plum', hex: '#A9679F' }
    ],
    tags: ['florals', 'pop-pastels', 'calm', 'christmas'],
    suits: ['Bedroom', 'Living room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-dahlia-no-1/front.webp', w: 1600, h: 1600, alt: 'Lilac Dahlia No. 1: a round bloom of overlapping texture-paste petals fading from orchid at the edge to white at the centre' },
      room:  { src: '/images/art/lilac-dahlia-no-1/room.webp',  w: 1600, h: 1200, alt: 'Lilac Dahlia No. 1 standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'matcha-tide',
    title: 'Matcha Tide',
    year: 2026,
    added: '2026-10-18',
    price: 3599,
    concept: 'Two broad waves of matcha green, combed into fine parallel ridges that catch the light, drift across the canvas between lanes of rough cream paste. Two forest-green quarter circles anchor opposite corners, their ridges curving like the rings of a tree.',
    holds: 'A slow river through a green valley, the kind of view that lowers your shoulders. It is about letting life flow around the things that keep you grounded.',
    size: { w: 23, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'green',
    style: 'waves',
    palette: [
      { name: 'matcha', hex: '#AEC4AF' },
      { name: 'mint', hex: '#C9DCC6' },
      { name: 'cream', hex: '#EEE9E1' },
      { name: 'forest', hex: '#1F4A1C' }
    ],
    tags: ['pop-pastels', 'abstract', 'landscape', 'calm'],
    suits: ['Living room', 'Study', 'Entryway'],
    status: 'available',
    featured: true,
    images: {
      front: { src: '/images/art/matcha-tide/front.webp', w: 1227, h: 1600, alt: 'Matcha Tide: combed matcha-green waves between cream paste, with forest-green quarter circles in two corners' },
      room:  { src: '/images/art/matcha-tide/room.webp',  w: 1600, h: 1200, alt: 'Matcha Tide standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'strawberry-swatches',
    title: 'Strawberry Swatches',
    year: 2026,
    added: '2026-10-18',
    price: 1199,
    concept: 'Twelve bars of texture paste in two columns on a mint ground, stepping from milk white through blush to deep raspberry. Each pair carries a different knife texture, from soft waves to crumpled peaks, so the colour and the surface change together.',
    holds: 'A swatch card for a strawberry-milk day, every shade of pink side by side. It celebrates the small differences that make each day its own.',
    size: { w: 20, h: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'warm',
    style: 'checks',
    palette: [
      { name: 'mint', hex: '#BFD0C3' },
      { name: 'blush', hex: '#F1C6E3' },
      { name: 'strawberry', hex: '#E299BB' },
      { name: 'raspberry', hex: '#AE5B85' }
    ],
    tags: ['pop-pastels', 'geometric', 'joyful', 'christmas'],
    suits: ['Bedroom', 'Kids room', 'Study'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/strawberry-swatches/front.webp', w: 1600, h: 1600, alt: 'Strawberry Swatches: twelve textured bars stepping from white to deep pink on a mint background' },
      room:  { src: '/images/art/strawberry-swatches/room.webp',  w: 1600, h: 1200, alt: 'Strawberry Swatches standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'marigold-scales',
    title: 'Marigold Scales',
    year: 2026,
    added: '2026-10-18',
    price: 1599,
    concept: 'Overlapping fans of scallops rise like hills, each scallop pressed with the knife so the paste lifts into a raised rim. Pale butter at the top deepens into marigold, then soft celery and a deep pine green in the bottom corner.',
    holds: 'Late-afternoon sun over terraced fields, warm gold giving way to cool green. It is about the comfort of things that build up, layer upon layer, over time.',
    size: { w: 25, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'portrait',
    family: 'green',
    style: 'scales',
    palette: [
      { name: 'butter', hex: '#F1E3A6' },
      { name: 'marigold', hex: '#C9973F' },
      { name: 'celery', hex: '#D3E2C4' },
      { name: 'pine', hex: '#2F5A33' }
    ],
    tags: ['pop-pastels', 'geometric', 'earthy'],
    suits: ['Living room', 'Dining', 'Study'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/marigold-scales/front.webp', w: 1333, h: 1600, alt: 'Marigold Scales: fans of raised scallop outlines in butter, marigold, celery and pine green' },
      room:  { src: '/images/art/marigold-scales/room.webp',  w: 1600, h: 1200, alt: 'Marigold Scales standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'sorbet-shells',
    title: 'Sorbet Shells',
    year: 2026,
    added: '2026-10-18',
    price: 1599,
    concept: 'Rows of small shells run diagonally across the canvas in lemon, peach, sage and lilac. Each shell is pressed in with the knife and fanned with fine ribs, then left glossy so the light runs along every ridge.',
    holds: 'A beach walk with pockets full of shells, sorted by colour. It holds the simple happiness of collecting small, beautiful things.',
    size: { w: 25, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'portrait',
    family: 'warm',
    style: 'scales',
    palette: [
      { name: 'lemon', hex: '#E9E58F' },
      { name: 'peach', hex: '#E3B79E' },
      { name: 'sage', hex: '#B9CDBF' },
      { name: 'lilac', hex: '#BDB3E4' }
    ],
    tags: ['pop-pastels', 'seascape', 'geometric', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Entryway'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/sorbet-shells/front.webp', w: 1333, h: 1600, alt: 'Sorbet Shells: diagonal rows of ribbed shell shapes in lemon, peach, sage and lilac' },
      room:  { src: '/images/art/sorbet-shells/room.webp',  w: 1600, h: 1200, alt: 'Sorbet Shells standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'lilac-dahlia-no-2',
    title: 'Lilac Dahlia No. 2',
    year: 2026,
    added: '2026-10-18',
    price: 3599,
    concept: 'Two half-blooms reach in from opposite corners, leaving a quiet band of white canvas between them. Petals step from orchid at the edge to lilac and almost white near the centre, each pressed so its rim stands just above the last.',
    holds: 'Two people leaning towards each other across a room. It is about the space in between that still connects them.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'cool',
    style: 'dahlias',
    palette: [
      { name: 'orchid', hex: '#C88CC6' },
      { name: 'lilac', hex: '#DABDDE' },
      { name: 'milk', hex: '#F1EEF1' }
    ],
    tags: ['florals', 'pop-pastels', 'calm', 'christmas'],
    suits: ['Bedroom', 'Living room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-dahlia-no-2/front.webp', w: 1600, h: 1600, alt: 'Lilac Dahlia No. 2: two half-blooms of layered petals reaching in from opposite corners' },
      room:  { src: '/images/art/lilac-dahlia-no-2/room.webp',  w: 1600, h: 1200, alt: 'Lilac Dahlia No. 2 standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'guava-blossoms',
    title: 'Guava Blossoms',
    year: 2026,
    added: '2026-10-23',
    price: 1999,
    concept: 'A hot pink ground washed through to coral, with a paler painted panel at its centre. A drift of knife-pressed blossoms runs corner to corner: white petals edged in coral, and a few bright orange flowers that glow against the pink.',
    holds: 'The bright, giddy end of a summer evening, when everything is turned up a little loud and that is the fun of it.',
    size: { w: 20, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'warm',
    style: 'meadows',
    palette: [
      { name: 'guava', hex: '#FC6292' },
      { name: 'coral', hex: '#FC7C7C' },
      { name: 'blush', hex: '#FBC6C5' },
      { name: 'petal', hex: '#FEE7EC' }
    ],
    tags: ['florals', 'pop-pastels', 'joyful', 'gradient', 'christmas'],
    suits: ['Kids room', 'Bedroom', 'Living room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/guava-blossoms/front.webp', w: 1280, h: 1600, alt: 'Guava Blossoms: white and orange textured blossoms drifting across a hot pink to coral ground' },
      room:  { src: '/images/art/guava-blossoms/room.webp',  w: 1600, h: 1200, alt: 'Guava Blossoms standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'candy-whirl',
    title: 'Candy Whirl',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'Thick strokes of paste in pink, lemon, mint, white and coral, laid down with the edge of the knife in loose rings that tighten towards the centre, over a square of sky blue on white canvas. Flecks of the blue show through between the rings.',
    holds: 'A day spinning in the best way, too many good things happening at once.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'warm',
    style: 'swirls',
    palette: [
      { name: 'bubblegum', hex: '#F3A4B4' },
      { name: 'lemon', hex: '#FCF07B' },
      { name: 'mint', hex: '#ACD9D7' },
      { name: 'milk', hex: '#F8F8F8' }
    ],
    tags: ['abstract', 'pop-pastels', 'joyful'],
    suits: ['Living room', 'Kids room', 'Study'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/candy-whirl/front.webp', w: 1600, h: 1600, alt: 'Candy Whirl: a spiral of thick pink, lemon, mint and white knife strokes over sky blue' },
      room:  { src: '/images/art/candy-whirl/room.webp',  w: 1600, h: 1200, alt: 'Candy Whirl standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'bubblegum-dahlia',
    title: 'Bubblegum Dahlia',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'One broad dahlia in bubblegum pink, each wide petal spread flat with the knife and edged where it meets the next. A white inner ring holds a small lemon flower at the centre, and a border of raised lemon dots frames the white canvas.',
    holds: 'A single flower given all the room it needs; a small celebration to keep on the wall.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'warm',
    style: 'dahlias',
    palette: [
      { name: 'bubblegum', hex: '#E2A5D2' },
      { name: 'blush', hex: '#F5C9EB' },
      { name: 'milk', hex: '#FEFDFE' },
      { name: 'lemon', hex: '#FBFAA1' }
    ],
    tags: ['florals', 'pop-pastels', 'joyful'],
    suits: ['Bedroom', 'Kids room'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-11-24)
    featured: false,
    images: {
      front: { src: '/images/art/bubblegum-dahlia/front.webp', w: 1600, h: 1600, alt: 'Bubblegum Dahlia: one large pink textured dahlia with a lemon centre inside a border of lemon dots' },
      room:  { src: '/images/art/bubblegum-dahlia/room.webp',  w: 1600, h: 1200, alt: 'Bubblegum Dahlia standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'lemonade-checks',
    title: 'Lemonade Checks',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'A four-by-four grid of aqua and lemon squares on white canvas, each holding one piped flower with a dotted centre: butter flowers on the aqua, sage flowers on the lemon. Small white dots of paste mark where the corners meet.',
    holds: 'The cheer of a tiled kitchen in summer, orderly and bright at the same time.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'green',
    style: 'checks',
    palette: [
      { name: 'aqua', hex: '#86C8C9' },
      { name: 'lemon', hex: '#F8EA6A' },
      { name: 'sage', hex: '#C1D0B1' },
      { name: 'butter', hex: '#FBF9B1' }
    ],
    tags: ['florals', 'geometric', 'pop-pastels', 'joyful', 'christmas'],
    suits: ['Kitchen', 'Kids room', 'Dining'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/lemonade-checks/front.webp', w: 1600, h: 1600, alt: 'Lemonade Checks: sixteen piped flowers on an aqua and lemon checkerboard' },
      room:  { src: '/images/art/lemonade-checks/room.webp',  w: 1600, h: 1200, alt: 'Lemonade Checks standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'iris-scales',
    title: 'Iris Scales',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'Rows of rounded scales pressed with the curve of the knife, each one lifting at its edge, shaded row by row from white at the top to deep violet at the base. A lilac ground shows as a border on all four sides.',
    holds: 'Dusk arriving slowly, one shade at a time, until the evening settles in.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'cool',
    style: 'scales',
    palette: [
      { name: 'milk', hex: '#EDEFFC' },
      { name: 'lavender', hex: '#C8C7DE' },
      { name: 'lilac', hex: '#ABA6BD' },
      { name: 'iris', hex: '#9591AD' }
    ],
    tags: ['abstract', 'geometric', 'pop-pastels', 'calm'],
    suits: ['Bedroom', 'Study'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-11-24)
    featured: false,
    images: {
      front: { src: '/images/art/iris-scales/front.webp', w: 1600, h: 1600, alt: 'Iris Scales: rows of raised scallops shading from white to deep violet on a lilac ground' },
      room:  { src: '/images/art/iris-scales/room.webp',  w: 1600, h: 1200, alt: 'Iris Scales standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'melon-checks',
    title: 'Melon Checks',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'A five-by-five grid of melon and mint squares, every square holding one piped flower in white, blush, lilac or peach with a dotted centre. Tiny raised dots of paste are scattered across the joins.',
    holds: 'A patchwork quilt of small happy things, each square its own little garden.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'warm',
    style: 'checks',
    palette: [
      { name: 'melon', hex: '#B87B73' },
      { name: 'mint', hex: '#6A9B93' },
      { name: 'blush', hex: '#CAB5B5' },
      { name: 'milk', hex: '#EDE9EC' }
    ],
    tags: ['florals', 'geometric', 'pop-pastels', 'joyful'],
    suits: ['Kids room', 'Bedroom', 'Dining'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-11-24)
    featured: false,
    images: {
      front: { src: '/images/art/melon-checks/front.webp', w: 1600, h: 1600, alt: 'Melon Checks: twenty-five piped pastel flowers on a melon and mint checkerboard' },
      room:  { src: '/images/art/melon-checks/room.webp',  w: 1600, h: 1200, alt: 'Melon Checks standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'dawn-garden',
    title: 'Dawn Garden',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'A ground that fades from lilac at the top through pink to warm lemon at the base, filled edge to edge with flowers: large blush blooms drawn in fine white lines of paste, lilac and cream petals knifed flat, and dozens of tiny dotted flowers in between.',
    holds: 'The first light of the morning, when the sky is every soft colour at once.',
    size: { w: 15, h: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'portrait',
    family: 'warm',
    style: 'blooms',
    palette: [
      { name: 'rose', hex: '#C19295' },
      { name: 'lilac', hex: '#A48CA3' },
      { name: 'apricot', hex: '#CFB59F' },
      { name: 'cream', hex: '#EEE2E1' }
    ],
    tags: ['florals', 'pop-pastels', 'joyful'],
    suits: ['Bedroom', 'Living room'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/dawn-garden/front.webp', w: 1200, h: 1600, alt: 'Dawn Garden: outlined blush flowers and cream petals over a lilac to pink to lemon ground' },
      room:  { src: '/images/art/dawn-garden/room.webp',  w: 1600, h: 1200, alt: 'Dawn Garden standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'sunset-scales',
    title: 'Sunset Scales',
    year: 2026,
    added: '2026-11-01',
    price: 9999,
    concept: 'Hundreds of rounded scales, each pressed and lifted with the knife, run in rows from blush and coral through red, orange and yellow down to sea green and teal at the base. The colours swirl into one another like a sky turning over the water.',
    holds: 'The few minutes when the sun goes down over the sea and every colour shows up at once.',
    size: { w: 40, h: 50 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'warm',
    style: 'scales',
    palette: [
      { name: 'papaya', hex: '#EF8B6D' },
      { name: 'tangerine', hex: '#FA8E3B' },
      { name: 'coral', hex: '#E76156' },
      { name: 'teal', hex: '#41656D' }
    ],
    tags: ['pop-pastels', 'abstract', 'seascape', 'joyful'],
    suits: ['Living room', 'Dining', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/sunset-scales/front.webp', w: 1274, h: 1600, alt: 'Sunset Scales: rows of raised knife-pressed scales shading from coral, red and orange to sea green and teal' },
      room:  { src: '/images/art/sunset-scales/room.webp',  w: 1600, h: 1200, alt: 'Sunset Scales on a deep blue wall above a grey sofa' }
    }
  },
  {
    slug: 'seafoam-scales',
    title: 'Seafoam Scales',
    year: 2026,
    added: '2026-11-19',
    price: 9999,
    concept: 'Rows of rounded scales pressed edge to edge across the canvas, each a single dab of paste. Bubblegum pink and soft gold at the top shift down into seafoam and deep lagoon teal at the bottom.',
    holds: 'A sunset reflected in shallow water, broken into a thousand ripples.',
    size: { w: 50, h: 40 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'cool',
    style: 'scales',
    palette: [
      { name: 'bubblegum', hex: '#CE8E9D' },
      { name: 'mustard', hex: '#B69E68' },
      { name: 'seafoam', hex: '#669693' },
      { name: 'lagoon', hex: '#437E7A' }
    ],
    tags: ['abstract', 'pop-pastels', 'earthy', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Dining'],
    status: 'available',
    featured: true,
    images: {
      front: { src: '/images/art/seafoam-scales/front.webp', w: 1600, h: 1275, alt: 'Seafoam Scales: rows of raised scales shading from bubblegum pink and gold into seafoam and teal' },
      room:  { src: '/images/art/seafoam-scales/room.webp',  w: 1600, h: 1200, alt: 'Seafoam Scales on a white wall above a pale grey sofa' }
    }
  },
  // ── The Bloom Room ──
  {
    slug: 'butter-daisies',
    title: 'Butter Daisies',
    year: 2026,
    added: '2026-10-18',
    price: 1599,
    concept: 'Butter-yellow daisies scattered across a sage ground, each petal pulled out from the centre with the knife so it lifts at the tip. Teal leaves are pressed in between, and every centre is dotted with plum.',
    holds: 'A breakfast table on a bright morning. It holds the easy, everyday cheer of flowers that ask for nothing.',
    size: { w: 30, h: 23 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'landscape',
    family: 'cool',
    style: 'blooms',
    palette: [
      { name: 'sage', hex: '#ADC7AA' },
      { name: 'butter', hex: '#EFD7A4' },
      { name: 'teal', hex: '#6FB5A8' },
      { name: 'plum', hex: '#9C7A93' }
    ],
    tags: ['florals', 'joyful'],
    suits: ['Dining', 'Living room', 'Kitchen'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/butter-daisies/front.webp', w: 1600, h: 1227, alt: 'Butter Daisies: yellow textured daisies with plum centres and teal leaves on a sage ground' },
      room:  { src: '/images/art/butter-daisies/room.webp',  w: 1600, h: 1200, alt: 'Butter Daisies standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'mint-stripe-posy',
    title: 'Mint Stripe Posy',
    year: 2026,
    added: '2026-10-18',
    price: 1599,
    concept: 'A loose bouquet of raspberry, blush, white and lavender blooms rises from a white vase combed into fine vertical ridges. Behind it, wide mint and milk stripes give the posy a cheerful, café-awning backdrop.',
    holds: 'Flowers brought home on an ordinary day, just because. It is about the small gestures that make a house feel loved.',
    size: { w: 25, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'portrait',
    family: 'green',
    style: 'bouquets',
    palette: [
      { name: 'mint', hex: '#8AC9BC' },
      { name: 'milk', hex: '#F2F0EC' },
      { name: 'raspberry', hex: '#C2577F' },
      { name: 'lavender', hex: '#9B86C8' }
    ],
    tags: ['florals', 'botanical', 'joyful', 'christmas'],
    suits: ['Living room', 'Entryway', 'Dining'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/mint-stripe-posy/front.webp', w: 1333, h: 1600, alt: 'Mint Stripe Posy: a textured bouquet in a ribbed white vase against mint and white stripes' },
      room:  { src: '/images/art/mint-stripe-posy/room.webp',  w: 1600, h: 1200, alt: 'Mint Stripe Posy standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'honey-blooms',
    title: 'Honey Blooms',
    year: 2026,
    added: '2026-10-18',
    price: 1199,
    concept: 'Large cornflower daisies and bubblegum blossoms crowd a warm honey ground, with berry buds and tiny pale forget-me-nots tucked into every gap. Each petal is a single press of the knife, so the whole surface ripples.',
    holds: 'A garden in full summer, too busy to keep tidy. It celebrates abundance, and the joy of not leaving any space empty.',
    size: { w: 20, h: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'warm',
    style: 'blooms',
    palette: [
      { name: 'honey', hex: '#F1C15B' },
      { name: 'cornflower', hex: '#AFC3E6' },
      { name: 'bubblegum', hex: '#EBA3C6' },
      { name: 'berry', hex: '#A9446F' }
    ],
    tags: ['florals', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/honey-blooms/front.webp', w: 1600, h: 1600, alt: 'Honey Blooms: cornflower-blue daisies and pink blossoms packed onto a honey-yellow ground' },
      room:  { src: '/images/art/honey-blooms/room.webp',  w: 1600, h: 1200, alt: 'Honey Blooms standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'forget-me-nots',
    title: 'Forget-Me-Nots',
    year: 2026,
    added: '2026-10-18',
    price: 1199,
    concept: 'Three heavy white blossoms and a drift of cornflower forget-me-nots, each dotted with gold, sit on a blush square inside a frame of rough oyster-grey paste. Mint leaves trail out past the edge of the square.',
    holds: 'A keepsake for someone you hold close. It is about remembering gently, and carrying people with you.',
    size: { w: 20, h: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'cool',
    style: 'blooms',
    palette: [
      { name: 'oyster', hex: '#D9D7D2' },
      { name: 'blush', hex: '#D9B8A6' },
      { name: 'cornflower', hex: '#6F9AD6' },
      { name: 'mint', hex: '#BFE3D8' }
    ],
    tags: ['florals', 'calm', 'christmas'],
    suits: ['Bedroom', 'Living room', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/forget-me-nots/front.webp', w: 1600, h: 1600, alt: 'Forget-Me-Nots: white blossoms and blue forget-me-nots on a blush square framed by textured grey paste' },
      room:  { src: '/images/art/forget-me-nots/room.webp',  w: 1600, h: 1200, alt: 'Forget-Me-Nots standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'raspberry-lilies',
    title: 'Raspberry Lilies',
    year: 2026,
    added: '2026-10-18',
    price: 799,
    concept: 'Star-shaped lilies in raspberry and blush open across a teal ground, their centres crowded with raised white and lemon dots. Small pink blossoms and lime and mint leaves fill the space between them.',
    holds: 'A warm evening when the garden smells strongest. It holds the confidence of flowers that open wide.',
    size: { w: 20, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'landscape',
    family: 'cool',
    style: 'blooms',
    palette: [
      { name: 'teal', hex: '#66AFC7' },
      { name: 'raspberry', hex: '#883D65' },
      { name: 'blush', hex: '#E192AC' },
      { name: 'lime', hex: '#D4E59A' }
    ],
    tags: ['florals', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Dining'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/raspberry-lilies/front.webp', w: 1600, h: 1200, tight: false, alt: 'Raspberry Lilies: raspberry and blush lilies with small pink blossoms and lime leaves on a teal ground' },
      room:  { src: '/images/art/raspberry-lilies/room.webp',  w: 1600, h: 1200, alt: 'Raspberry Lilies standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'blossom-checks',
    title: 'Blossom Checks',
    year: 2026,
    added: '2026-10-18',
    price: 799,
    concept: 'Sixteen blooms sit one to a square on a lemon and rose checkerboard, each pressed petal by petal with a raised dotted centre. The flowers move through violet, lilac and blush, so no two neighbours match.',
    holds: 'A quilt of small, happy things, one for each day of the week and then some. It is about order that still feels playful.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'cool',
    style: 'checks',
    palette: [
      { name: 'lemon', hex: '#E2E58A' },
      { name: 'rose', hex: '#D6A1C6' },
      { name: 'lilac', hex: '#B3A8E3' },
      { name: 'violet', hex: '#6457B5' }
    ],
    tags: ['florals', 'geometric', 'joyful', 'christmas'],
    suits: ['Kids room', 'Bedroom', 'Study'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/blossom-checks/front.webp', w: 1600, h: 1600, alt: 'Blossom Checks: sixteen textured flowers in violet, lilac and blush on a lemon and pink checkerboard' },
      room:  { src: '/images/art/blossom-checks/room.webp',  w: 1600, h: 1200, alt: 'Blossom Checks standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'gingham-garden',
    title: 'Gingham Garden',
    year: 2026,
    added: '2026-12-14',
    price: 3599,
    concept: 'Blossoms in bubblegum pink, butter, marigold and white are scattered over a blush and cream gingham ground, with sage leaves and lilac petals tucked between them. Each petal was pressed with the flat of the knife, and the centres are finished in tiny raised dots and fine yellow stamens.',
    holds: 'A picnic cloth on the first warm day of spring, covered in flowers. It is about the easy joy of a garden in full bloom.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'warm',
    style: 'checks',
    palette: [
      { name: 'blush', hex: '#EFCBC2' },
      { name: 'bubblegum', hex: '#F28DB4' },
      { name: 'butter', hex: '#F1DA7E' },
      { name: 'sage', hex: '#B9D3A8' }
    ],
    tags: ['florals', 'joyful', 'christmas'],
    suits: ['Living room', 'Bedroom', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/gingham-garden/front.webp', w: 1320, h: 1320, alt: 'Gingham Garden: raised pink, yellow and white blossoms with sage leaves on a blush and cream gingham canvas' },
      room:  { src: '/images/art/gingham-garden/room.webp',  w: 1600, h: 1200, alt: 'Gingham Garden standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'lemon-and-lilac',
    title: 'Lemon and Lilac',
    year: 2026,
    added: '2026-10-18',
    price: 1199,
    concept: 'Four broad blossoms, two lemon and two lilac, fill an oat-pink ground, each outlined with a raised rim and veined with fine white lines drawn into the wet paste. Pale sage leaves sit flat between them.',
    holds: 'Two soft colours sharing one space without competing. It is about balance, and letting gentle things take up room.',
    size: { w: 20, h: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'cool',
    style: 'blooms',
    palette: [
      { name: 'lemon', hex: '#E8E39A' },
      { name: 'lilac', hex: '#C8BEE8' },
      { name: 'oat', hex: '#DCD3CC' },
      { name: 'sage', hex: '#BFD8C8' }
    ],
    tags: ['florals', 'calm'],
    suits: ['Bedroom', 'Living room'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/lemon-and-lilac/front.webp', w: 1600, h: 1600, alt: 'Lemon and Lilac: large textured lemon and lilac blossoms with white vein lines on a soft oat ground' },
      room:  { src: '/images/art/lemon-and-lilac/room.webp',  w: 1600, h: 1200, alt: 'Lemon and Lilac standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'meadow-morning',
    title: 'Meadow Morning',
    year: 2026,
    added: '2026-10-18',
    price: 3599,
    concept: 'A painted sky drifts from blue into a lime-green field, and over it rise wildflowers on thin dark stems: cornflower stars, lilac bells and apricot lilies, each petal sculpted in paste so the flowers stand off the painted ground.',
    holds: 'The first warm walk of spring, when everything seems to bloom at once. It holds the feeling of fresh air and a long day ahead.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'green',
    style: 'meadows',
    palette: [
      { name: 'sky', hex: '#6FA7DA' },
      { name: 'lime', hex: '#C9E08E' },
      { name: 'apricot', hex: '#F2CC86' },
      { name: 'lilac', hex: '#D3C3E8' }
    ],
    tags: ['florals', 'landscape', 'joyful'],
    suits: ['Living room', 'Entryway', 'Study'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/meadow-morning/front.webp', w: 1600, h: 1600, alt: 'Meadow Morning: textured wildflowers in blue, lilac and apricot on dark stems against a painted blue and green sky' },
      room:  { src: '/images/art/meadow-morning/room.webp',  w: 1600, h: 1200, alt: 'Meadow Morning standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'blossom-dusk',
    title: 'Blossom Dusk',
    year: 2026,
    added: '2026-10-18',
    price: 3599,
    concept: 'A single blossom branch reaches across a painted sky that turns from peach to lavender. Blush and lilac flowers, mint leaves and loose petals are each pressed in paste, and a few petals drift down towards the corner.',
    holds: 'The quiet hour when the light goes soft and the day lets go. It is about the beauty of things that are passing.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'cool',
    style: 'meadows',
    palette: [
      { name: 'peach', hex: '#EBC0A8' },
      { name: 'lavender', hex: '#B4ADD6' },
      { name: 'blush', hex: '#E5B5C8' },
      { name: 'mint', hex: '#8FD0B5' }
    ],
    tags: ['florals', 'botanical', 'calm', 'christmas'],
    suits: ['Bedroom', 'Living room', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/blossom-dusk/front.webp', w: 1600, h: 1600, alt: 'Blossom Dusk: a textured blossom branch with falling petals over a painted peach and lavender sky' },
      room:  { src: '/images/art/blossom-dusk/room.webp',  w: 1600, h: 1200, alt: 'Blossom Dusk standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'mauve-posy',
    title: 'Mauve Posy',
    year: 2026,
    added: '2026-10-18',
    price: 1199,
    concept: 'Two thick white daisies with orange centres, peach five-petal blossoms and lime flowers gather on a mauve ground, framed by long teal leaves. The white petals are built up highest, so they catch the light first.',
    holds: 'A small bunch picked on the way home, gathered without a plan. It holds the charm of things put together simply.',
    size: { w: 20, h: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'warm',
    style: 'blooms',
    palette: [
      { name: 'mauve', hex: '#D8BDC4' },
      { name: 'milk', hex: '#F6F4F1' },
      { name: 'peach', hex: '#F3C1A8' },
      { name: 'teal', hex: '#4FA394' }
    ],
    tags: ['florals', 'calm'],
    suits: ['Bedroom', 'Living room', 'Entryway'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/mauve-posy/front.webp', w: 1600, h: 1600, alt: 'Mauve Posy: white daisies, peach blossoms and lime flowers with teal leaves on a mauve ground' },
      room:  { src: '/images/art/mauve-posy/room.webp',  w: 1600, h: 1200, alt: 'Mauve Posy standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'latte-hearts',
    title: 'Latte Hearts',
    year: 2026,
    added: '2026-10-18',
    price: 1199,
    concept: 'A latte and oat checkerboard where cream blossoms with cocoa-dotted centres alternate with soft, swirled hearts. Everything stays in one warm family of neutrals, so the texture does all the talking.',
    holds: 'Love and growth, side by side and taking turns. It is about the steady rhythm of a home that is cared for.',
    size: { w: 20, h: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'neutral',
    style: 'checks',
    palette: [
      { name: 'latte', hex: '#C3A288' },
      { name: 'oat', hex: '#E3D3C2' },
      { name: 'cream', hex: '#F6F1EA' },
      { name: 'cocoa', hex: '#8C654D' }
    ],
    tags: ['florals', 'neutrals', 'geometric', 'minimal', 'christmas'],
    suits: ['Bedroom', 'Living room', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/latte-hearts/front.webp', w: 1600, h: 1600, alt: 'Latte Hearts: cream textured blossoms and hearts alternating on a latte and oat checkerboard' },
      room:  { src: '/images/art/latte-hearts/room.webp',  w: 1600, h: 1200, alt: 'Latte Hearts standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'raspberry-and-lime',
    title: 'Raspberry and Lime',
    year: 2026,
    added: '2026-10-18',
    price: 799,
    concept: 'Raspberry and bubblegum blossoms with pearl-dotted centres climb across a shimmering pearl ground, with sprays of lime leaves and loose petals in between. The petals are pressed thick and glossy, so they read almost like sugar work.',
    holds: 'A fruit-bowl brightness for a room that needs waking up. It is about choosing joy, loudly.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'warm',
    style: 'blooms',
    palette: [
      { name: 'raspberry', hex: '#BF4D75' },
      { name: 'bubblegum', hex: '#E28DAD' },
      { name: 'lime', hex: '#D8EFA0' },
      { name: 'pearl', hex: '#EEECEA' }
    ],
    tags: ['florals', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Kids room'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/raspberry-and-lime/front.webp', w: 1600, h: 1600, alt: 'Raspberry and Lime: glossy raspberry and pink blossoms with lime leaves on a pearl ground' },
      room:  { src: '/images/art/raspberry-and-lime/room.webp',  w: 1600, h: 1200, alt: 'Raspberry and Lime standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'sage-lace',
    title: 'Sage Lace',
    year: 2026,
    added: '2026-10-23',
    price: 1199,
    concept: 'Blush-white flowers and leafy sprigs drawn in raised lines of texture paste on a soft sage ground, each petal filled with a thin pull of the knife so the outlines stand proud like lace. A dot of butter yellow sits at every centre.',
    holds: 'A quiet morning in a garden, when everything is still a little soft at the edges.',
    size: { w: 20, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'portrait',
    family: 'green',
    style: 'blooms',
    palette: [
      { name: 'sage', hex: '#B0BFAB' },
      { name: 'milk', hex: '#F3F4EF' },
      { name: 'pistachio', hex: '#D3D5CC' },
      { name: 'butter', hex: '#E5DD96' }
    ],
    tags: ['florals', 'botanical', 'calm', 'minimal'],
    suits: ['Bedroom', 'Living room', 'Study'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/sage-lace/front.webp', w: 1280, h: 1600, alt: 'Sage Lace: blush-white flowers and leaves outlined in raised paste on a sage-green ground' },
      room:  { src: '/images/art/sage-lace/room.webp',  w: 1600, h: 1200, alt: 'Sage Lace standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'lilac-stripe-posy',
    title: 'Lilac Stripe Posy',
    year: 2026,
    added: '2026-10-23',
    price: 1199,
    concept: 'Wide stripes of lilac and cream painted as a ground, with a vase traced in fine white lines of paste. Above it, a loose bunch of knife-pressed pink stars, lemon tulips, powder-blue forget-me-nots and lilac buds on thin green stems.',
    holds: 'A jar of flowers on a windowsill, picked on the way home for no reason at all.',
    size: { w: 20, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'portrait',
    family: 'cool',
    style: 'bouquets',
    palette: [
      { name: 'lilac', hex: '#D2C5D3' },
      { name: 'cream', hex: '#F4F1E3' },
      { name: 'bubblegum', hex: '#FAB4D0' },
      { name: 'powder', hex: '#ABE2F5' }
    ],
    tags: ['florals', 'botanical', 'calm', 'christmas'],
    suits: ['Bedroom', 'Kitchen', 'Dining'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-stripe-posy/front.webp', w: 1280, h: 1600, alt: 'Lilac Stripe Posy: a bouquet of pink, lemon and blue textured flowers in a white-lined vase on lilac and cream stripes' },
      room:  { src: '/images/art/lilac-stripe-posy/room.webp',  w: 1600, h: 1200, alt: 'Lilac Stripe Posy standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'butter-lilies',
    title: 'Butter Lilies',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'Four large lilies, two in white and two in butter yellow, pulled petal by petal from the centre and scattered over a lilac ground. Small piped flowers in pink, sage and lemon fill the gaps between them with raised dots and loops.',
    holds: 'A busy, happy garden bed in spring, where nothing is planned and everything is blooming.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'cool',
    style: 'blooms',
    palette: [
      { name: 'lilac', hex: '#958FAF' },
      { name: 'butter', hex: '#EFEB97' },
      { name: 'milk', hex: '#EDEAED' },
      { name: 'orchid', hex: '#B07FA4' }
    ],
    tags: ['florals', 'joyful'],
    suits: ['Bedroom', 'Kids room'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/butter-lilies/front.webp', w: 1600, h: 1600, alt: 'Butter Lilies: white and butter-yellow lilies among small piped flowers on a lilac ground' },
      room:  { src: '/images/art/butter-lilies/room.webp',  w: 1600, h: 1200, alt: 'Butter Lilies standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'rosewater-stars',
    title: 'Rosewater Stars',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'Three star-shaped flowers in orchid pink, each petal pulled out to a point with the knife and ringed in white around a lemon centre, on a soft blush ground. Small piped flowers in lemon, sage and white are scattered around them.',
    holds: 'A wish made on a clear night, kept somewhere you will see it every day.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'warm',
    style: 'blooms',
    palette: [
      { name: 'blush', hex: '#CCA7AA' },
      { name: 'orchid', hex: '#EBB8D9' },
      { name: 'lemon', hex: '#F6EC9C' },
      { name: 'oat', hex: '#D7CFBD' }
    ],
    tags: ['florals', 'calm'],
    suits: ['Bedroom', 'Entryway'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/rosewater-stars/front.webp', w: 1600, h: 1600, alt: 'Rosewater Stars: three orchid-pink star flowers and small pastel blooms on a blush ground' },
      room:  { src: '/images/art/rosewater-stars/room.webp',  w: 1600, h: 1200, alt: 'Rosewater Stars standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'lilac-breeze',
    title: 'Lilac Breeze',
    year: 2026,
    added: '2026-11-01',
    price: 5599,
    concept: 'A painted ground that fades from soft pink at the top to lilac at the base, with a border of bare white canvas around it. Dozens of small petals in lemon, pink and lilac are pressed and dragged with the tip of the knife, all drifting the same way across the canvas.',
    holds: 'The hour when a warm breeze carries petals across the garden and nothing needs doing.',
    size: { w: 30, h: 40 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'cool',
    style: 'swirls',
    palette: [
      { name: 'blossom', hex: '#E8BED6' },
      { name: 'lilac', hex: '#A289CF' },
      { name: 'lemon', hex: '#F4EB87' },
      { name: 'milk', hex: '#F8F4F5' }
    ],
    tags: ['florals', 'abstract', 'calm'],
    suits: ['Bedroom', 'Living room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-breeze/front.webp', w: 1193, h: 1600, alt: 'Lilac Breeze: lemon, pink and lilac petals of texture paste drifting across a pink to lilac ground' },
      room:  { src: '/images/art/lilac-breeze/room.webp',  w: 1600, h: 1200, alt: 'Lilac Breeze on a white wall above a mustard armchair beside a brass floor lamp' }
    }
  },
  {
    slug: 'mint-garden',
    title: 'Mint Garden',
    year: 2026,
    added: '2026-11-05',
    price: 1999,
    concept: 'A round canvas painted mint, with a garden of pink daisies growing up from the lower edge. Each petal is a single pressed stroke of paste, among sprigs of lilac lavender, butter-yellow and mint leaves, and small clusters of violet dots.',
    holds: 'A little garden that blooms all year, framed like a window onto spring.',
    size: { d: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'round',
    family: 'green',
    style: 'meadows',
    palette: [
      { name: 'mint', hex: '#7DAA91' },
      { name: 'blush', hex: '#D7BBC5' },
      { name: 'lilac', hex: '#6D638F' },
      { name: 'butter', hex: '#E4EC86' }
    ],
    tags: ['florals', 'botanical', 'joyful', 'christmas'],
    suits: ['Bedroom', 'Kids room', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/mint-garden/front.webp', w: 1600, h: 1600, alt: 'Mint Garden: a round mint canvas with raised pink daisies, lilac lavender sprigs and yellow and mint leaves rising from the lower edge' },
      room:  { src: '/images/art/mint-garden/room.webp',  w: 1600, h: 1200, alt: 'Mint Garden standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'blush-bouquet',
    title: 'Blush Bouquet',
    year: 2026,
    added: '2026-11-19',
    price: 3599,
    concept: 'A square of soft pink painted inside a white canvas border, holding a bouquet in a vase of combed white ridges. Pink tulips and blossoms, cornflower-blue sprigs and butter-yellow flowers are each pressed petal by petal, with fine painted stems and dotted white sprays between them.',
    holds: 'Flowers brought home for no reason at all, kept blooming on the wall.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'warm',
    style: 'bouquets',
    palette: [
      { name: 'blush', hex: '#FAD8DF' },
      { name: 'rose', hex: '#DD849E' },
      { name: 'cornflower', hex: '#91A5D1' },
      { name: 'butter', hex: '#E6DD7F' }
    ],
    tags: ['florals', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Dining'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/blush-bouquet/front.webp', w: 1600, h: 1600, alt: 'Blush Bouquet: a pink square on white canvas holding a vase of combed white ridges and raised pink, blue and yellow flowers' },
      room:  { src: '/images/art/blush-bouquet/room.webp',  w: 1600, h: 1200, alt: 'Blush Bouquet standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'tulip-moon',
    title: 'Tulip Moon',
    year: 2026,
    added: '2026-11-19',
    price: 1999,
    concept: 'A round canvas painted soft lavender, with a field of tulips rising across it. Each violet and lemon cup is pressed in two or three strokes of paste, on fine mint stems, with sprays of tiny white dots between them.',
    holds: 'A spring evening caught in a circle, the kind you would keep on a windowsill.',
    size: { d: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'round',
    family: 'cool',
    style: 'meadows',
    palette: [
      { name: 'lavender', hex: '#B8AEB7' },
      { name: 'violet', hex: '#7E6BAC' },
      { name: 'lemon', hex: '#EBD045' },
      { name: 'mint', hex: '#669C81' }
    ],
    tags: ['florals', 'botanical', 'calm', 'christmas'],
    suits: ['Bedroom', 'Entryway', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/tulip-moon/front.webp', w: 1600, h: 1600, alt: 'Tulip Moon: a round lavender canvas with raised violet and lemon tulips on fine mint stems and sprays of white dots' },
      room:  { src: '/images/art/tulip-moon/room.webp',  w: 1600, h: 1200, alt: 'Tulip Moon standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'pistachio-blooms',
    title: 'Pistachio Blooms',
    year: 2026,
    added: '2026-11-19',
    price: 1599,
    concept: 'Four large blossoms fill a hot-pink ground. Each pistachio petal is spread wide and outlined in a raised rim of paste, around a violet star and a golden, dotted centre.',
    holds: 'Big, happy flowers for a wall that needs cheering up.',
    size: { w: 25, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'portrait',
    family: 'warm',
    style: 'blooms',
    palette: [
      { name: 'pistachio', hex: '#AAA67F' },
      { name: 'bubblegum', hex: '#D5638C' },
      { name: 'violet', hex: '#726696' },
      { name: 'gold', hex: '#AD913F' }
    ],
    tags: ['florals', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Dining'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/pistachio-blooms/front.webp', w: 1328, h: 1600, alt: 'Pistachio Blooms: four large pistachio-green flowers with violet centres, raised in paste on a hot-pink ground' },
      room:  { src: '/images/art/pistachio-blooms/room.webp',  w: 1600, h: 1200, alt: 'Pistachio Blooms standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'lilac-spiral',
    title: 'Lilac Spiral',
    year: 2026,
    added: '2026-11-19',
    price: 3599,
    concept: 'A ground that melts from aqua into lilac, with a softer panel set inside it. Over it, a long trail of single leaf strokes in mint, powder blue, lilac and cream curls into a spiral and sweeps back out across the bottom.',
    holds: 'A slow, looping thought that ends somewhere calm.',
    size: { w: 25, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'cool',
    style: 'swirls',
    palette: [
      { name: 'aqua', hex: '#9AC8C0' },
      { name: 'lilac', hex: '#9F76A4' },
      { name: 'mint', hex: '#90BC9A' },
      { name: 'powder', hex: '#9AABCB' }
    ],
    tags: ['botanical', 'abstract', 'gradient', 'calm', 'christmas'],
    suits: ['Bedroom', 'Living room', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-spiral/front.webp', w: 1330, h: 1600, alt: 'Lilac Spiral: a trail of mint, lilac and powder-blue leaf strokes curling into a spiral over an aqua-to-lilac gradient' },
      room:  { src: '/images/art/lilac-spiral/room.webp',  w: 1600, h: 1200, alt: 'Lilac Spiral standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'sunrise-sprigs',
    title: 'Sunrise Sprigs',
    year: 2026,
    added: '2026-11-19',
    price: 3599,
    concept: 'A sky that fades from tangerine through lemon into blue, crossed by blocks of sky and terracotta. Three long sprigs of pressed leaves, two powder blue and one butter yellow, cut across it, with a small knotted sun in the corner.',
    holds: 'The first light of a holiday morning, before anyone else is awake.',
    size: { w: 23, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'warm',
    style: 'swirls',
    palette: [
      { name: 'tangerine', hex: '#DE6446' },
      { name: 'lemon', hex: '#D3BD6C' },
      { name: 'sky', hex: '#619EC7' },
      { name: 'terracotta', hex: '#D98970' }
    ],
    tags: ['botanical', 'abstract', 'gradient', 'joyful'],
    suits: ['Living room', 'Dining', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/sunrise-sprigs/front.webp', w: 1222, h: 1600, alt: 'Sunrise Sprigs: blue and yellow sprigs of raised leaves crossing a tangerine-to-blue gradient, with a small coiled sun' },
      room:  { src: '/images/art/sunrise-sprigs/room.webp',  w: 1600, h: 1200, alt: 'Sunrise Sprigs standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  // ── The Clay Room ──
  {
    slug: 'latte-brickwork',
    title: 'Latte Brickwork',
    year: 2026,
    added: '2026-10-18',
    price: 3599,
    concept: 'Thirty-nine small bricks of rough latte paste, laid in three neat columns on chalk-white canvas, each crossed by a diagonal stroke of mint. The surface of every brick is stippled, like old plaster.',
    holds: 'The patient work of building something, one small piece at a time. It holds the calm of routine and the pleasure of a wall well made.',
    size: { w: 25, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'neutral',
    style: 'checks',
    palette: [
      { name: 'chalk', hex: '#F2F0EE' },
      { name: 'latte', hex: '#D9C2B2' },
      { name: 'mint', hex: '#9FD8BE' }
    ],
    tags: ['earthy', 'neutrals', 'geometric', 'minimal', 'christmas'],
    suits: ['Living room', 'Study', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/latte-brickwork/front.webp', w: 1333, h: 1600, alt: 'Latte Brickwork: rows of rough latte-coloured texture bricks with mint diagonal strokes on white canvas' },
      room:  { src: '/images/art/latte-brickwork/room.webp',  w: 1600, h: 1200, alt: 'Latte Brickwork standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'cobalt-shore',
    title: 'Cobalt Shore',
    year: 2026,
    added: '2026-10-18',
    price: 3599,
    concept: 'A beach seen from above: a wide band of gritty sand paste meets a sea of overlapping scallops that deepen from white foam through seafoam and sky to cobalt. Each scallop is a single pressed stroke, like a wave laid flat.',
    holds: 'The line where land gives way to water. It is about edges, and how beautiful the meeting of two things can be.',
    size: { w: 30, h: 23 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'cool',
    style: 'waves',
    palette: [
      { name: 'sand', hex: '#E2C8B5' },
      { name: 'seafoam', hex: '#BBE3D9' },
      { name: 'sky', hex: '#8EC0EA' },
      { name: 'cobalt', hex: '#4C82D8' }
    ],
    tags: ['earthy', 'seascape', 'abstract'],
    suits: ['Living room', 'Bedroom', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/cobalt-shore/front.webp', w: 1600, h: 1227, alt: 'Cobalt Shore: sand-textured paste meeting overlapping scallops in white, seafoam and cobalt blue' },
      room:  { src: '/images/art/cobalt-shore/room.webp',  w: 1600, h: 1200, alt: 'Cobalt Shore standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'sage-scales',
    title: 'Sage Scales',
    year: 2026,
    added: '2026-11-19',
    price: 9999,
    concept: 'Rows of rounded scales pressed edge to edge across the whole canvas, each one a single dab of paste with a raised rim. Sage and olive at the top and bottom give way to a band of mustard, blush and teal through the middle.',
    holds: 'A field seen from far away, every patch a slightly different green.',
    size: { w: 50, h: 40 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'green',
    style: 'scales',
    palette: [
      { name: 'sage', hex: '#7F8D6E' },
      { name: 'olive', hex: '#5B6C4C' },
      { name: 'mustard', hex: '#BD8F4B' },
      { name: 'teal', hex: '#549493' }
    ],
    tags: ['abstract', 'earthy', 'pop-pastels', 'calm'],
    suits: ['Living room', 'Study', 'Dining'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/sage-scales/front.webp', w: 1600, h: 1275, alt: 'Sage Scales: rows of raised scales in sage, olive, mustard and teal covering the canvas' },
      room:  { src: '/images/art/sage-scales/room.webp',  w: 1600, h: 1200, alt: 'Sage Scales on a pale grey wall above a black sofa between a tall plant and a white dresser' }
    }
  },
  {
    slug: 'forest-glow',
    title: 'Forest Glow',
    room: 'pattern-room',   // main room, instead of the one its style would give
    year: 2026,
    added: '2026-11-26',
    price: 3599,
    concept: 'Deep moss green and earthy cocoa brown blended into a wide bowl of colour around a warm amber centre. Thin strands and ridges of paste are pulled across it in loose arcs, like branches circling a clearing.',
    holds: 'Sunlight finding its way through the trees to a quiet clearing.',
    size: { w: 30, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'green',
    style: 'swirls',
    palette: [
      { name: 'moss', hex: '#4A7E4B' },
      { name: 'amber', hex: '#AA863A' },
      { name: 'cocoa', hex: '#5F3F28' }
    ],
    tags: ['abstract', 'earthy', 'calm'],
    suits: ['Living room', 'Study', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/forest-glow/front.webp', w: 1600, h: 1328, alt: 'Forest Glow: moss green and cocoa brown paste blended around a warm amber centre, with raised strands in loose arcs' },
      room:  { src: '/images/art/forest-glow/room.webp',  w: 1600, h: 1200, alt: 'Forest Glow standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  // ── The Grove ──
  {
    slug: 'ocean-waves-no-1',
    title: 'Ocean Waves No. 1',
    year: 2026,
    added: '2026-12-01',
    price: 5599,
    concept: 'One wave curling in on itself, seen from inside the barrel. Teal ground melts into a soft peach glow at the centre, and the curl is built from knife strokes of seafoam, deep blue and white, each lifted at its tip like spray.',
    holds: 'The moment a wave folds over and the world goes quiet inside it. It is the first of a pair, made to hang beside Ocean Waves No. 2.',
    size: { w: 30, h: 40 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'cool',
    style: 'waves',
    palette: [
      { name: 'teal', hex: '#1A8C94' },
      { name: 'seafoam', hex: '#8FCBB8' },
      { name: 'peach', hex: '#D8B49A' },
      { name: 'cobalt', hex: '#1D5E86' }
    ],
    tags: ['seascape', 'calm', 'abstract'],
    suits: ['Living room', 'Bedroom', 'Study'],
    status: 'available',
    featured: true,
    pinned: 1,
    pair: 'ocean-waves-no-2',
    images: {
      front: { src: '/images/art/ocean-waves-no-1/front.webp', w: 1146, h: 1537, alt: 'Ocean Waves No. 1: a teal wave curling around a soft peach centre, with raised white and seafoam knife strokes' },
      room:  { src: '/images/art/ocean-waves-no-1/room.webp',  w: 1600, h: 1200, alt: 'Ocean Waves No. 1 and its pair, Ocean Waves No. 2, hanging side by side on a white wall above a pale grey sofa' }
    }
  },
  {
    slug: 'ocean-waves-no-2',
    title: 'Ocean Waves No. 2',
    year: 2026,
    added: '2026-12-01',
    price: 5599,
    concept: 'A shoreline seen from above: plain sand on the left, then three bands of sea washing in from the right, aqua deepening to teal. Each wave edge is a thick ridge of white paste, pulled and crackled with the knife so the foam looks like lace.',
    holds: 'The hush of water reaching the sand and drawing back again. It is the second of a pair, made to hang beside Ocean Waves No. 1.',
    size: { w: 30, h: 40 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'cool',
    style: 'waves',
    palette: [
      { name: 'sand', hex: '#B39A8A' },
      { name: 'milk', hex: '#EDE6DD' },
      { name: 'aqua', hex: '#6FC2B6' },
      { name: 'teal', hex: '#1E8A86' }
    ],
    tags: ['seascape', 'calm', 'abstract'],
    suits: ['Living room', 'Bedroom', 'Study'],
    status: 'available',
    featured: true,
    pinned: 2,
    pair: 'ocean-waves-no-1',
    images: {
      front: { src: '/images/art/ocean-waves-no-2/front.webp', w: 1193, h: 1600, alt: 'Ocean Waves No. 2: a sandy shore seen from above with three teal waves edged in thick white textured foam' },
      room:  { src: '/images/art/ocean-waves-no-2/room.webp',  w: 1600, h: 1200, alt: 'Ocean Waves No. 2 and its pair, Ocean Waves No. 1, hanging side by side on a white wall above a pale grey sofa' }
    }
  },
  {
    slug: 'sunset-ridges',
    title: 'Sunset Ridges',
    year: 2026,
    added: '2026-10-18',
    price: 3599,
    concept: 'Six rolling bands, apricot and tangerine at the top down through coral and raspberry to orchid, each combed into fine wavy ridges. The bands overlap like hills seen at sunset, every ridge holding its own line of light.',
    holds: 'Layers of hills fading into an evening sky. It is about the warmth that stays after a long, good day.',
    size: { w: 23, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'warm',
    style: 'waves',
    palette: [
      { name: 'apricot', hex: '#FD9676' },
      { name: 'tangerine', hex: '#F2994E' },
      { name: 'coral', hex: '#EE5773' },
      { name: 'orchid', hex: '#D86FA8' }
    ],
    tags: ['landscape', 'abstract', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Dining'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/sunset-ridges/front.webp', w: 1227, h: 1600, alt: 'Sunset Ridges: wavy combed bands of apricot, tangerine, coral and orchid texture paste' },
      room:  { src: '/images/art/sunset-ridges/room.webp',  w: 1600, h: 1200, alt: 'Sunset Ridges standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'peach-wave',
    title: 'Peach Wave',
    year: 2026,
    added: '2026-10-18',
    price: 1999,
    concept: 'A cornflower wave curls up out of the frame, its crest whipped into white foam with the knife, in front of a painted panel that fades from cobalt night to peach. A small raised pink sun sits just above the break.',
    holds: 'The moment just before a wave lands, full of energy and a little daring. It holds the courage to ride what comes.',
    size: { w: 20, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'cool',
    style: 'waves',
    palette: [
      { name: 'cobalt', hex: '#2F4FC8' },
      { name: 'peach', hex: '#E6A97A' },
      { name: 'cornflower', hex: '#8DB7EA' },
      { name: 'foam', hex: '#E8F4F2' }
    ],
    tags: ['seascape', 'landscape', 'joyful', 'gradient'],
    suits: ['Living room', 'Bedroom', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/peach-wave/front.webp', w: 1280, h: 1600, alt: 'Peach Wave: a sculpted cornflower-blue wave with white foam over a painted cobalt-to-peach sky and a pink sun' },
      room:  { src: '/images/art/peach-wave/room.webp',  w: 1600, h: 1200, alt: 'Peach Wave standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'twilight-fern',
    title: 'Twilight Fern',
    year: 2026,
    added: '2026-10-18',
    price: 1999,
    concept: 'One long fern frond sweeps diagonally across a painted panel that runs from indigo night through lemon to lime. Its leaflets are pressed in paste and change colour along the stem, mint to lemon to lilac at the tip.',
    holds: 'Growth that keeps reaching, even as the light changes. It is about holding on to hope through the evening.',
    size: { w: 20, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'green',
    style: 'swirls',
    palette: [
      { name: 'indigo', hex: '#332C72' },
      { name: 'lemon', hex: '#E2DC6E' },
      { name: 'lime', hex: '#A0D396' },
      { name: 'lilac', hex: '#8F86D8' }
    ],
    tags: ['botanical', 'landscape', 'calm', 'gradient'],
    suits: ['Living room', 'Bedroom', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/twilight-fern/front.webp', w: 1280, h: 1600, alt: 'Twilight Fern: a textured fern frond in mint, lemon and lilac across a painted indigo-to-lime sky' },
      room:  { src: '/images/art/twilight-fern/room.webp',  w: 1600, h: 1200, alt: 'Twilight Fern standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'cloud-rainbow',
    title: 'Cloud Rainbow',
    room: 'shore-room',   // main room, instead of the one its style would give
    year: 2026,
    added: '2026-10-18',
    price: 1999,
    concept: 'A rainbow arcs across the canvas in raised bands of bubblegum, peach, lemon, mint, cornflower and lilac, each laid as a single smooth ridge. Two sculpted pink clouds anchor its ends on a soft mint ground.',
    holds: 'The bright bit after the rain. It holds the promise that the weather always turns.',
    size: { w: 25, h: 20 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'warm',
    style: 'whimsy',
    palette: [
      { name: 'mint', hex: '#B1CBC7' },
      { name: 'bubblegum', hex: '#F2A8C4' },
      { name: 'lemon', hex: '#F0DA6E' },
      { name: 'lilac', hex: '#A383D0' }
    ],
    tags: ['celestial', 'joyful', 'landscape'],
    suits: ['Kids room', 'Bedroom', 'Living room'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/cloud-rainbow/front.webp', w: 1600, h: 1280, alt: 'Cloud Rainbow: a raised pastel rainbow ending in two sculpted pink clouds on a mint ground' },
      room:  { src: '/images/art/cloud-rainbow/room.webp',  w: 1600, h: 1200, alt: 'Cloud Rainbow standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'lavender-drift',
    title: 'Lavender Drift',
    year: 2026,
    added: '2026-10-18',
    price: 799,
    concept: 'Loose sweeps of lavender and blush paste make a soft, cloudy sky, and through it drift lemon and rose petals, each laid with one quick pass of the knife so they tilt as if caught by the wind.',
    holds: 'Letting the day float past without holding on too tightly. It is about rest, and the lightness that comes after.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'cool',
    style: 'swirls',
    palette: [
      { name: 'lavender', hex: '#C4B0DC' },
      { name: 'blush', hex: '#E6C2D8' },
      { name: 'lemon', hex: '#E8E27A' },
      { name: 'rose', hex: '#D99AB0' }
    ],
    tags: ['landscape', 'abstract', 'calm'],
    suits: ['Bedroom', 'Living room'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/lavender-drift/front.webp', w: 1600, h: 1600, alt: 'Lavender Drift: lemon and rose petal strokes drifting across a cloudy lavender and blush ground' },
      room:  { src: '/images/art/lavender-drift/room.webp',  w: 1600, h: 1200, alt: 'Lavender Drift standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'rain-garden',
    title: 'Rain Garden',
    year: 2026,
    added: '2026-10-18',
    price: 1199,
    concept: 'Strokes of cornflower and mint fall like rain from the top of a painted teal ground, and gather at the bottom into a curved bowl of white, mint and green dabs, dotted with a few blush flowers.',
    holds: 'A garden after a long, soft rain, everything green and refreshed. It holds the comfort of being renewed.',
    size: { w: 20, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'portrait',
    family: 'green',
    style: 'swirls',
    palette: [
      { name: 'cornflower', hex: '#5E8EDB' },
      { name: 'teal', hex: '#3F9E9C' },
      { name: 'mint', hex: '#9DC9C2' },
      { name: 'blush', hex: '#E9A7BE' }
    ],
    tags: ['landscape', 'botanical', 'calm'],
    suits: ['Living room', 'Bedroom', 'Entryway'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/rain-garden/front.webp', w: 1280, h: 1600, alt: 'Rain Garden: falling cornflower strokes over teal, gathering into a bowl of white and green dabs with pink flowers' },
      room:  { src: '/images/art/rain-garden/room.webp',  w: 1600, h: 1200, alt: 'Rain Garden standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'lilac-meadow',
    title: 'Lilac Meadow',
    year: 2026,
    added: '2026-10-23',
    price: 799,
    concept: 'Tall stems and grass blades painted in deep green rise from a sage band into a lilac sky. Pink flowers pressed petal by petal with the tip of the knife, and sprigs of cream dots, sit at the tops of the stems.',
    holds: 'An evening walk through long grass, slow and unhurried, with nowhere particular to be.',
    size: { w: 15, h: 15 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on canvas board',
    canvas: 'board',
    shape: 'square',
    family: 'cool',
    style: 'meadows',
    palette: [
      { name: 'lilac', hex: '#BEA0B4' },
      { name: 'sage', hex: '#9BA78F' },
      { name: 'orchid', hex: '#CDAAC2' },
      { name: 'moss', hex: '#363C22' }
    ],
    tags: ['florals', 'botanical', 'landscape', 'calm'],
    suits: ['Bedroom', 'Living room', 'Entryway'],
    status: 'available',
    hidden: true,                        // kept in the catalogue but not shown anywhere (user, 2026-12-26)
    featured: false,
    images: {
      front: { src: '/images/art/lilac-meadow/front.webp', w: 1600, h: 1600, alt: 'Lilac Meadow: pink textured flowers on tall green stems against a lilac sky and sage ground' },
      room:  { src: '/images/art/lilac-meadow/room.webp',  w: 1600, h: 1200, alt: 'Lilac Meadow standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'peach-shore',
    title: 'Peach Shore',
    year: 2026,
    added: '2026-11-01',
    price: 9999,
    concept: 'Wavy bands of peach and blue, from pale sky down to deep cobalt, each outlined in a raised line of paste. Inside the bands the paste is combed into fine upright ridges or pressed into rows of small dots with the tip of the knife.',
    holds: 'A long walk along the shore, where sand and water take turns with every wave.',
    size: { w: 40, h: 50 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'cool',
    style: 'waves',
    palette: [
      { name: 'peach', hex: '#E1C2A4' },
      { name: 'sand', hex: '#CEA885' },
      { name: 'sky', hex: '#889BB0' },
      { name: 'cobalt', hex: '#031F73' }
    ],
    tags: ['seascape', 'abstract', 'calm'],
    suits: ['Living room', 'Bedroom', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/peach-shore/front.webp', w: 1275, h: 1600, alt: 'Peach Shore: wavy bands of peach and blue paste, combed into ridges and pressed into dots, deepening to cobalt' },
      room:  { src: '/images/art/peach-shore/room.webp',  w: 1600, h: 1200, alt: 'Peach Shore on a white wall above an oak console with a potted plant' }
    }
  },
  {
    slug: 'tangerine-tide',
    title: 'Tangerine Tide',
    year: 2026,
    added: '2026-11-05',
    price: 3599,
    concept: 'Four panels of sky and sea in blue, white and a little mint, each laid down in long overlapping knife strokes like small waves. Strips of bare canvas run between them in a cross, and a raised tangerine sun sits where they meet.',
    holds: 'The moment the sun touches the water. A small, bright pause in an ordinary day.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'cool',
    style: 'waves',
    palette: [
      { name: 'canvas', hex: '#F0F1EE' },
      { name: 'sky', hex: '#97DBF8' },
      { name: 'ocean', hex: '#5FB3EC' },
      { name: 'tangerine', hex: '#FC4C1D' }
    ],
    tags: ['seascape', 'geometric', 'minimal', 'calm'],
    suits: ['Living room', 'Bedroom', 'Study'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/tangerine-tide/front.webp', w: 1415, h: 1415, alt: 'Tangerine Tide: four panels of blue and white knife-stroked paste divided by a cross of bare canvas, with a raised tangerine sun where the lines meet' },
      room:  { src: '/images/art/tangerine-tide/room.webp',  w: 1600, h: 1200, alt: 'Tangerine Tide standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'lotus-pond',
    title: 'Lotus Pond',
    year: 2026,
    added: '2026-11-19',
    price: 3599,
    concept: 'A pond of soft circular brushstrokes in pistachio, seafoam and aqua. Orange koi with flowing tails are pulled out in paste, with small white lotus flowers pressed petal by petal and a scatter of white dots for bubbles.',
    holds: 'A quiet garden pond, where nothing hurries.',
    size: { w: 30, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'green',
    style: 'waves',
    palette: [
      { name: 'pistachio', hex: '#95A990' },
      { name: 'seafoam', hex: '#8FB0A6' },
      { name: 'aqua', hex: '#7FB2C6' },
      { name: 'apricot', hex: '#DA9C71' }
    ],
    tags: ['landscape', 'calm'],
    suits: ['Living room', 'Study', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lotus-pond/front.webp', w: 1600, h: 1329, alt: 'Lotus Pond: orange koi and white lotus flowers raised in paste over swirling green and aqua water' },
      room:  { src: '/images/art/lotus-pond/room.webp',  w: 1600, h: 1200, alt: 'Lotus Pond standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'shoal-swirl',
    title: 'Shoal Swirl',
    room: 'shore-room',   // main room, instead of the one its style would give
    year: 2026,
    added: '2026-11-19',
    price: 3599,
    concept: 'A deep cobalt sea lightening to a pale glow at the centre. Around it a shoal of fish turns in a wide circle, each fish a single knife stroke of pink, peach, mint or lilac paste with a flicked tail.',
    holds: 'Moving together and still finding room to shine.',
    size: { w: 23, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'cool',
    style: 'swirls',
    palette: [
      { name: 'cobalt', hex: '#1131A2' },
      { name: 'sky', hex: '#7FB9DA' },
      { name: 'bubblegum', hex: '#CB7E9F' },
      { name: 'cream', hex: '#EEE1D6' }
    ],
    tags: ['seascape', 'abstract', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/shoal-swirl/front.webp', w: 1222, h: 1600, alt: 'Shoal Swirl: a circle of pastel fish, each a single stroke of paste, turning around a pale glow in a cobalt sea' },
      room:  { src: '/images/art/shoal-swirl/room.webp',  w: 1600, h: 1200, alt: 'Shoal Swirl standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'sunset-swell',
    title: 'Sunset Swell',
    year: 2026,
    added: '2026-11-19',
    price: 3599,
    concept: 'Thick, combed bands of paste sweep diagonally across the canvas: cobalt and sky-blue sea below, then violet, pink and tangerine, up to a butter-yellow sun with a knotted centre.',
    holds: 'The last warm minutes of a beach day, when the sea turns every colour at once.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'warm',
    style: 'waves',
    palette: [
      { name: 'cobalt', hex: '#204FC5' },
      { name: 'violet', hex: '#B267BA' },
      { name: 'tangerine', hex: '#FC744D' },
      { name: 'butter', hex: '#F7E399' }
    ],
    tags: ['seascape', 'landscape', 'joyful'],
    suits: ['Living room', 'Bedroom', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/sunset-swell/front.webp', w: 1600, h: 1600, alt: 'Sunset Swell: diagonal combed bands of cobalt, violet, pink and tangerine paste rising to a butter-yellow sun' },
      room:  { src: '/images/art/sunset-swell/room.webp',  w: 1600, h: 1200, alt: 'Sunset Swell standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'blush-over-sage',
    title: 'Where Calm Meets',   // was Blush Over Sage (renamed 2026-12-27; slug kept so old links work)
    year: 2026,
    added: '2026-12-13',
    price: 9999,
    concept: 'The canvas is split into a blush top half and a sage bottom half. On each sits a raised panel of paste in its own colour, pulled sideways with the knife into long, fine ridges like wind on water.',
    holds: 'Two quiet colours, one calm horizon to rest your eyes on.',
    size: { w: 40, h: 50 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'green',
    style: 'blocks',
    palette: [
      { name: 'blush', hex: '#D9C3B6' },
      { name: 'sage', hex: '#7E9B6E' },
      { name: 'mint', hex: '#A9C79C' }
    ],
    tags: ['landscape', 'minimal', 'abstract', 'calm'],
    suits: ['Living room', 'Bedroom', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/blush-over-sage/front.webp', w: 1246, h: 1558, alt: 'Where Calm Meets: a blush upper half and sage lower half, each with a raised rectangle of finely ridged paste in the same colour' },
      room:  { src: '/images/art/blush-over-sage/room.webp',  w: 1600, h: 1200, alt: 'Where Calm Meets on a white wall above a mustard armchair beside a brass floor lamp' }
    }
  },
  {
    slug: 'sage-steps',
    title: 'Slow Unfolding',   // was Sage Steps (renamed 2026-12-27; slug kept so old links work)
    year: 2026,
    added: '2026-12-13',
    price: 9999,
    concept: 'Seven bands of crinkled green paste on a blush ground, each wider and deeper than the one above: from a pale pistachio sliver at the top to a full leaf-green field at the bottom.',
    holds: 'Growth, one layer at a time.',
    size: { w: 40, h: 50 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'green',
    style: 'blocks',
    palette: [
      { name: 'blush', hex: '#DCC6BB' },
      { name: 'pistachio', hex: '#B9D4A3' },
      { name: 'sage', hex: '#7FA563' },
      { name: 'leaf', hex: '#5E8A45' }
    ],
    tags: ['landscape', 'minimal', 'abstract', 'calm'],
    suits: ['Living room', 'Dining', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/sage-steps/front.webp', w: 1246, h: 1558, alt: 'Slow Unfolding: seven horizontal bands of crinkled green paste on a blush canvas, growing wider and darker towards the bottom' },
      room:  { src: '/images/art/sage-steps/room.webp',  w: 1600, h: 1200, alt: 'Slow Unfolding on a white wall above a pale grey sofa' }
    }
  },
  // ── Breathing Room (launches 3 Jan 2027) ──
  {
    slug: 'soft-assembly',
    title: 'Soft Assembly',
    from: '2027-01-03T00:00:00+05:30',   // appears with the Breathing Room launch
    year: 2026,
    added: '2026-12-31',
    price: 17999,
    concept: 'Hundreds of rounded scales overlap from edge to edge, each one a single dab of paste. Cream and white at the top gather into peach, clay and mint, then settle into deep green and brown along the bottom.',
    holds: 'Many small moments, settling gently into one calm whole.',
    size: { w: 61, h: 76 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'neutral',
    style: 'scales',
    palette: [
      { name: 'cream', hex: '#F0EBEA' },
      { name: 'peach', hex: '#E2C7BA' },
      { name: 'mint', hex: '#BFD9C3' },
      { name: 'forest', hex: '#2F6B40' }
    ],
    tags: ['abstract', 'earthy', 'calm'],
    suits: ['Living room', 'Bedroom', 'Dining'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/soft-assembly/front.webp', w: 1282, h: 1600, alt: 'Soft Assembly: overlapping scales fading from cream through peach and mint to deep green and brown' },
      room:  { src: '/images/art/soft-assembly/room.webp',  w: 1600, h: 1200, alt: 'Soft Assembly on a white wall beside a mint armchair and a wooden sideboard' }
    }
  },
  {
    slug: 'morning-reach',
    title: 'Morning Reach',
    from: '2027-01-03T00:00:00+05:30',   // appears with the Breathing Room launch
    year: 2026,
    added: '2026-12-31',
    price: 7999,
    concept: 'Six white sprigs rise from the bottom edge, every leaf pressed on its own in thick white paste. Behind them, a sage green ground is brushed in long, soft curves of light and shade.',
    holds: 'The first stretch of the day, towards the light.',
    size: { w: 46, h: 36 },
    depth: '',
    medium: 'White texture paste over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'green',
    style: 'swirls',
    palette: [
      { name: 'white', hex: '#F1F2F2' },
      { name: 'sage', hex: '#8AA078' },
      { name: 'moss', hex: '#658052' }
    ],
    tags: ['botanical', 'calm'],
    suits: ['Living room', 'Bedroom', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/morning-reach/front.webp', w: 1600, h: 1250, alt: 'Morning Reach: six raised white leaf sprigs growing up over a brushed sage green ground' },
      room:  { src: '/images/art/morning-reach/room.webp',  w: 1600, h: 1200, alt: 'Morning Reach on a white wall above a pale grey sofa' }
    }
  },
  {
    slug: 'gentle-return',
    title: 'Gentle Return',
    from: '2027-01-03T00:00:00+05:30',   // appears with the Breathing Room launch
    year: 2026,
    added: '2026-12-31',
    price: 7999,
    concept: 'Six white sprigs lean and curve up from the bottom edge, every leaf pressed on its own in thick white paste. The ground is a plain, warm beige that leaves the shadows of the leaves to do the talking.',
    holds: 'Coming back to yourself, softly.',
    size: { w: 46, h: 36 },
    depth: '',
    medium: 'White texture paste over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'neutral',
    style: 'swirls',
    palette: [
      { name: 'white', hex: '#F2EEED' },
      { name: 'beige', hex: '#D3C6C2' },
      { name: 'shell', hex: '#E9DCD6' }
    ],
    tags: ['botanical', 'neutrals', 'calm'],
    suits: ['Bedroom', 'Living room', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/gentle-return/front.webp', w: 1600, h: 1250, alt: 'Gentle Return: six raised white leaf sprigs curving up over a plain warm beige ground' },
      room:  { src: '/images/art/gentle-return/room.webp',  w: 1600, h: 1200, alt: 'Gentle Return on a white wall above a mint armchair' }
    }
  },
  {
    slug: 'quiet-dawn',
    title: 'Quiet Dawn',
    from: '2027-01-03T00:00:00+05:30',   // appears with the Breathing Room launch
    year: 2026,
    added: '2026-12-31',
    price: 3999,
    concept: 'Nine rows of rounded scales, each one a single dab of paste with a raised rim. They start almost white at the top and warm, row by row, through blush to clay.',
    holds: 'The slow warmth before the day begins.',
    size: { w: 25, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'warm',
    style: 'scales',
    palette: [
      { name: 'cream', hex: '#EBE2DF' },
      { name: 'blush', hex: '#EACFBF' },
      { name: 'clay', hex: '#C59B84' },
      { name: 'umber', hex: '#A37D6A' }
    ],
    tags: ['abstract', 'earthy', 'calm'],
    suits: ['Bedroom', 'Study', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/quiet-dawn/front.webp', w: 1332, h: 1600, alt: 'Quiet Dawn: nine rows of raised scales deepening from cream at the top to clay at the bottom' },
      room:  { src: '/images/art/quiet-dawn/room.webp',  w: 1600, h: 1200, alt: 'Quiet Dawn on a white wall above an oak console with a potted plant' }
    }
  },
  {
    slug: 'quiet-dusk',
    title: 'Quiet Dusk',
    from: '2027-01-03T00:00:00+05:30',   // appears with the Breathing Room launch
    year: 2026,
    added: '2026-12-31',
    price: 3999,
    concept: 'Nine rows of rounded scales, each one a single dab of paste with a raised rim. They start almost white at the top and deepen, row by row, through mint to sage.',
    holds: 'The hush when the light goes and the garden stays.',
    size: { w: 25, h: 30 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on stretched canvas',
    canvas: 'stretched',
    shape: 'portrait',
    family: 'green',
    style: 'scales',
    palette: [
      { name: 'white', hex: '#E3EBEB' },
      { name: 'mint', hex: '#C0D6C2' },
      { name: 'sage', hex: '#9EBC9E' }
    ],
    tags: ['abstract', 'calm'],
    suits: ['Bedroom', 'Study', 'Entryway'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/quiet-dusk/front.webp', w: 1331, h: 1600, alt: 'Quiet Dusk: nine rows of raised scales deepening from white at the top to sage green at the bottom' },
      room:  { src: '/images/art/quiet-dusk/room.webp',  w: 1600, h: 1200, alt: 'Quiet Dusk on a white wall above a pale grey sofa' }
    }
  },
  // ── The Christmas Room (texture magnets) ──
  {
    slug: 'winter-berries',
    title: 'Winter Berries',
    year: 2026,
    added: '2026-11-25',
    price: 299,
    concept: 'A cream magnet combed into fine ridges, scattered with tiny sprigs: pistachio leaves pressed in single dabs and clusters of raised cherry-red berries.',
    holds: 'A little sprig of the season for the fridge door.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'neutral',
    style: 'christmas',
    palette: [
      { name: 'cream', hex: '#D7D5C6' },
      { name: 'pistachio', hex: '#97B173' },
      { name: 'cherry', hex: '#B85A56' }
    ],
    tags: ['christmas', 'botanical', 'joyful'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/winter-berries/front.webp', w: 1600, h: 1600, alt: 'Winter Berries: a round cream magnet with combed ridges and raised sprigs of green leaves and red berries' },
      room:  { src: '/images/art/winter-berries/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Winter Berries magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'snow-swirl',
    title: 'Snow Swirl',
    year: 2026,
    added: '2026-11-25',
    price: 299,
    concept: 'Sky blue and cream swirled together in loose circles, with raised white snowflakes piped over the top and tiny dots of falling snow.',
    holds: 'A snowy sky in the palm of your hand.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'cool',
    style: 'christmas',
    palette: [
      { name: 'sky', hex: '#88AACC' },
      { name: 'powder', hex: '#A3BAC9' },
      { name: 'cream', hex: '#CFCDC2' }
    ],
    tags: ['christmas', 'abstract', 'calm'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/snow-swirl/front.webp', w: 1600, h: 1600, alt: 'Snow Swirl: a round magnet of swirled blue and cream with raised white snowflakes and dots' },
      room:  { src: '/images/art/snow-swirl/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Snow Swirl magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'lilac-snowfall',
    title: 'Lilac Snowfall',
    year: 2026,
    added: '2026-11-25',
    price: 299,
    concept: 'A soft lilac ground brushed smooth, with raised white snowflakes of every size and small dots of snow drifting between them.',
    holds: 'A quiet winter evening, wrapped in lilac.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'cool',
    style: 'christmas',
    palette: [
      { name: 'lilac', hex: '#CCBED4' },
      { name: 'lavender', hex: '#8F7A8A' },
      { name: 'cream', hex: '#CECABF' }
    ],
    tags: ['christmas', 'calm'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-snowfall/front.webp', w: 1600, h: 1600, alt: 'Lilac Snowfall: a round lilac magnet with raised white snowflakes and dots' },
      room:  { src: '/images/art/lilac-snowfall/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Lilac Snowfall magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'blush-wreath',
    title: 'Blush Wreath',
    year: 2026,
    added: '2026-11-25',
    price: 299,
    concept: 'A blush-pink ground holding a ring of pressed pistachio leaves over darker painted pine, with tiny clusters of raised red berries around the wreath.',
    holds: 'A wreath for the smallest door in the house.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'warm',
    style: 'christmas',
    palette: [
      { name: 'blush', hex: '#E3CBC5' },
      { name: 'pistachio', hex: '#91A86C' },
      { name: 'pine', hex: '#6D864C' },
      { name: 'cherry', hex: '#B25857' }
    ],
    tags: ['christmas', 'botanical', 'joyful'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/blush-wreath/front.webp', w: 1600, h: 1600, alt: 'Blush Wreath: a round blush-pink magnet with a raised wreath of green leaves and red berries' },
      room:  { src: '/images/art/blush-wreath/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Blush Wreath magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'snowfield-tree',
    title: 'Snowfield Tree',
    year: 2026,
    added: '2026-11-25',
    price: 299,
    concept: 'A bright sky-blue magnet with a pressed-leaf Christmas tree, red and silver baubles, a star on top, a cinnamon trunk and a drift of white snow along the bottom.',
    holds: 'The tree you drew as a child, finally in 3D.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'cool',
    style: 'christmas',
    palette: [
      { name: 'sky', hex: '#769AC4' },
      { name: 'pistachio', hex: '#95A475' },
      { name: 'cinnamon', hex: '#845B3D' },
      { name: 'cream', hex: '#E2DDD0' }
    ],
    tags: ['christmas', 'joyful'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/snowfield-tree/front.webp', w: 1600, h: 1600, alt: 'Snowfield Tree: a round blue magnet with a raised green Christmas tree, baubles, star and snowy ground' },
      room:  { src: '/images/art/snowfield-tree/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Snowfield Tree magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'little-fir',
    title: 'Little Fir',
    year: 2026,
    added: '2026-11-25',
    price: 299,
    concept: 'A pale sky-blue magnet with a soft green fir made of pressed strokes, dotted with red and silver baubles, under a cream star and gentle falling snow.',
    holds: 'A small tree for a cosy kitchen.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'cool',
    style: 'christmas',
    palette: [
      { name: 'sky', hex: '#99B5CD' },
      { name: 'pistachio', hex: '#9EB37A' },
      { name: 'cinnamon', hex: '#976943' },
      { name: 'cherry', hex: '#B75A51' }
    ],
    tags: ['christmas', 'joyful'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/little-fir/front.webp', w: 1600, h: 1600, alt: 'Little Fir: a round pale-blue magnet with a raised green fir tree, baubles and a cream star' },
      room:  { src: '/images/art/little-fir/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Little Fir magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'blush-pine',
    title: 'Blush Pine',
    year: 2026,
    added: '2026-11-25',
    price: 299,
    concept: 'A shimmering blush ground with a tall pine of layered leaf strokes, feathered with darker green, dotted with red and white baubles and a silver star.',
    holds: 'Christmas in your favourite shade of pink.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'warm',
    style: 'christmas',
    palette: [
      { name: 'blush', hex: '#E9D3D0' },
      { name: 'pistachio', hex: '#87A86D' },
      { name: 'pine', hex: '#6C7E49' },
      { name: 'cherry', hex: '#C25A58' }
    ],
    tags: ['christmas', 'joyful'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/blush-pine/front.webp', w: 1600, h: 1600, alt: 'Blush Pine: a round pink magnet with a raised layered green pine tree, baubles and a silver star' },
      room:  { src: '/images/art/blush-pine/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Blush Pine magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'frost-tree',
    title: 'Frost Tree',
    year: 2026,
    added: '2026-11-25',
    price: 299,
    concept: 'A sky-blue magnet spread in rough, crackled paste, with a white tree built from thick pressed strokes and dotted with raised red baubles.',
    holds: 'The first frost of December, caught in paste.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'cool',
    style: 'christmas',
    palette: [
      { name: 'sky', hex: '#7E9FBE' },
      { name: 'cream', hex: '#CBC7B9' },
      { name: 'cherry', hex: '#AC514B' }
    ],
    tags: ['christmas', 'minimal'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/frost-tree/front.webp', w: 1600, h: 1600, alt: 'Frost Tree: a round textured blue magnet with a raised white tree and red baubles' },
      room:  { src: '/images/art/frost-tree/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Frost Tree magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'lilac-wreath',
    title: 'Lilac Wreath',
    year: 2026,
    added: '2026-11-26',
    price: 3599,
    concept: 'Wide stripes of lilac and cream hold a round wreath of pressed pistachio leaves on a fine painted stem, with darker painted pine and small clusters of raised cherry-red berries.',
    holds: 'A Christmas wreath in her softest colours, for a door that stays up all year.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'cool',
    style: 'festive',
    palette: [
      { name: 'lilac', hex: '#C4AAD2' },
      { name: 'cream', hex: '#E3DBD5' },
      { name: 'pistachio', hex: '#97A86C' },
      { name: 'cherry', hex: '#BF5358' }
    ],
    tags: ['christmas', 'botanical', 'joyful'],
    suits: ['Living room', 'Entryway', 'Dining'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-wreath/front.webp', w: 1600, h: 1600, alt: 'Lilac Wreath: a round wreath of raised green leaves and red berries over lilac and cream stripes' },
      room:  { src: '/images/art/lilac-wreath/room.webp',  w: 1600, h: 1200, alt: 'Lilac Wreath standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'butter-fir',
    title: 'Butter Fir',
    year: 2026,
    added: '2026-11-26',
    price: 3599,
    concept: 'A butter-yellow panel framed by a piped border of deep pine green with lemon bows at the corners. Inside, a tall fir of layered sage leaf strokes, dotted with tiny baubles under a yellow star.',
    holds: 'A framed little Christmas card, made to stay on the wall.',
    size: { w: 25, h: 25 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'square',
    family: 'warm',
    style: 'festive',
    palette: [
      { name: 'butter', hex: '#DED4A2' },
      { name: 'sage', hex: '#869C79' },
      { name: 'pine', hex: '#243A1C' },
      { name: 'lemon', hex: '#ECC14A' }
    ],
    tags: ['christmas', 'joyful'],
    suits: ['Living room', 'Kids room', 'Dining'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/butter-fir/front.webp', w: 1600, h: 1600, alt: 'Butter Fir: a raised sage-green fir tree on butter yellow inside a piped dark-green border with yellow corner bows' },
      room:  { src: '/images/art/butter-fir/room.webp',  w: 1600, h: 1200, alt: 'Butter Fir standing on a light oak console table beside a fern and a stack of books' }
    }
  },
  {
    slug: 'frost-blossoms',
    title: 'Frost Blossoms',
    year: 2026,
    added: '2026-11-26',
    price: 3599,
    concept: 'A pale blue-grey ground scattered with cream blossoms and falling petals, each petal a single thick stroke of paste pulled with the knife, like flakes of snow mid-fall.',
    holds: 'A quiet winter morning, soft and bright.',
    size: { w: 30, h: 23 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on stretched canvas',
    canvas: 'stretched',
    shape: 'landscape',
    family: 'cool',
    style: 'festive',
    palette: [
      { name: 'mist', hex: '#A9B0BD' },
      { name: 'slate', hex: '#8C929E' },
      { name: 'cream', hex: '#E1D0B9' }
    ],
    tags: ['christmas', 'florals', 'minimal', 'calm'],
    suits: ['Bedroom', 'Living room', 'Study'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/frost-blossoms/front.webp', w: 1600, h: 1219, alt: 'Frost Blossoms: raised cream blossoms and scattered petals on a pale blue-grey ground' },
      room:  { src: '/images/art/frost-blossoms/room.webp',  w: 1600, h: 1200, alt: 'Frost Blossoms standing on a dark wooden dresser between a speaker and potted plants' }
    }
  },
  {
    slug: 'cream-wreath',
    title: 'Cream Wreath',
    year: 2026,
    added: '2026-11-26',
    price: 299,
    concept: 'A cream magnet pressed into rows of soft scallops, ringed by a wreath of pistachio leaves, dark pine sprigs and tiny raised berries in cherry red and cream.',
    holds: 'A wreath for the fridge door, ready for the holidays.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'neutral',
    style: 'christmas',
    palette: [
      { name: 'cream', hex: '#CDC9BD' },
      { name: 'pistachio', hex: '#94AC81' },
      { name: 'pine', hex: '#405E2B' },
      { name: 'cherry', hex: '#B8585A' }
    ],
    tags: ['christmas', 'botanical', 'joyful'],
    suits: ['Kitchen', 'Kids room'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/cream-wreath/front.webp', w: 1600, h: 1600, alt: 'Cream Wreath: a round cream magnet with pressed scallops and a raised wreath of green leaves and red berries' },
      room:  { src: '/images/art/cream-wreath/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Cream Wreath magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  {
    slug: 'frosted-wreath',
    title: 'Frosted Wreath',
    year: 2026,
    added: '2026-11-26',
    price: 299,
    concept: 'A sky-blue and white magnet spread in crackled paste, ringed by a wreath of pressed pistachio leaves, dark pine sprigs and raised cherry-red berries.',
    holds: 'A frosty little wreath to hold up a Christmas list.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a round fridge magnet',
    canvas: 'magnet',
    shape: 'round',
    family: 'cool',
    style: 'christmas',
    palette: [
      { name: 'sky', hex: '#9FBAD3' },
      { name: 'pistachio', hex: '#A7BE85' },
      { name: 'pine', hex: '#385229' },
      { name: 'cherry', hex: '#C25B5A' }
    ],
    tags: ['christmas', 'botanical', 'joyful'],
    suits: ['Kitchen', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/frosted-wreath/front.webp', w: 1600, h: 1600, alt: 'Frosted Wreath: a round frosty-blue magnet with a raised wreath of green leaves and red berries' },
      room:  { src: '/images/art/frosted-wreath/room.webp',  w: 1600, h: 1200, label: 'In hand', alt: 'Frosted Wreath magnet held in a hand, with small festive trees and baubles behind' }
    }
  },
  // ── The Christmas Room (ornaments, 2 of each) ──
  {
    slug: 'lemon-hibiscus-bauble',
    title: 'Lemon Hibiscus Bauble',
    year: 2026,
    added: '2026-12-13',
    price: 299,
    stock: 2,
    concept: 'A lemon-yellow bauble with two big pink hibiscus blooms, each petal knifed flat with piped white stamens, between little sage clovers and white blossoms.',
    holds: 'A slice of summer to hang among the pine.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'lemon', hex: '#F3E27A' },
      { name: 'bubblegum', hex: '#F2A9C8' },
      { name: 'sage', hex: '#AFC59B' },
      { name: 'cream', hex: '#F6F1E6' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lemon-hibiscus-bauble/front.webp', w: 1300, h: 1300, tight: false, alt: 'Lemon Hibiscus Bauble: a yellow bauble ornament with raised pink hibiscus flowers, sage clovers and white blossoms' },
      room:  { src: '/images/art/lemon-hibiscus-bauble/room.webp',  w: 1200, h: 1600, label: 'On the tree', alt: 'Lemon Hibiscus Bauble hanging on a Christmas tree on a yellow ribbon' }
    }
  },
  {
    slug: 'tulip-row-bauble',
    title: 'Tulip Row Bauble',
    year: 2026,
    added: '2026-12-13',
    price: 299,
    stock: 2,
    concept: 'Four tulips in butter and peach paste stand in a row across a bright lime bauble, each cup pressed from two strokes, on fine stems with soft green leaves.',
    holds: 'A little spring garden, blooming in December.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'lime', hex: '#D9E35A' },
      { name: 'butter', hex: '#F6E3A0' },
      { name: 'peach', hex: '#F6B597' },
      { name: 'sage', hex: '#93BE7C' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/tulip-row-bauble/front.webp', w: 1260, h: 1260, tight: false, alt: 'Tulip Row Bauble: a lime bauble ornament with four raised butter and peach tulips on green stems' },
      room:  { src: '/images/art/tulip-row-bauble/room.webp',  w: 1200, h: 1600, label: 'On the tree', alt: 'Tulip Row Bauble hanging on a Christmas tree on a twine loop' }
    }
  },
  {
    slug: 'lilac-blossom-bauble',
    title: 'Lilac Blossom Bauble',
    year: 2026,
    added: '2026-12-13',
    price: 299,
    stock: 2,
    concept: 'Two pink blossoms on a lilac bauble, each built in two layers of petals, a pale outer ring and a deeper pink inner one, with dotted cream centres and pressed green leaves.',
    holds: 'Soft colour for a tree that likes pastels.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'lilac', hex: '#B9A8D6' },
      { name: 'blush', hex: '#F6B3B5' },
      { name: 'rose', hex: '#F18FA6' },
      { name: 'pistachio', hex: '#A9CB6E' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-blossom-bauble/front.webp', w: 1340, h: 1340, tight: false, alt: 'Lilac Blossom Bauble: a lilac bauble ornament with two layered pink blossoms and green leaves' },
      room:  { src: '/images/art/lilac-blossom-bauble/room.webp',  w: 1200, h: 1600, label: 'On the tree', alt: 'Lilac Blossom Bauble hanging on a Christmas tree on a yellow ribbon' }
    }
  },
  {
    slug: 'mint-star-bauble',
    title: 'Mint Star Bauble',
    year: 2026,
    added: '2026-12-13',
    price: 299,
    stock: 2,
    concept: 'A six-petal mint flower opens like a star across a white bauble, ringed by aqua leaves in two shades and small pressed rings of grey paste.',
    holds: 'A snowy, starry bloom for a winter tree.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'cream', hex: '#F3EEE8' },
      { name: 'mint', hex: '#CBE9DE' },
      { name: 'aqua', hex: '#7FD8C6' },
      { name: 'mist', hex: '#CFCCCC' }
    ],
    tags: ['christmas', 'florals', 'calm'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/mint-star-bauble/front.webp', w: 1340, h: 1340, tight: false, alt: 'Mint Star Bauble: a white bauble ornament with a raised mint star-shaped flower and aqua leaves' },
      room:  { src: '/images/art/mint-star-bauble/room.webp',  w: 1200, h: 1600, label: 'On the tree', alt: 'Mint Star Bauble hanging on a Christmas tree on a yellow ribbon' }
    }
  },
  {
    slug: 'aqua-bloom-bauble',
    title: 'Aqua Bloom Bauble',
    year: 2026,
    added: '2026-12-13',
    price: 299,
    stock: 2,
    concept: 'Two pink five-petal flowers with lemon centres on an aqua bauble, the petals knifed into soft hollows, between pairs of lime-green leaves.',
    holds: 'Sea-glass colours with a pop of pink.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'green',
    style: 'ornaments',
    palette: [
      { name: 'aqua', hex: '#9FD6C4' },
      { name: 'bubblegum', hex: '#F5A3BC' },
      { name: 'lime', hex: '#C9DE8E' },
      { name: 'lemon', hex: '#F1E07F' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/aqua-bloom-bauble/front.webp', w: 1240, h: 1240, tight: false, alt: 'Aqua Bloom Bauble: an aqua bauble ornament with two raised pink flowers with yellow centres and lime leaves' },
      room:  { src: '/images/art/aqua-bloom-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Aqua Bloom Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'peach-dahlia-bauble',
    title: 'Peach Dahlia Bauble',
    year: 2026,
    added: '2026-12-13',
    price: 299,
    stock: 2,
    concept: 'Two layered aqua dahlias, each petal pressed with the knife tip, bloom on a peach bauble, with two small white daisies between them.',
    holds: 'Warm and cool together, like a festive sunset.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'peach', hex: '#F2A08E' },
      { name: 'aqua', hex: '#8BDCCB' },
      { name: 'turquoise', hex: '#5FCDB9' },
      { name: 'cream', hex: '#F7F1EA' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/peach-dahlia-bauble/front.webp', w: 1300, h: 1300, tight: false, alt: 'Peach Dahlia Bauble: a peach bauble ornament with two raised aqua dahlias and small white daisies' },
      room:  { src: '/images/art/peach-dahlia-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Peach Dahlia Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'coral-poinsettia-bauble',
    title: 'Coral Poinsettia Bauble',
    year: 2026,
    added: '2026-12-13',
    price: 299,
    stock: 2,
    concept: 'Coral poinsettia petals in long, single knife strokes on a white bauble, with a scatter of lime and pistachio leaves.',
    holds: 'The classic Christmas flower, in a softer coral.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'cream', hex: '#F1EEE7' },
      { name: 'coral', hex: '#EE6B74' },
      { name: 'pistachio', hex: '#B6D27F' },
      { name: 'lime', hex: '#94C46A' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/coral-poinsettia-bauble/front.webp', w: 1140, h: 1140, tight: false, alt: 'Coral Poinsettia Bauble: a white bauble ornament with raised coral poinsettia petals and green leaves' },
      room:  { src: '/images/art/coral-poinsettia-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Coral Poinsettia Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'butter-knit-bauble',
    title: 'Butter Knit Bauble',
    year: 2026,
    added: '2026-12-13',
    price: 299,
    stock: 2,
    concept: 'Rows of small curved strokes, pressed one after another like knitted stitches, in bands of white and butter-yellow across the whole bauble.',
    holds: 'A cosy jumper for your tree.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'cream', hex: '#EDEBE6' },
      { name: 'butter', hex: '#EFC46F' },
      { name: 'mist', hex: '#D6D6D4' }
    ],
    tags: ['christmas', 'geometric', 'calm'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/butter-knit-bauble/front.webp', w: 1200, h: 1200, tight: false, alt: 'Butter Knit Bauble: a bauble ornament covered in knit-like rows of raised strokes in white and butter-yellow bands' },
      room:  { src: '/images/art/butter-knit-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Butter Knit Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'shoreline-bauble',
    title: 'Shoreline Bauble',
    year: 2026,
    added: '2026-12-14',
    price: 299,
    stock: 2,
    concept: 'A sandy beach seen from above on a bauble ornament: crinkled peach paste for the sand, and three cornflower-blue waves edged in thick, knife-swept cream foam rolling in from the lower edge.',
    holds: 'A little piece of the beach to hang on the tree.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'sand', hex: '#EBC9AE' },
      { name: 'cornflower', hex: '#9CB8EC' },
      { name: 'cream', hex: '#F4EEDB' },
      { name: 'powder', hex: '#C6D8E8' }
    ],
    tags: ['christmas', 'seascape', 'calm'],
    suits: ['Living room', 'Kids room'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/shoreline-bauble/front.webp', w: 1130, h: 1130, tight: false, alt: 'Shoreline Bauble: a bauble ornament with textured peach sand and blue waves edged in raised cream foam' },
      room:  { src: '/images/art/shoreline-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Shoreline Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'peach-petal-bauble',
    title: 'Peach Petal Bauble',
    year: 2026,
    added: '2026-12-14',
    price: 299,
    stock: 2,
    concept: 'Three soft peach flowers on a cream bauble ornament, each petal laid down with the flat of the knife so they overlap in smooth layers, finished with clusters of raised white dots at the centres.',
    holds: 'Quiet, creamy blooms for a gentle, calm tree.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'cream', hex: '#F3EEE3' },
      { name: 'peach', hex: '#F2C3A6' },
      { name: 'apricot', hex: '#EDB592' },
      { name: 'oat', hex: '#EDE3D2' }
    ],
    tags: ['christmas', 'florals', 'calm'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/peach-petal-bauble/front.webp', w: 1180, h: 1180, tight: false, alt: 'Peach Petal Bauble: a cream bauble ornament with three raised peach flowers and white dotted centres' },
      room:  { src: '/images/art/peach-petal-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Peach Petal Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'holly-sprig-bauble',
    title: 'Holly Sprig Bauble',
    year: 2026,
    added: '2026-12-15',
    price: 299,
    stock: 2,
    concept: 'Little sprigs scattered over a white bauble ornament: each leaf pressed in green with the tip of the knife so it holds a raised rim, with tiny coral berries dotted on by hand.',
    holds: 'A sprinkle of holly and berries, the most Christmassy of the lot.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'cream', hex: '#F3EEE6' },
      { name: 'pistachio', hex: '#B9DA8E' },
      { name: 'coral', hex: '#F28473' },
      { name: 'sage', hex: '#C9D8C1' }
    ],
    tags: ['christmas', 'florals', 'calm'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/holly-sprig-bauble/front.webp', w: 1180, h: 1180, tight: false, alt: 'Holly Sprig Bauble: a white bauble ornament scattered with raised green leaf sprigs and coral berries' },
      room:  { src: '/images/art/holly-sprig-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Holly Sprig Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'rose-blossom-bauble',
    title: 'Rose Blossom Bauble',
    year: 2026,
    added: '2026-12-15',
    price: 299,
    stock: 2,
    concept: 'One big five-petal flower on a pink bauble ornament: thick white petals pulled in with the knife so each keeps its ridges, a raised butter-yellow centre and pistachio leaves around the top.',
    holds: 'A single bold bloom, bright and happy.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'bubblegum', hex: '#F4A7BC' },
      { name: 'cream', hex: '#F6EFE3' },
      { name: 'pistachio', hex: '#C3DE97' },
      { name: 'lemon', hex: '#F5E69B' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/rose-blossom-bauble/front.webp', w: 1460, h: 1460, tight: false, alt: 'Rose Blossom Bauble: a pink bauble ornament with one raised white five-petal flower and green leaves' },
      room:  { src: '/images/art/rose-blossom-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Rose Blossom Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'holly-scales-bauble',
    title: 'Holly Scales Bauble',
    year: 2026,
    added: '2026-12-15',
    price: 299,
    stock: 2,
    concept: 'Rows of rounded scales pressed in with the knife, in three soft greens, with a few coral scales tucked in between so they read like berries on a tree.',
    holds: 'Fresh greens with a flush of coral, for a cheerful tree.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'pistachio', hex: '#D2E5A6' },
      { name: 'mint', hex: '#BFE3B0' },
      { name: 'coral', hex: '#F28779' },
      { name: 'sage', hex: '#C9D8C1' }
    ],
    tags: ['christmas', 'geometric', 'joyful'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/holly-scales-bauble/front.webp', w: 1260, h: 1260, tight: false, alt: 'Holly Scales Bauble: a bauble ornament covered in raised green and coral scales' },
      room:  { src: '/images/art/holly-scales-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Holly Scales Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'pearl-ridge-bauble',
    title: 'Pearl Ridge Bauble',
    year: 2026,
    added: '2026-12-15',
    price: 299,
    stock: 2,
    concept: 'White texture paste with a soft pearl sheen: the top left loose and knife-marked, the bottom combed into even raised ridges that catch the light.',
    holds: 'Quiet and shimmery, for a white and silver tree.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'neutral',
    style: 'ornaments',
    palette: [
      { name: 'pearl', hex: '#ECE8E1' },
      { name: 'oat', hex: '#EDE3D2' },
      { name: 'mist', hex: '#DDE7EC' },
      { name: 'taupe', hex: '#D7CBBB' }
    ],
    tags: ['christmas', 'calm'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/pearl-ridge-bauble/front.webp', w: 1180, h: 1180, tight: false, alt: 'Pearl Ridge Bauble: a pearly white bauble ornament with combed raised ridges across the bottom' },
      room:  { src: '/images/art/pearl-ridge-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Pearl Ridge Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'lemon-lagoon-bauble',
    title: 'Lemon Lagoon Bauble',
    year: 2026,
    added: '2026-12-15',
    price: 299,
    stock: 2,
    concept: 'Rows of rounded scales pressed in with the knife, alternating lemon yellow with three shades of aqua, so the bauble looks like sunlight on water.',
    holds: 'Sunny and bright, a little holiday by the sea.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'lemon', hex: '#F7DA4C' },
      { name: 'aqua', hex: '#AFE1DB' },
      { name: 'seafoam', hex: '#7FD3C6' },
      { name: 'cream', hex: '#F6EFE3' }
    ],
    tags: ['christmas', 'seascape', 'joyful'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/lemon-lagoon-bauble/front.webp', w: 1300, h: 1300, tight: false, alt: 'Lemon Lagoon Bauble: a bauble ornament covered in raised lemon yellow and aqua scales' },
      room:  { src: '/images/art/lemon-lagoon-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Lemon Lagoon Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'rosy-meadow-bauble',
    title: 'Rosy Meadow Bauble',
    year: 2026,
    added: '2026-12-15',
    price: 299,
    stock: 2,
    concept: 'Tall meadow stems on a pink bauble ornament: fine green stalks with knife-pressed blush petals and spires of tiny raised white dots.',
    holds: 'A soft little meadow, sweet on any tree.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'bubblegum', hex: '#F4A9BE' },
      { name: 'blush', hex: '#EFC6C6' },
      { name: 'cream', hex: '#F6EFE3' },
      { name: 'pistachio', hex: '#C9E3A3' }
    ],
    tags: ['christmas', 'florals', 'calm'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/rosy-meadow-bauble/front.webp', w: 1230, h: 1230, tight: false, alt: 'Rosy Meadow Bauble: a pink bauble ornament with raised blush and white meadow flowers on green stems' },
      room:  { src: '/images/art/rosy-meadow-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Rosy Meadow Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'rose-garden-bauble',
    title: 'Rose Garden Bauble',
    year: 2026,
    added: '2026-12-16',
    price: 299,
    concept: 'A whole garden on one aqua bauble ornament: little swirled roses in pink, butter yellow and lilac, packed close together, with ribbed green leaves around the edge.',
    holds: 'A handful of roses that never need water.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'aqua', hex: '#9FDDD6' },
      { name: 'bubblegum', hex: '#F58CA6' },
      { name: 'butter', hex: '#F9C835' },
      { name: 'lilac', hex: '#A77BD0' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Bedroom'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/rose-garden-bauble/front.webp', w: 1240, h: 1240, tight: false, alt: 'Rose Garden Bauble: an aqua bauble ornament covered in raised pink, yellow and lilac roses with green leaves' },
      room:  { src: '/images/art/rose-garden-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Rose Garden Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'lilac-dahlia-bauble',
    title: 'Lilac Dahlia Bauble',
    year: 2026,
    added: '2026-12-16',
    price: 299,
    concept: 'One full coral-pink dahlia on a lilac bauble ornament: rows of cupped petals built up from the outside in, a raised yellow centre and five green leaves around it.',
    holds: 'One big bloom, soft lilac behind it.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'lilac', hex: '#CFC4EC' },
      { name: 'coral', hex: '#F98A92' },
      { name: 'butter', hex: '#F9C22B' },
      { name: 'leaf', hex: '#7CCB45' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Bedroom'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/lilac-dahlia-bauble/front.webp', w: 1240, h: 1240, tight: false, alt: 'Lilac Dahlia Bauble: a lilac bauble ornament with a raised coral-pink dahlia, yellow centre and green leaves' },
      room:  { src: '/images/art/lilac-dahlia-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Lilac Dahlia Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'violet-rose-bauble',
    title: 'Violet Rose Bauble',
    year: 2026,
    added: '2026-12-16',
    price: 299,
    stock: 2,
    concept: 'A large violet rose swirled in one thick ribbon on a peach bauble ornament, with small pink and yellow rosebuds and ribbed green leaves around it.',
    holds: 'A violet rose with its own little bouquet.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'peach', hex: '#F6C3A0' },
      { name: 'violet', hex: '#B583D3' },
      { name: 'bubblegum', hex: '#F88D9B' },
      { name: 'butter', hex: '#FBD91F' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/violet-rose-bauble/front.webp', w: 1240, h: 1240, tight: false, alt: 'Violet Rose Bauble: a peach bauble ornament with a large raised violet rose, pink and yellow rosebuds and green leaves' },
      room:  { src: '/images/art/violet-rose-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Violet Rose Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'pistachio-rose-bauble',
    title: 'Pistachio Rose Bauble',
    year: 2026,
    added: '2026-12-16',
    price: 299,
    stock: 2,
    concept: 'A large lilac rose swirled in thick ridges on a pistachio bauble ornament, framed by four green leaves, with pink rosebuds above and below and a yellow one on each side.',
    holds: 'Fresh pistachio and lilac, like spring on the tree.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste, over a painted acrylic ground, on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'cool',
    style: 'ornaments',
    palette: [
      { name: 'pistachio', hex: '#D3E6B8' },
      { name: 'lilac', hex: '#B88AD8' },
      { name: 'bubblegum', hex: '#F88E9C' },
      { name: 'butter', hex: '#FBDD22' }
    ],
    tags: ['christmas', 'florals', 'calm'],
    suits: ['Living room', 'Bedroom'],
    status: 'available',
    featured: false,
    images: {
      front: { src: '/images/art/pistachio-rose-bauble/front.webp', w: 1240, h: 1240, tight: false, alt: 'Pistachio Rose Bauble: a pistachio bauble ornament with a large raised lilac rose, pink and yellow rosebuds and green leaves' },
      room:  { src: '/images/art/pistachio-rose-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Pistachio Rose Bauble held in a hand in front of a Christmas tree' }
    }
  },
  {
    slug: 'pink-poinsettia-bauble',
    title: 'Pink Poinsettia Bauble',
    year: 2026,
    added: '2026-12-16',
    price: 299,
    concept: 'A pink poinsettia that fills a white bauble ornament: layer on layer of pointed, ridged petals around a swirled yellow centre, with a thick yellow rope border.',
    holds: 'The Christmas flower, in pink. There is only one.',
    size: { d: 7.5 },
    depth: '',
    medium: 'Acrylic colour mixed into texture paste on a hanging bauble ornament',
    canvas: 'ornament',
    shape: 'round',
    family: 'warm',
    style: 'ornaments',
    palette: [
      { name: 'bubblegum', hex: '#F98FA5' },
      { name: 'butter', hex: '#FBC91C' },
      { name: 'cream', hex: '#F1ECE6' }
    ],
    tags: ['christmas', 'florals', 'joyful'],
    suits: ['Living room', 'Bedroom'],
    status: 'sold',
    featured: false,
    images: {
      front: { src: '/images/art/pink-poinsettia-bauble/front.webp', w: 1290, h: 1290, tight: false, alt: 'Pink Poinsettia Bauble: a white bauble ornament with a raised pink poinsettia, yellow centre and yellow rope border' },
      room:  { src: '/images/art/pink-poinsettia-bauble/room.webp',  w: 1200, h: 1600, label: 'In hand', alt: 'Pink Poinsettia Bauble held in a hand in front of a Christmas tree' }
    }
  }
];

// End of Christmas (user, 2026-12-27): from SEASON_END.christmas (India time) every ornament, magnet and Christmas
// painting (style festive) is hidden, and the 'christmas' tag is dropped from the rest, so the Christmas Room, the
// ornaments page and the Christmas filter go with them. Rooms with `until` close and rooms with `from` open at their
// time (window.roomOn). This runs wherever the catalogue loads (site, orders, Google data, tools), so it all switches
// at once with no deploy. window.SITE_NOW (set only on localhost and previews, from ?asof=YYYY-MM-DD) tries a later date.
// Sizes in cm first, then inches for buyers abroad (user, 2026-12-27): "40 × 50 cm (16 × 20 in)", "20 cm round (8 in)".
// Inches round to the nearest whole inch (40 × 50 cm reads as the standard 16 × 20 in canvas), or to a half inch only
// when the whole number would be more than about a third of an inch off.
window.inch = function (cm) {
  var x = cm / 2.54, w = Math.round(x);
  if (Math.abs(x - w) <= 0.35) return String(w);
  var h = Math.round(x * 2) / 2; return Math.floor(h) + '½';
};
window.sizeText = function (p) {
  var z = p && p.size; if (!z) return '';
  if (z.d) return z.d + ' cm round (' + window.inch(z.d) + ' in)';
  return z.w + ' × ' + z.h + ' cm (' + window.inch(z.w) + ' × ' + window.inch(z.h) + ' in)';
};

// Moved from midnight to the afternoon of 31 Dec (user, 2026-12-31: hide Christmas with the five-room launch).
window.SEASON_END = { christmas: '2026-12-31T17:00:00+05:30' };
// Stay on after Christmas (user, 2026-12-27): Frost Blossoms (moves to Meadows) and the floral and sea baubles, which
// become "Hanging ornaments". Holly, poinsettia and knit baubles and every magnet are hidden.
window.SEASON_KEEP = ['frost-blossoms', 'mint-star-bauble', 'shoreline-bauble', 'tulip-row-bauble', 'aqua-bloom-bauble',
  'peach-petal-bauble', 'pearl-ridge-bauble', 'rosy-meadow-bauble', 'violet-rose-bauble', 'lemon-lagoon-bauble',
  'peach-dahlia-bauble', 'rose-blossom-bauble', 'lilac-blossom-bauble', 'lemon-hibiscus-bauble', 'pistachio-rose-bauble'];
window.seasonOver = function () { return (window.SITE_NOW || Date.now()) >= Date.parse(window.SEASON_END.christmas); };
window.isSeasonal = function (p) {
  return (p.canvas === 'ornament' || p.canvas === 'magnet' || ['festive', 'christmas', 'ornaments'].indexOf(p.style) >= 0)
    && (window.SEASON_KEEP || []).indexOf(p.slug) < 0;
};
window.mainRoom = function (p, now) {
  if (p.canvas === 'ornament' || p.canvas === 'magnet') return '';
  var R = window.ART_ROOMS, own = R.filter(function (r) { return r.slugs && !r.sets && r.slugs.indexOf(p.slug) >= 0 && window.roomOn(r, now); })[0];
  var by = R.filter(function (r) { return (r.styles || []).indexOf(p.style) >= 0; })[0];
  return own ? own.slug : p.room || (by ? by.slug : '');
};
window.inRoom = function (r, p, now) {
  if (r.slugs) return r.slugs.indexOf(p.slug) >= 0;
  if (r.maxPrice) return p.status !== 'sold' && p.price > 0 && p.price < r.maxPrice;
  if (r.canvas) return r.canvas.indexOf(p.canvas) >= 0 && p.status !== 'sold';
  if ((r.tags || []).length) return (p.tags || []).some(function (t) { return r.tags.indexOf(t) >= 0; });
  return window.mainRoom(p, now) === r.slug;
};
window.roomOn = function (r, now) {
  var t = now || window.SITE_NOW || Date.now();
  return !(r.from && t < Date.parse(r.from)) && !(r.until && t >= Date.parse(r.until));
};
// A piece with `from` stays hidden until that time (user, 2026-12-31, for the Breathing Room launch): `soon` tells the
// tools it is waiting, not retired.
(function (now) {
  window.ARTWORKS.forEach(function (p) { if (p.from && now < Date.parse(p.from)) { p.hidden = true; p.soon = true; } });
})(window.SITE_NOW || Date.now());
(function (now) {
  if (now < Date.parse(window.SEASON_END.christmas)) return;
  window.ARTWORKS.forEach(function (p) {
    if (window.isSeasonal(p)) { p.hidden = true; return; }
    if (p.tags) p.tags = p.tags.filter(function (t) { return t !== 'christmas'; });
    if (p.style === 'festive') p.style = 'meadows';
  });
  window.STYLES.ornaments = 'Hanging ornaments';
  window.ART_ROOMS.forEach(function (r) { if (r.afterChristmas) Object.assign(r, r.afterChristmas); });
})(window.SITE_NOW || Date.now());
