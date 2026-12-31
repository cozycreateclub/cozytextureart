# Set photos

`images/sets/<set>.jpg` (1200 × 900) shows a set's paintings hung together. Made with `compose.swift` from a recipe:

    swiftc -O tools/sets/compose.swift -o /tmp/compose
    /tmp/compose tools/sets/breathing-room.json   # run from the project folder

- Use an **empty room** from `mockups/rooms/` and its `px_per_cm` (in the room's .json), so every canvas is drawn at its
  true size against the furniture: width in px = cm × px_per_cm. Hang the bottom edge about 20–30 cm above the
  furniture top, the pair centred over the furniture, with a gap of about 8–10 cm.
- `light` ("left"/"right") sets which way the shadow falls (the room's .json says where the light is).
- The front photos are trimmed 1.5% on every side, because their edges carry slivers of background or canvas side.
- `crop` (x, y, width, height in the room photo, 4:3) frames small canvases closer; `outW` is the output width.
- `patches` (painting out an existing painting) is only for rooms that already have art in them; avoid it (2026-12-27:
  the painted-out wall left marks). Ocean Waves uses the pair's own approved room photo as it is.

Then set `photo` on the set in `window.SETS` (data/artworks.js).
