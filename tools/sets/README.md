# Set photos

`images/sets/<set>.jpg` shows a set's paintings hung together in a room. Each one is made from a room photo already on
the site: the painting in it is painted out with a smooth wall fill, then the set's front photos are placed with a soft
shadow, and the result is cropped to 1200 × 900.

    swiftc -O tools/sets/compose.swift -o /tmp/compose
    /tmp/compose tools/sets/sage.json      # run from the project folder

In a recipe, `patches` are the wall areas to fill (pixels in the room photo, 1600 × 1200), `art` places each front photo
(keep paintings at the same pixels per cm so sizes read true), `crop` is x, y, width, height. Then add the photo to the
set in `window.SETS` (data/artworks.js).
