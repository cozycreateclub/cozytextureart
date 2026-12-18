# Cozy Texture Art — site + design system

Single-page portfolio for **Cozy Texture Art**, built from the "Ira Mehra Texture Studio" reference design (design system v1.0, October 2026). Follow the design system below for every change. If something isn't covered, choose the quieter option and let the artwork lead.

## Owner

- The site is for **Priyanka Meena**, a social media influencer who runs the Instagram page **@cozytextureart** (https://www.instagram.com/cozytextureart/). She makes every piece shown on the site.
- Instagram is her main channel, so the site should feel like a calm home for the same work her followers already know from the page.
- The design system below applies to everything made for the brand, not just the site: Instagram posts, catalogues, labels and emails too.

## Project

- `index.html` — the whole site and its one page template. React 18.3.1 (no build step) + `htm` from jsdelivr for markup. All asset paths are absolute (`/fonts`, `/vendor`, `/data`, `/images`) because pages live at nested URLs.
- `data/artworks.js` — **the catalogue**: `ARTWORKS`, `ART_ROOMS`, `TAGS`, `FAMILIES`, `SUITS`, plus a commented TEMPLATE entry. Adding a piece never touches `index.html`.
- `images/art/<slug>/` — `front.webp` (1600px), `front-sm.webp` (720px, grids/hero/thumbs), `room.webp` (1600px).
- `tools/add_art.py <slug> <front> <room>` — EXIF-transposes, resizes (WEBP q82, method 6) and strips metadata into `images/art/<slug>/`, prints the `images` block and a suggested palette. Needs Pillow; run with plain `python3` (not `-I`, which hides the user site-packages Pillow lives in). HEIC goes through `sips` first.
- `tools/refine_photo.py <in> <out> [--corners auto|x,y,…] [--size 30x42] [--overlay o.jpg] ...` — turns a raw phone photo into the studio front: squares it up (perspective-correct the canvas corners, clockwise from top-left, to the canvas aspect; this also crops away wall, table and shadow; `--inset N` trims more), then evens out lighting (fits a smooth surface to the plain ground), neutral white balance, gentle colour/contrast and sharpening. Never retouches the paint. Check the `--overlay` corners and a before/after sheet every time. Modes: white canvas is auto (it removes the photo's colour cast before judging white; if it samples paint as "white" and washes colours out, switch to `--wb-surround`); pale painted ground: `--ground colour` (target = ground ×1.04, never white); painted sky/gradient/brushy ground: `--enhance-only`; add `--wb-surround` to both of those when the photo shows the white sheet/wall around the canvas (sets white balance and exposure from it; the 2026-10-23 easel shots were ~15–20% underexposed); hard sun/shadow stripes: `--global` (one white-balance gain; flag for a reshoot). Approved look: 2026-10-18.
- `tools/make_mockup.py <front> <out> --size 30x42 [--scene name|auto] [--avoid a,b] [--round]` — hangs the refined front in a room scene at true scale (size.w × `px_per_cm`), 25 cm above the sideboard, with a 3 px canvas edge and a soft warm shadow away from the light, multiplied by the wall's own light. `auto` picks a wall that complements the piece; pass the neighbours' scenes in `--avoid` to vary them. Feed its output to `add_art.py` as the room image. Needs Pillow + numpy.
- `mockups/rooms/` — scenes: `<name>.jpg` (1600×1200 empty wall) + `<name>.json` sidecar (`wall` rect, `floor_y`, `px_per_cm`, `hang_x`, `furniture_top`, `light`, `wall_rgb`, `source`). Since 2026-12-14 these are six **Unsplash photo** rooms (`source: "photo"`): grey-black-sofa (Alexandra Gorn, photo-1513694203232-719a280e022f), white-grey-sofa (dada design, photo-1653971858653-f11f062bca5b), navy-grey-sofa (Ubaid E. Alyafizi, photo-1647221598498-245f6ed6c720), ochre-corduroy-sofa (Josh Sorenson, photo-1772208392372-fc6b62e37a2b), white-blue-armchair (dada design, photo-1687075196974-ea71a55cc9f8), white-oak-console (dada design, photo-1653242370332-e332a8103763). The eight older code-drawn scenes were removed (`make_mockup.py scenes` would redraw them; don't). Pieces ≤ 20 cm skip grey-black-sofa (too wide); pieces ≥ 40 cm use grey-black-sofa, white-grey-sofa or navy-grey-sofa. `zoom_for` frames small canvases closer (target 300 px, max 2.2×). Excluded from deploys.
- `tools/make_sitemap.js` — `node tools/make_sitemap.js`: writes `sitemap.xml` (home, collection, about, every room with pieces, every piece with its front image) and `robots.txt`. Made for Google Search Console (2026-11-19); she submits `sitemap.xml` there under Sitemaps. Rerun after any catalogue or room change.
- `tools/validate.js` — `node tools/validate.js`: unique slugs/titles, tags in `TAGS`, suits in `SUITS`, images on disk, a whole-rupee `price` on unsold pieces, no relief fields; prints each room's piece count. Run after every catalogue change.
- Python: these tools need Pillow (and numpy for mockups). If the system Python lacks them, make a venv in the session scratchpad (`python3 -m venv …; pip install pillow numpy`) rather than installing globally.
- `tools/dev_server.py [port] [dir]` — local server with the same fallback as Vercel (unknown paths → `index.html`).
- `vercel.json` — hosting is Vercel; rewrites `/art/:slug`, `/collection`, `/collection/:room`, `/about`, `/gifts` and the five policy pages to `index.html`.
- `vendor/`, `fonts/` — React 18.3.1; Instrument Serif + Jost woff2.
- `design/ira-mehra-design-system.html` — the source design system (v1.0, October 2026), kept for reference and excluded from deploys by `.vercelignore`. It is a bundled page: open it in a browser, or read its data (colours, segments, voice, terms, naming) from the `<script data-dc-script>` inside the `__bundler/template` JSON. The **Design system** section below is its summary, with the Cozy Texture Art adaptations applied.
- Inline style strings are parsed into React style objects by `hx`/`parseStyle`, so markup stays close to HTML. Hover states use the `.hov-*` / `.lift` classes in `<style>` (inline styles can't do `:hover`).
- Mobile layout is chosen in JS (`m = vw < 720`), not media queries.
- Remotes: `github.com/cozycreateclub/texture-art` (main home), `github.com/cozycreateclub/cozytextureart` (fork), `github.com/lifedesigndpc/cozytextureart` (original upstream). Branch `main`.
- Preview: the Desktop is iCloud-synced and the preview server can't read it. Copy the folder to the session scratchpad (`site/`) and serve it with `tools/dev_server.py` from there (the `cozy-texture-art` entry in `~/Desktop/.claude/launch.json`). Re-copy after every edit. Test fixtures go in the scratchpad copy only, never in the repo. If you delete and recreate the folder, the running preview server keeps serving the old copy, even after a restart. Copy into a new `site-<time>` folder, repoint the launch entry, and restart; editing files in place in the current folder works.

### URLs
| Path | Screen |
|---|---|
| `/` | Home |
| `/collection` (`?tag=<tag>`, `?q=`) | Filters + art rooms, then every painting in one grid ("All paintings", user 2026-12-13); with a filter, a grid of matching pieces |
| `/collection/<room-slug>` | Art grid of one room: every piece, widths at true relative canvas size, each linking to its page. A pill row of every room (plus All paintings) sits above the grid and Previous/Next room links below it, so visitors move between rooms without going back (user, 2026-11-24) |
| `/collection/all` | All paintings in one grid (`ALL_ROOM`), linked as "View all N paintings →" beside the Art rooms heading and last in the room switcher |
| `/art/<slug>` | Piece page (the template) |
| `/about` | About + creator note |
| `/gifts` | Gifts under ₹ 2,000: landing page for gift ads and target of The Gift Room card. Lists available pieces with `price < GIFT_MAX` in display order (stretched and board), three short notes, then a made-to-order band. Not in the nav (user, 2026-11-19) |
| `/terms`, `/privacy`, `/refunds`, `/shipping`, `/contact` | Policy pages for the Razorpay website check (2026-11-24). Text lives in `data/policies.js` (`POLICIES`, `POLICY_UPDATED`); `policy()` renders them and the footer links to all five. Refund terms (no change-of-mind returns, 48-hour damage window, refunds in 5–7 working days) confirmed by her 2026-11-24; the Contact page shows the studio's city, Bangalore, with no street address or phone (her choice, 2026-11-24). The footer stays city-free |
| anything else | "This wall is empty." not-found screen |

Links are real `<a href>` (shareable, open in new tab) routed in-page by `link()`; the title updates per piece/room.

### Catalogue model
- **Piece** fields (see TEMPLATE in `data/artworks.js`): `slug`, `title`, `year`, `concept` (2–3 lines: what it is, how it was made), `holds` (one brief note on what it represents → "What it holds"), `size` (`{w,h}` cm or `{d}`), optional `depth`, `medium` (default: acrylic colour mixed into texture paste, on canvas), `shape`, `family`, `palette`, `tags`, `suits`, `status`, `featured`, `images`.
- **Tags** describe what a piece is (subject, colour story, mood). Every tag must exist in `TAGS`. Add new tags there when a piece needs one.
- **Art rooms are tag collections**: a piece appears in every room sharing at least one tag, so one piece can hang in several rooms. Rooms with no pieces are hidden.
- **The Gift Room** (user, 2026-11-19, holiday season): first in `ART_ROOMS`, with `maxPrice: 2000` instead of tags (₹ 5,000 until the 2026-11-24 price drop), so it holds every available piece under ₹ 2,000. Its card is labelled "New · Holiday season" and links to `/gifts`; `GIFT_MAX` reads the same `maxPrice`. Change the limit there, and drop or relabel the room after the season.
- **Texture magnets / The Christmas Room** (user, 2026-11-25): round fridge magnets are pieces with `canvas: 'magnet'`, `shape: 'round'`, `size: { d: 7.5 }` (7.5 cm, confirmed by her 2026-11-26), `style: 'christmas'`, tag `christmas` and `price: 299` (her price for magnets, lowered from ₹ 599 on 2026-12-13; not in docs/pricing.md). `medium` ends "on a round fridge magnet" (validate.js checks it). Fronts are cropped from her top-down flat-lay photo to a circle; the second view is her in-hand photo (cropped 4:3), shown as "In hand" via `images.room.label`. Christmas paintings (2026-11-26: Lilac Wreath, Butter Fir, Frost Blossoms) are ordinary canvas pieces with tag `christmas` and `style: 'festive'`; tag them by subject too so they also hang in their usual room (wreaths and florals → The Bloom Room). The Christmas Room (`christmas-room`, label "New · Christmas", cover photo `images/rooms/christmas-room.webp`: her group shot of the magnets arranged as a tree, set with the room's `coverImage`, user 2026-11-26) sits after The Gift Room; magnets also fall into The Gift Room (under ₹ 2,000). Display order puts magnets after board (`CANVAS_RANK`). Round paintings Tulip Moon and Mint Garden (20 cm) also carry tag `christmas` (user, 2026-12-01) so they hang in The Christmas Room as well as The Bloom Room. Also tagged `christmas` as gift picks (user, 2026-12-01): Guava Blossoms, Lilac Dahlia No. 1 and No. 2, Blossom Dusk, every `checks` piece (Strawberry Swatches, Lemonade Checks, Blossom Checks, Latte Hearts, Latte Brickwork), the vase paintings Mint Stripe Posy and Lilac Stripe Posy, Forget-Me-Nots and Lilac Spiral. The room's `lead: ['festive']` puts the three Christmas paintings first (user, 2026-12-01).
- **Christmas ornaments and stock** (user, 2026-12-13): hanging bauble ornaments are pieces with `canvas: 'ornament'`, `shape: 'round'`, `size: { d: 7.5 }`, `style: 'ornaments'`, `price: 299`, tag `christmas` (plus `florals` when floral), `medium` ending "on a hanging bauble ornament" (validate.js checks it). Fronts are square crops of her tree/in-hand photos with `images.front.tight: false` (tree background kept, no circle mask); the second view is the whole photo, labelled "On the tree" or "In hand". She has **2 of each design**: `stock: 2` lets the cart hold up to that many of one slug (the cart is a list of slugs that may repeat up to `stock`; the cart page shows − / + and "2 available"; `api/create-order` refuses more than `stock`). Stock is not lowered automatically: after an order, set `stock: 1`, then `status: 'sold'` when both are gone. First eight: Lemon Hibiscus, Tulip Row, Lilac Blossom, Mint Star, Aqua Bloom, Peach Dahlia, Coral Poinsettia and Butter Knit Bauble.
- **Delivery times, India only** (user, 2026-12-16): dispatched in 2–3 days. `window.DELIVERY = { dispatch: [2, 3], transit: [3, 6] }` in `data/artworks.js`; `transit` is an estimate, and arrival = dispatch + transit (5–9 days). `window.arrivesBy(from)` gives the dates (India time), shown under the price, in the cart, in the thank-you note and in the buyer's email (`delivery()` in `api/_razorpay.js`). The Shipping Policy repeats the numbers in words. Orders abroad keep "5–7 days" to dispatch and show no arrival date.
- **Shipping** (user, 2026-12-13): `window.SHIPPING = { freeOver: 999, fee: 200 }` in `data/artworks.js`. Orders whose item total (after any sale) reaches ₹ 999 ship free in India; below that a flat ₹ 200 is added (₹ 100 at first, raised to ₹ 200 the same day). The cart shows the delivery line and "Add ₹ X more for free delivery", the Pay button includes it, `api/create-order` adds the same fee (`shipFee` in `api/_razorpay.js`, notes `shipping_inr`) and both order emails show it. `SHIP_NOTE`, the painting page, the Terms and Shipping policies say the same; change the numbers in one place. Unserviceable PIN codes (user, 2026-12-13): if no popular courier partner serves the buyer's PIN, she refunds the full amount including delivery; this is in the Shipping and Refund policies and under the Pay button.
- **International prices and shipping** (user, 2026-12-13, branch `preview/international`): `window.INTL` in `data/artworks.js`. Outside India a piece costs `markup` (2.5) × its India price in US dollars at `usdInr` (88), rounded to a tidy price (`roundUsd`: $9, $24, $34, $44, $59, $99, $159, $289; under $10 rounds up, under $100 ends in 4 or 9, above ends in 9), shown converted to the visitor's currency (`money()`, rates from `/api/geo`: open.er-api.com, no key, cached 6 h, rough fallback rates) and charged in rupees (dollars × usdInr). Shipping abroad is a flat fee by the longest side of the biggest piece (`INTL.ship`: ornaments/magnets alone ₹ 1,200, up to 30 cm ₹ 2,500, up to 40 cm ₹ 3,500, larger ₹ 4,500, each rounded to whole dollars: $14 / $28 / $40 / $51). `REGION` decides the prices: Vercel's IP country (`x-vercel-ip-country` via `/api/geo`), checked on every visit, or the delivery Country at checkout (`setRegion`, for that visit only; the detected country is cached in localStorage `cozy-region`; `?country=GB` forces one for testing). The footer "Prices for" picker was removed (user, 2026-12-16). The cart shows "Shipping to X · At checkout" and a subtotal; the delivery form adds Country, State / region and Postcode and shows pieces + shipping + total. Same rules server-side (`intlPrice` / `intlShip` in `api/_razorpay.js`). `INTL.payOnline` is **true** since she switched on International Payments in Razorpay (2026-12-13): international buyers pay by card in rupees. Set it to false to fall back to "Send order request", which emails the studio the pieces, address and the total in their currency and rupees (and `api/create-order` then refuses non-India orders). Free-magnet sale offers are India-only. Policies (Terms, Shipping) describe this.
- **Ornament offers, /ornaments and the phone buy bar** (user, 2026-12-14, for the ornaments ad; branch `preview/ornament-offers`): `window.OFFERS` in `data/artworks.js` (`on`, `end` 2026-12-31 IST, `freeWithPainting`, `bundle {size: 4, price: 999}`) and `window.offerSplit` there hold the maths, called by both `index.html` (`offerOf`/`orderTotal`: cart lines "Free ornament − ₹ 299" / "Ornament bundle − ₹ 197", Pay button, Meta/PostHog values) and `api/create-order` (`offers()` in `_razorpay.js`; notes `offer`, `offer_inr`; both emails show an Offer line). Ornaments = `canvas` 'ornament' or 'magnet'. One ornament free per painting (cheapest first), then in India the rest in groups of 4 for ₹ 999; abroad only the free ornament. Free delivery is checked on the total after offers. Cart nudges: "Add any ornament: it's free with your painting", "Add N more ornaments: any 4 for ₹ 999". `/ornaments` (`ornamentsPage`, rewrite in vercel.json, in the sitemap, desktop nav link "Ornaments", room card "Christmas Ornaments" via room `canvas: [...]` + `href`) lists every available ornament newest first with price, "Only N left" and Add to cart, under a red offer band; fires ViewContent (PostHog `ornaments viewed`). On phones a painting page shows a fixed bottom bar (`barOn`/`buyBar`: name, price, stock or size, offer line, Add to cart; Say hi moves up above it), because PostHog showed ~1 in 7 phone visitors scrolled down to the price. Buy now stays removed (her 2026-12-13 call).
- **Room photos** (user, 2026-12-14: the code-drawn mockups looked "soo fake"): every painting's `room.webp` is a composite on a free **Unsplash** photo (Unsplash License: free commercial use, no credit needed), made in another session and approved by her sample by sample. Live set (v3): the 53 small and medium pieces (under 1200 sq cm) **stand on a tabletop**, a light oak console with a fern and books or a dark dresser with a speaker and plants; the 10 large pieces **hang on a wall** above an armchair (one with a brass lamp). Ocean Waves No. 1 and No. 2 share one image, side by side. Sources: K photo-1547406482-7db6aa0b5fde, P1 photo-1624304314520-8acb626f91f9, X photo-1586023492125-27b2c045efd7, P7 photo-1634712282287-14ed57b9cc89, P8 photo-1713286663271-809d910c0c65 (unsplash.com/photos/<id>). Each `images.room.alt` names the setting (e.g. "Candy Whirl standing on a light oak console table beside a fern and a stack of books"). Her feedback that led here: no pasted-on look (soft contact shadow, the room's light on the canvas, visible canvas edge), painting big enough to see texture, styled rooms rather than bare walls. The v3 scenes are not in `mockups/rooms/` yet, so a new piece's room image still comes from the six sofa scenes there unless those scenes are added; match the v3 look for consistency. Magnets and ornaments keep their in-hand / on-the-tree photos.
- **Colour blocks** (2026-12-13): style `blocks` holds Blush Over Sage and Sage Steps (40 × 50 cm stretched, ₹ 9,999, The Grove via `landscape`). Being the newest 40 × 50 style, it sorts right after the pinned Ocean Waves pair.
- **Rooms show a grid, not the one-at-a-time exhibit** (user decision 2026-10-18: "art rooms > art grid > art page"). This overrides §4's "never a product grid"; keep the grid gallery-like: caption stacks, bottom-aligned, no badges.
- **Prices** (user, 2026-11-24, introductory prices): each piece has `price` in whole rupees, set by canvas and size from `docs/pricing.md` (her guide, ~/Documents/Cozy Texture Art/pricing-for-website-chat.md). A painted background no longer costs extra. Shown as `₹ 1,199` (`inr()`/`priceOf()`) on cards, the home featured row and the piece page; hidden on sold pieces. Prices include packaging and shipping within India; international orders pay extra shipping (`SHIP_NOTE`). Custom sizes are quoted by email. Available pieces can be bought online once Razorpay keys are set (see Payments); enquiry stays as the second action, and sold pieces switch the CTA to a commission.
- **Pricing a new piece:** look up its canvas and size in the table in `docs/pricing.md` (board 15×15/15×20 ₹799, 20×20/20×25 ₹1,199, 23×30/25×30 ₹1,599; stretched 20 cm round/20×25 ₹1,999, 25×25/23×30/25×30 ₹3,599, 30×40 ₹5,599, 40×50 ₹9,999). A rectangle is priced the same either way round; an unlisted size takes the next size up on the same canvas. Tell her the price you picked.
- **Hidden pieces:** `hidden: true` on a piece keeps it in the catalogue and its images on disk but drops it from `PIECES` (every room, grid, filter, gifts page, prev/next) and from the sitemap; its URL shows the not-found screen. Hidden since 2026-11-24 at her request: Bubblegum Dahlia, Melon Checks, Iris Scales. Delete the line to bring one back.
- **Pinned pieces and pairs** (user, 2026-12-01): a piece with `pinned: 1, 2…` comes before everything in every list (All paintings, rooms, filters, gifts, prev/next), lowest number first, and all pinned available pieces lead the home Featured row before the one-per-style leads. `pair: '<slug>'` shows a "Made as a pair" box on the piece page (the partner's photo and link, plus "Add the pair to cart" when payments are on). First used for Ocean Waves No. 1 and No. 2 (30 × 40 cm, stretched, The Grove), which share one room image of both on a terracotta wall. Remove `pinned` when they should drop back into the normal order. After the pinned pieces, the Featured row shows pieces marked `featured: true` (her picks; 2026-12-01: Seafoam Scales and Matcha Tide), then fills any spot left with one lead per style.
- **Display order** (user, 2026-11-24, replacing stretched-first/newest-first): every piece has a `style` from `STYLES` in `data/artworks.js` (scales, waves, swirls, meadows, bouquets, dahlias, blooms, checks, whimsy). `PIECES` keeps each style together so buyers can scan and buy look-alike sets; styles whose biggest piece is largest come first, and inside a style the order is biggest first, then stretched before board, then newest by `added`. Rooms, filter results, All paintings, gifts and prev/next follow it; the home featured row shows the lead (biggest) available **stretched-canvas** piece of each of the first four styles (boards and magnets never lead it, user 2026-11-30), skipping pieces already in the hero (`HERO_SLUGS`) so nothing repeats. Give each new piece the style it most resembles (validate.js requires one).
- **Filters** on the Collection page are hidden behind a "Filters" pill (shows the number active, `+`/`−`), so art shows in the first screen (user, 2026-11-19). Search stays visible.
- **Making time:** a piece takes about one to two weeks, depending on size, because each layer must dry before the next (user, 2026-11-01). Custom orders are quoted as about two to three weeks (her pricing guide, 2026-11-24); use that wherever custom time is mentioned.
- **Only her own art on the home page** (user decision 2026-11-01, replacing the 2026-10-18 "drawn hero" rule): the hero shows the catalogue pieces picked in `HERO_SLUGS` at the top of `index.html` (slot order: top left, lower left, top right, lower right, bottom centre). Since 2026-11-24 it lists four, leaving the bottom-centre slot empty: a piece there has to shrink to fit under the headline (pieces are capped to stay inside the hero). Empty slots are not back-filled. The texture-vs-print section is hidden for now (`SHOW_COMPARE = false`, user 2026-11-19); when shown, its slider uses `images/home/compare-texture.webp` (a close-up crop of Peach Shore's front, user's choice 2026-11-01) against `compare-flat.webp` (the same crop with the relief median-filtered away into flat bands). The About page's four process steps ("How a piece is made") were removed at her request (2026-12-13); its custom-piece steps follow the intro instead.
- **Piece page views** are photo-based: Front and In a room (or In hand for ornaments). The Close-up view was removed (user, 2026-12-16). Photos can't be relit, so raking light, 3D turn and studio film from the reference are not used.
- Front photos are assumed tightly cropped to the canvas edge (refine_photo's square-up guarantees it) (shape mask + light-driven shadow). Set `images.front.tight: false` if a photo includes wall/background.

### Adding pieces (workflow with the user)
The user sends **one raw photo per piece** (a phone shot, maybe angled, with wall/table and uneven light), as files or a folder. Ids in file names give the room: digits = Signature Pop Colours, `b` = The Bloom Room, `e` = The Clay Room, `n` = The Grove. Copy everything into a scratch working folder first; never edit originals. Make contact sheets (4–6 per sheet) and match photos to existing pieces by what the artwork looks like, not only by name. For each photo:
1. `refine_photo.py` → refined front (check overlay + before/after).
2. `make_mockup.py` on the refined front → room image (check true scale, shadow side, colours).
3. `add_art.py <slug> <refined front> <mockup>` → web images.
4. **Replacement** of an existing piece: keep slug, title, concept, holds, size, tags, rooms, palette and alt text; update only the images' w/h (change swatches only if clearly wrong).
5. **New piece:** size: her canvases come in 15×15, 20×20, 15×20 (or 20×15), 20×25, 23×30, 25×25, 25×30, 30×40 (or 40×30) and 40×50 cm only (user, 2026-11-01; 25×25 added 2026-11-05). Pick by proportions, then tell small from large by the canvas weave (~13 threads per cm: count threads across the canvas in the original photo, e.g. with an FFT on plain canvas or thin ground); a size the user gives wins; title per §10, not already used; `concept` = only what's visible (layout, colours, how the paste was pressed, pulled, combed or knifed); `holds` = one warm sentence; `canvas`: `'stretched'` (stretched canvas) or `'board'` (canvas board), ask if unsure (user sheet 2026-11-05, ~/Documents/cozy-texture-art-sizes.xlsx); `medium` as the TEMPLATE, ending "on stretched canvas" or "on canvas board" to match, with "over a painted acrylic ground," before it for painted skies/grounds; 3–4 swatches sampled from real paint on the refined front; tags/suits from the lists; `added`: today's date; `status: 'available'`, `featured: false`; alt texts for front (what it shows) and room (piece + setting). Never tag `pop-pastels` outside Signature Pop Colours: that tag alone fills that room. Exception (user, 2026-11-24): Sage Scales and Seafoam Scales are a pair and carry both `earthy` and `pop-pastels`, so both hang in The Clay Room and Signature Pop Colours. Tag `gradient` only when the painted ground blends from one colour into another: that tag alone fills The Ombré Room (user, 2026-11-05: Peach Wave, Guava Blossoms, Twilight Fern).
6. Keep `ARTWORKS` grouped by room with `// ── Room ──` comment lines.
7. `node tools/validate.js`, then `node tools/make_sitemap.js` (rewrites `sitemap.xml` and `robots.txt` for https://www.cozytextureart.com), preview room and piece pages, then commit and push.

### Cozy Texture Art adaptations (deliberate differences from the reference)

- **Brand:** wordmark is *Cozy* (italic serif) + TEXTURE ART (caps label). Credit line: "Cozy Texture Art, 2026 · {size}". Never "Ira Mehra".
- **Hero label:** "Texture art for everyday living", larger than a normal label (clamp(15px,1.4vw,19px), 14px on mobile).
- **No invented biography.** The reference's personal facts (architect, Bengaluru, Mysuru, named places and relatives) were removed. Known facts about the creator are only those in **Owner** above. Don't add other personal facts unless the user gives them.
- **Creator note** replaces the "studio visits by appointment" block: a mother and designer, exploring her creative side.
- **Socials:** Instagram and email only. No Pinterest, no YouTube. Instagram is @cozytextureart (https://www.instagram.com/cozytextureart/); email is cozytextureart@gmail.com (`STUDIO_EMAIL` in `index.html`, user 2026-11-01), linked in the footer and on About.
- **Enquiries:** "Send message" POSTs to FormSubmit's AJAX endpoint (`https://formsubmit.co/ajax/cozytextureart@gmail.com`, `sendEnquiry()` in `index.html`), which emails the studio with subject `<interest>: <piece>[ at <size>]`, a table of name / email / about / piece link / message, and Reply-To set to the visitor (user decision 2026-11-01; mailto alone never reached her inbox). FormSubmit only delivers after its one-time "Activate" email to that address has been clicked. Activated 2026-11-01. FormSubmit went down on 2026-11-05 (Cloudflare 522 on every request), so `sendEnquiry()` gives FormSubmit 10 s, then sends through Web3Forms (`WEB3FORMS_KEY`, her key for cozytextureart@gmail.com, added 2026-11-05; Web3Forms refuses server-side/curl calls on the free plan, so test it from a browser). If both fail the form offers "Send from my email app": a mailto with the same subject and a body of message, name, about, piece link and price (`enqSubject`/`enqBody` in `detail()`). No account or key; visitor details pass through FormSubmit.
- **No tracking of test visits** (user, 2026-12-16): `window.TRACKING` in `<head>` turns Meta Pixel and PostHog on only for `cozytextureart.com` / `www.`, so localhost and Vercel previews send nothing. `?notrack` on the live site opts that browser out (localStorage `cozy-notrack`), `?track` opts back in; use it for live checks.
- **Meta Pixel** (user, 2026-11-19): pixel `1681987120141077`, base code in `<head>` (first PageView). `track()` in `index.html` sends PageView on in-page navigation, ViewContent on painting pages and Lead after an enquiry is sent (title, slug, price in INR). Conversions API is **not** set up yet: it needs a Vercel function and a `META_CAPI_TOKEN` environment variable she adds herself; reuse an `eventID` per event so Meta can de-duplicate.
- **PostHog** (user, 2026-11-27): US cloud, project key `phc_AGMu…` (public) in `window.POSTHOG_KEY` in `<head>`, `defaults: '2025-05-24'` (auto $pageview on route changes, autocapture), `person_profiles: 'identified_only'`. `track()` also sends PostHog `painting viewed` / `enquiry sent` / `buy now clicked` / `checkout started` / `painting purchased` (Meta: ViewContent / Lead / AddToCart on the Buy now button / InitiateCheckout when Razorpay opens / Purchase); `trackPH()` sends PostHog-only `payment failed` and `checkout cancelled` (painting params only, never buyer details) and skips Meta's PageView there to avoid double pageviews. The PostHog wizard does not support this no-framework site; edit by hand.
- **Cart** (user, 2026-11-29, built on branch `preview/cart`): slugs in localStorage `cozy-cart` (max 10, no quantities: every piece is one of one), header Cart link (bag icon on phones) shown when payments are on or the cart has items, an Add to cart panel, and `/cart` with one delivery form and one Razorpay payment for everything. Painting pages show Add to cart (dark) and the wishlist heart only (user, 2026-12-13: Buy now and "Enquire about this piece" removed; the Enquire band lower down and Say hi cover questions; sold pieces and custom sizes still show "Enquire" as their one button); both share `checkout(list)` / `deliveryForm()` / `thanks()`. `api/create-order` takes `slugs` (or the old `slug`), sums catalogue prices, answers 409 `{sold}` for sold pieces (the site drops them from the cart); `notes.slug` holds all slugs comma-separated and `verify-payment` lists every painting in both emails. Events: Meta AddToCart (PostHog `added to cart` / `buy now clicked`), InitiateCheckout and Purchase with `orderParams()` (contents, num_items, total value); PostHog-only `removed from cart`, `cart viewed`. No bundle discount. Workflow: build on a preview branch, push `main` only when the user approves.
- **Log in before Add to cart** (user, 2026-12-18, branch `preview/login-before-cart`): when accounts are on and the visitor isn't logged in, `addToCart` saves the piece in sessionStorage `cozy-login-next` and sends them to /account, which shows "Log in to add … to your cart". `loggedIn` then returns them to the piece and puts it in the cart (`putInCart`). Wishlist and checkout of an existing cart don't need login.
- **Simple buy area** (user, 2026-12-16, branch `preview/simple-buy`): beside the price a painting page has Add to cart and Save to wishlist only: no size choice, ask line or floating DM button there. Questions and "Customise for my size" (with width and height) live in the enquiry section below, with two buttons: DM me and Email me (opens the name and email fields). Sold pieces show "Ask for one like this", which scrolls to it. Don't add more buttons near Add to cart.
- **DM first** (user, 2026-12-16, branch `preview/dm-me`): an Instagram DM is the main way to reach her, for each painting and for general messages. `dmLink()` copies the message (plus the painting's title and link) to the clipboard and opens `IG_DM`; `dmHint()` tells the visitor to paste it. Meta documents no way to prefill an Instagram DM (`?text=` is not supported). Used in the floating button (now "DM me", not on painting pages or the cart), its panel and the painting page's "Ask me about…" section; home, About, /gifts and footer buttons open the panel. Email forms stay behind "Not on Instagram? Email me instead". Events: Meta Contact / PostHog `instagram dm clicked` (Lead still only for a sent email enquiry).
- **Say hi / approachability** (user, 2026-11-30, branch `preview/say-hi`): a floating **Say hi** button (artist avatar `images/artist/avatar.webp`, a face crop of the swing portrait) on every page except /cart opens a panel: first-person greeting, topic chips (`HI_TOPICS`: Just saying hi, How it’s made, A painting I like, Custom size or colours, Help choosing a gift), message + name + email, sent with `sendEnquiry` (subject `Hi from the website: <topic> (<painting>)`), plus an Instagram DM link (`IG_DM`, ig.me). On a painting page it opens on 'A painting I like' prefilled with that painting. `askLine()` puts an avatar + 'Ask me' line on painting pages. Home 'Meet the artist' is first person ('Hi, I’m Priyanka.') with three trust facts and a Say hi button; About adds 'A note from me' (first person, signed) and a 'Say hello' section with 4 common questions and Say hi / Instagram / Email buttons. Events: Meta Contact (PostHog `said hi`), PostHog `say hi opened`, `instagram dm clicked`. Designs can be repeated on request, so never claim 'never repeated / never reproduced / one of one' (user, 2026-11-30). Keep copy first person and only claim what she has confirmed (Bangalore home studio, mother and designer, replies within a few hours, extra photos or a short daylight video on request).
- **Accounts, wishlist and orders** (user, 2026-12-07; **live since 2026-12-13**, tested in production at her request; Upstash database `upstash-kv-fuchsia-car` connected to texture-art for Production and Preview; Gmail env vars are Production-only, so preview login codes don't send; `GOOGLE_CLIENT_ID` set 2026-12-13 for Production only (Google Cloud project "Cozy Texture Art", web client "Cozy website"; previews show no Google button)): login by a 6-digit code emailed from the studio Gmail (`api/_mail.js`) or Google Identity Services (`GOOGLE_CLIENT_ID`, verified server-side with Google's tokeninfo: `aud`, `iss`, `email_verified`). `api/auth.js` (GET status/user; POST send, verify, google, logout) and `api/account.js` (GET user + wishlist; GET `?orders`; POST profile, wishlist, delete). Storage is Upstash Redis over REST (`api/_store.js`, env `KV_REST_API_URL`/`KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_URL`/`_TOKEN`, added by Vercel Storage → Upstash); key layout is at the top of `api/_auth.js`. Without the store on Vercel, accounts switch off (`enabled:false`, header hides Log in); the local dev server uses an in-memory store and prints login codes to its terminal when Gmail isn't set. Session: random token in an HttpOnly, Secure, SameSite=Lax cookie `cozy_sess` (60 days), stored hashed. POSTs must be JSON (CSRF guard). Codes: 10 minutes, 5 tries; 5 sends per email and 20 per IP an hour. Orders are read from Razorpay (last 500 payments, captured/refunded, matched on payment email, cached 10 min in `orders:<email>`; verify-payment clears that cache). Wishlist: localStorage `cozy-wish` for everyone, hearts on every grid card and the piece page, `/wishlist` page, merged into the account on login and cleared from the device on logout/delete. Saved details prefill the delivery form; after a paid order, blank account fields are filled from it. Header on phones: search, heart (filled when anything is saved), person and bag icons; "Texture Art" hides under 400 px and "Collection" reads "Shop" under 360 px. The privacy policy mentions accounts, Upstash, Google and the login cookie. **Phone login** (user, 2026-12-14, branch `preview/phone-login`): SMS codes through 2Factor.in (her choice, about ₹ 0.20 a code, prepaid; `api/_sms.js`, Vercel env `TWOFACTOR_API_KEY`, optional `TWOFACTOR_TEMPLATE`). The login screen opens on a Mobile number / Email tab pair (phone first) when `GET /api/auth` says `phone: true`. Same limits as email codes (10 minutes, 5 tries; 5 texts per number and 10 per IP an hour) plus 300 texts a day overall. Linking (her call: "match, else ask email once"): a number proven by a code is stored as `phone:<number>` → that account and logs straight in next time; otherwise, if the number is in an account's details (`phint:`, set when details are saved) or on a recent paid Razorpay order, it asks "Is that you?" with the masked email; else (or "No") the buyer adds an email once with an email code, which links the number (`pticket:` ticket, 15 minutes). Accounts stay keyed by email, so orders keep matching by email. The privacy policy mentions 2Factor.
- **Payments (Razorpay Standard Checkout, 2026-11-25):** `api/create-order.js` (POST: makes an order at the **catalogue** price for an available, unhidden piece, with the buyer's name/phone/email/address/city/PIN as order notes; GET: `{enabled, mode}`) and `api/verify-payment.js` (HMAC-SHA256 of `order_id|payment_id` with the secret, timing-safe; 400 on mismatch or missing fields). `api/_razorpay.js` holds shared helpers (not deployed as an endpoint); `vercel.json` `functions.includeFiles` ships `data/artworks.js` to them. No SDK, no database: plain `fetch` to the Razorpay API. Keys only in environment variables `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (Vercel project settings; locally `.env`, which is git- and vercel-ignored). Delivery details are checked field by field before payment (`checkBuyer()` in `index.html`, the same rules again in `create-order`): letters-only name; valid email; 10-digit Indian mobile starting 6–9 (+91 or a leading 0 allowed, stored as "+91 XXXXXXXXXX"); address of at least 10 characters and two words; city in letters; 6-digit PIN not starting 0 (user, 2026-11-26). On the piece page, "Buy now · ₹ X" opens a delivery form, then Razorpay's modal; on verified payment it shows a thank-you, fires Pixel `Purchase` and emails the studio the order through `sendEnquiry()`. With test keys the button only shows after opening a page with `?testpay` (kept for the tab), so visitors never see test mode; with `rzp_live_` keys it shows for everyone. **Live since 2026-11-26** (her account approved; live keys in Vercel Production). Vercel only applies changed environment variables on a new deployment: push an empty commit after she edits them. `GET /api/create-order?mailcheck` signs in to the order Gmail without sending and reports `mail: {configured, ok}`. A real ₹ 10 test purchase (Frost Tree, refunded by her) was made 2026-11-26. Order emails (2026-11-25): after a verified payment, `verify-payment` sends the buyer a confirmation and the studio the order (painting, price, payment ref, name, email, phone, address) from her Gmail via `api/_mail.js` (nodemailer, the only dependency, in `package.json`). Needs Vercel env vars `GMAIL_USER` (cozytextureart@gmail.com) and `GMAIL_APP_PASSWORD` (a Google app password); without them no email is sent and the page falls back to emailing the studio through `sendEnquiry()`. Buyer email is required in the Buy form. Paid pieces are **not** marked sold automatically: set `status: 'sold'` by hand after an order. Test locally with `node tools/dev_api_server.js 4325` (serves the site plus /api with `.env`).
- **Google Search Console:** `google6213370509abe003.html` at the site root verifies https://www.cozytextureart.com (user, 2026-11-19). Never delete or rename it, or the property loses verification.
- **Footer:** "Hand-built, layer by layer · © year", with no city.
- **Portrait:** `images/artist/portrait.webp`, Priyanka in her studio holding two palette knives (user, 2026-11-01), kept as a spare. The home creator block and About both use `images/artist/portrait-about.webp` (Priyanka on a blue swing, user, 2026-11-01) via `portrait(basis,'about')`; both photos are listed in `PORTRAITS`. Strip metadata when replacing it.
- **Custom pieces** (user, 2026-12-13): About has a "How a custom piece works" section (`CUSTOM_STEPS`): talk it through and exchange notes, plan and price by email, **100% paid before work starts**, updates and photos while it's made, shipping details by email. It replaced the old 50% deposit terms; Terms, Refund and Shipping policies match (payment non-refundable once work has started, full refund before). Button opens Say hi on 'Custom size or colours'.
- **Voice:** the reference writes in the artist's first person ("Hi, I'm Ira."). The site currently uses a warm brand/third-person voice. The creator is now known (Priyanka Meena, see **Owner**), but switching the site copy to her first person is her call: ask before rewriting it.

---

## Design system

### 1. Principles
- **The surface is the hero.** Every layout exists to show relief: peaks, ridges and knife marks. Show the texture before any text about it.
- **Pastel, never primary.** Colour lives in the art: soft and mixed with white. The UI stays paper and ink.
- **A quiet frame.** Generous space, thin rules, centred captions, like a gallery wall. No badges, banners or sale language.
- **The artist speaks.** Copy is warm, specific and honest about materials. A shop never talks; the studio does.

### 2. Colour

**Studio neutrals (UI)**

| Token | Hex | Use |
|---|---|---|
| paper | #F7F4EF | Page background everywhere |
| paper-deep | #F0EBE3 | Alternate sections, enquiry, artist blocks |
| chip | #FDFBF8 | Rare raised surfaces on paper |
| parchment | #E9E1D5 | Active chip fill |
| ink | #2B2622 | Headlines, body, buttons, rules |
| ink-soft | #4A433C | Long-form body |
| muted | #5A5149 | Secondary copy, captions |
| hint | #7A7067 | Labels, metadata, prices |
| rose-ink | #8E5A55 | Links and small actions only (the only accent) |
| line | rgba(43,38,34,.12) solid · rgba(43,38,34,.35) dotted | Rules and dividers |

**Pigment palette** (only inside artworks, room covers, wall tints and swatches; every pigment is mostly titanium white)
- **Florals (The Bloom Room):** peach #F5D6C6 · rose #E6B8BF · blush #EFC6C6 · apricot #F2CDB0
- **Earthy tones (The Clay Room):** oat #EDE3D2 · sand #E8DCCB · clay #E4C7B1 · terracotta #DDB29A · taupe #D7CBBB
- **Signature pop (Signature Pop Colours):** bubblegum #F4B9CF · aqua #AFE1DB · lemon #F5E69B · coral #F5B8A6 · lilac #C8BEDF
- **Nature (The Grove):** mint #CFE6DA · sage #C9D8C1 · pistachio #D9E4BF · butter #F3E3B0 · powder #C6D8E8 · mist #DDE7EC
- **Grounds:** cream #F6EFE3 · lavender #D8CDE9

**Rules**
- Pigments sit at ~85–92% lightness with low chroma. If it would suit a road sign, it's too strong.
- Never: primary red (#D62828), primary blue (#1D4ED8), neon green (#39FF14), pure #000, pure #FFF backgrounds, metallic gold (#C9A227), gradients across the UI. The only gradient allowed is a paper fade under text on imagery.
- Never use pigments for UI text or buttons. Text on pigment is ink only, 11px or larger.
- Text contrast ≥ 4.5:1 on paper.

### 3. Typography
- **Instrument Serif**, regular only: display, titles, artwork names, quotes, italic metadata. Italic is for the emotional word, never whole paragraphs.
- **Jost** 300/400/500: body, labels, buttons, nav. Labels are always UPPERCASE with wide tracking.
- **System mono** (ui-monospace, Menlo): only for hex codes, measurements, timecodes and placeholder notes.
- No third typeface.

| Role | Spec |
|---|---|
| Display | Instrument Serif, clamp(56px, 8vw, 128px), lh .9, tracking -.01em |
| H2 | Instrument Serif, clamp(40px, 5vw, 72px), lh 1 |
| Title | Instrument Serif, clamp(40px, 4.6vw, 68px), lh 1–1.05 |
| Quote / note | Instrument Serif, 24px, lh 1.3 |
| Meta italic | Instrument Serif italic, 18–20px, muted |
| Body | Jost 400, 15–17px, lh 1.65–1.75, ink-soft/muted |
| Label | Jost 400, 10–13px, uppercase, tracking .28–.42em |
| Button | Jost 400, 12px, uppercase, tracking .32em |
| Mono | 10–11px, muted |

### 4. Segments & components
- **Section header:** a 1.5px ink top rule as wide as the label, 12px padding, then an 11px caps label at .42em tracking. Opens every section. Centred on landing pages, left-aligned in detail views.
- **Headline pattern:** a plain statement, then an italic payoff. Two short sentences at most, no exclamation marks. Example: "A print is flat. *This is sculpted.*"
- **Caption stack** (centred under every artwork):
  1. TITLE (13px caps, .28em)
  2. *size or credit* (italic serif, 18px)
  3. price (12px, .2em, hint)
  4. Optional: a 2–3 line note in Jost 14px
- **Actions:**
  - Text link: caps, .36em, 1px underline with 6px offset, ends in →. For navigation.
  - Primary: square ink-filled button, paper text, 18–20px padding. One per screen.
  - Secondary: square 1px ink outline. No rounded rectangles.
- **Chips:** pills (999px radius), only for filters and choices. Inactive: 1px border at 25% ink. Active: parchment fill with an ink border.
- **Circles:** the only round UI shape. Arrow buttons are 48/56px with a 1px ink border. Count badges are 58px.
- **Specs list:** dotted dividers. Label in hint caps on the left, value on the right.
- **Inputs:** a single 1px ink underline, no box. Label in hint caps above, 17px value.
- **Label on imagery:** a paper chip at 86–92% opacity, top-left or bottom-left. Never centred over art (full-bleed hero C is the only exception).
- **Image placeholder:** diagonal parchment stripes (#E6DED2/#EDE6DC, 10px) with a lower-case mono note, e.g. "portrait · at the studio table".

**Page segments, in order**
- **Nav:** sticky, paper at 86% with blur. Italic serif wordmark left, caps links right. No icons except where a label won't fit.
- **Hero:** one idea, "Art you can feel." Three approved forms — A: five pieces scattered with parallax (current); B: one large piece with prev/next; C: full-bleed surface detail with a huge centred serif headline. Never a banner carousel.
- **Texture vs print:** a drag slider comparing a flat print with the textured piece, then three short columns.
- **Featured row:** four works in one row, bottoms aligned, each with a caption stack.
- **Home art rooms** (user, 2026-11-26): after Featured pieces and before the artist block, the home page shows every room card (`roomGrid()`, the same cards as the Collection page) under "Find your room. *Then your wall.*" with "View all N paintings →". It replaced the small "Browse by room" text links.
- **Art rooms:** room covers with the text on the photo over a dark ink scrim (bottom gradient, ink at .78 → 0) in paper colour: caps label, serif name, italic "N paintings" and "Enter →". No sub or description on the cards; those show inside each room (user, 2026-11-19, overriding the paper-fade-only gradient rule for these covers) in a wrapping grid (auto-fill, min 300px; 260px on mobile), so every room shows as more are added (user, 2026-11-19, replacing the horizontal scroll row with arrows). Selecting a room opens its grid.
- **Exhibit:** one work at a time, centred, arrows either side, colour-dot navigation. Shows a 2–3 line note, specs and price.
- **Piece page:** left, the viewer (5 views + 3D turn + studio film); right, title, price, specs, "What it holds", swatches and actions.
- **Enquire:** a paper-deep band. A personal promise on the left, the underline form on the right. On send, a thank-you in the studio's voice replaces the form.
- **About:** intro, portrait, how a custom piece works, creator note and socials (process steps removed 2026-12-13).
- **Footer:** wordmark, socials in caps, credit line with © year.

### 5. Presenting the artwork
- **Canvas shapes:** Portrait 4:5, radius 2px · Square 1:1, radius 2px · Round: circle · Arch 20:27 with a half-round top (`50% 50% 2px 2px / 37% 37% 2px 2px`) · Landscape 4:3, radius 2px.
- **Hang it, don't box it:** works sit straight on paper with a soft warm shadow falling away from the light. No frames, borders or mats. Shadow: `0 1px 2px rgba(60,40,20,.12), {dx}px {dy}px 36px -10px rgba(70,48,28,.32)`. Hover shadow: `0 24px 40px -24px rgba(70,50,30,.4)`.
- **Five views per piece, always:** Front, Raking light, Close-up, In a room, Side angle. Plus a 3D turn (drag) and a studio film.
- **Keep shadows soft:** relief should read as soft texture, not grime. If a pastel turns grey, raise the light and lower the relief.
  - Default: light elevation 38–40°, relief 3–4.5
  - Raking (detail views only): elevation 12–20°, relief ≤ 5
  - Never: elevation < 25° with relief > 6

### 6. Layout & spacing
- **Spacing scale:** 4 / 8 / 12 / 16 / 22 / 28 / 40 / 64 / 96 px.
- **Gutters:** clamp(20px, 4vw, 56px) (the site uses 16px minimum so phones get a 16px gutter).
- **Section rhythm:** 90–120px vertical padding. Alternate paper and paper-deep; never two deep sections in a row.
- **Widths:** reading text ≤ 560px; comparisons and rows ≤ 1080–1320px; heroes and covers may go full-bleed.
- **Alignment:** gallery moments (featured, exhibit, captions) centred; reading text and forms left-aligned.
- **Grids:** auto-fit minmax(220–340px, 1fr), wrapping freely. Bottom-align artworks of different shapes.
- **Density:** one idea per section. Remove an element rather than shrink it.

### 7. Motion & interaction
- **Raking light:** on landing heroes the light follows the cursor, eased at 0.12 per frame; after 2.5s idle it drifts in a slow circle; it can be switched off (the site also disables it under `prefers-reduced-motion`).
- **Parallax:** artworks drift up to 28px against the cursor, deeper pieces move more. Never on text.
- **Hover:** cards lift 6px with a longer shadow (0.3s ease). Links go from ink to rose-ink.
- **Transitions:** fades and slides only, 0.3–0.6s. No bounces, spins or UI zooms.
- **3D & film:** 3D is drag-to-turn, no autoplay. Films are muted and loop, with visible play/pause.
- **Paper grain:** optional fixed noise overlay at ~32% opacity, multiply blend.

### 8. Voice & tone
Write the way the artist would talk to a friend in the studio: warm, specific about materials, never salesy.

| Where | Do | Don't |
|---|---|---|
| Artwork note | "Six petals, each pressed with the flat of the knife so each one stands at its own height." | "Stunning floral wall art that elevates any space!" |
| CTA | "Enquire about this piece" | "Buy now · Limited stock!" |
| Empty state | "Nothing matches yet. Try a softer search, or write in about a commission." | "0 results found." |
| Confirmation | "Your note is in. A reply will reach you within a day." | "Form submitted successfully." |

### 9. Terminology

| Say | Not | Meaning |
|---|---|---|
| Piece / painting / art | Product, item, work (user, 2026-11-19: say "painting" or "art", not "work") | A single original artwork |
| Art room | Category, collection page | Curated group of works shown as a room cover |
| Exhibit | Slider, carousel | Viewing a room's works one at a time |
| Enquire | Add to cart, buy now | The single path to purchase or commission |
| Save for later | Wishlist, favourite | Bookmark a piece |
| One of one | Limited edition, exclusive | Never reproduced or printed |
| Texture paste | Plaster, putty, clay | Modelling paste spread and sculpted with a knife |
| Relief | 3D effect, thickness | Surface height, always in mm at the tallest point |
| Palette knife | Tool, spatula | Main tool; trowel/putty knife when specific |
| Sgraffito | Scratch effect | Scratching back into a layer to reveal the one below |
| Raking light | Side lighting | Low-angle light that shows relief |
| Commission | Custom order | New piece made to a buyer's size or palette |
| Studio film | Video, reel | Footage of the artist turning/handling the piece |
| What it holds | Description, meaning | The artist's note on what a piece signifies |

### 10. Naming & formatting

| Item | Rule | Example |
|---|---|---|
| Artwork titles | 2–3 words; place, time or feeling + material/colour. Series use "No." | Morning Plaster · Low Tide · Petal Study No. 4 |
| Art rooms | "The ___ Room" or one evocative noun. Signature Pop Colours is the fixed exception | The Bloom Room · The Clay Room · The Grove |
| Pigment names | One lower-case word from food, earth or flowers; spaced caps on swatches | pistachio · clay · bubblegum |
| Dimensions | W × H in cm with a true ×; round works as diameter | 90 × 120 cm · 70 cm diameter |
| Relief | Millimetres at the highest point | 7 mm at the highest ridge |
| Price | ₹, thin space, Indian grouping, no decimals; "On enquiry" if unpriced | ₹ 84,000 |
| Credit line | Artist, year, size in italic serif | Cozy Texture Art, 2026 · 90 × 120 cm |
| Counters | Two digits with slash, caps | 03 / 10 · Room 01 |
| Section labels | 2–4 words, sentence-like, spaced caps | Featured pieces · How a piece is made |

### 11. Never
Product grids for the catalogue · primary colours · pure black/white · rounded-rectangle buttons · emoji · stock-photo banners · discount badges · exclamation marks · a third typeface · text centred over artwork (except hero C) · harsh, grey texture shadows.

### Tokens (from tokens.json)

```json
{
  "space": [4, 8, 12, 16, 22, 28, 40, 64, 96],
  "layout": { "gutter": "clamp(20px,4vw,56px)", "sectionPadding": "90px-120px", "readingMax": "560px", "rowMax": "1320px" },
  "radius": { "button": "0", "chip": "999px", "canvas": "2px", "circle": "50%", "arch": "50% 50% 2px 2px / 37% 37% 2px 2px" },
  "shadow": { "artwork": "0 1px 2px rgba(60,40,20,.12), 0 14px 36px -10px rgba(70,48,28,.32)", "hover": "0 24px 40px -24px rgba(70,50,30,.4)" },
  "border": { "sectionRule": "1.5px solid #2B2622", "divider": "1px dotted rgba(43,38,34,.35)", "input": "1px solid #2B2622 (bottom only)" },
  "motion": { "lightEase": 0.12, "idleDriftAfterMs": 2500, "parallaxMaxPx": 28, "hoverLiftPx": 6, "duration": "0.3s-0.6s", "easing": "ease" },
  "texture": { "defaultElevationDeg": "38-40", "defaultRelief": "3-4.5", "rakingElevationDeg": "12-20", "rakingReliefMax": 5, "neverBelowElevation": 25, "neverAboveRelief": 6 },
  "artworkShapes": { "portrait": "4:5", "square": "1:1", "round": "1:1 circle", "arch": "20:27 half-round top", "landscape": "4:3" },
  "views": ["Front", "Raking light", "Close-up", "In a room", "Side angle", "3D turn", "Studio film"]
}
```

- **Sale and free magnet** (user, 2026-12-01): `window.SALE` in `data/artworks.js` (`name`, `off` percent, `start`/`end` in India time, `freeMagnetOver`). Between the dates every price shows `off`% less with the full price struck through, a sale bar with a countdown sits above the menu, and `api/create-order` charges the same rounded sale price (`salePrice` in `api/_razorpay.js` must match `priceNow` in index.html). Orders whose sale total reaches `freeMagnetOver` pick one free Christmas magnet in the delivery form (or "Surprise me"); it is saved in the order notes (`gift`, `sale_off`) and shown in both emails. After `end` the site goes back to normal prices by itself; set `off: 0` to stop early. A room can carry `saleSub` to swap its subtitle during the sale. The offer is meant to be loud (user, 2026-12-01: "very subtle" was not enough): berry-red sticky sale bar above the menu, a big red banner with a live countdown on the home, collection, gift and cart pages (`saleBanner`), red sale prices with a "30% off" tag on every card, a "you save" box on painting pages and above the Pay button, and a progress bar to the free magnet in the cart. Free magnet threshold: ₹ 2,499. Went live 2026-12-01 (about 4:30 pm IST) with the ad launch; ends 2026-12-04 23:59 IST. The banner's "ends" date is read from `SALE.end`. On phones (`m`, under 720 px wide) the collection pages skip the big sale block and the "Find the one for your wall" heading: a search + Filters row, a count row, then the room name and paintings, so art shows on the first screen (2026-12-02, from PostHog: ad visitors landing on rooms barely scrolled). The first four grid images load eagerly. Grid sizes (user, 2026-12-04, "too small"): each card's painting is `max(70%, 100% × (width ÷ widest on the page)^0.25)` (made bigger again the same day: "bigger still") of the column, so bigger canvases still read bigger without small ones becoming thumbnails; desktop columns are at least 280 px (3 across at 1280 px).
