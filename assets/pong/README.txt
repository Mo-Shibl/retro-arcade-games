PONG PIXEL ASSETS
field-frame      192x108 (16:9) top and bottom walls only (sides open); color: --px-glyph (white)
net / net-tile   center dashed line (4x108) / 4x8 tile for background-repeat: repeat-y
wall-h-tile, wall-v-tile   8x3 / 3x8 tiles to build walls for other field sizes
paddle           4x24 (+1px outline = 6x26): white; paddle-p1 green, paddle-p2 blue. Recolor: --px-fill / -light / -dark
ball             8x8 (+outline = 10x10), white
digit-0..9       5x7 pixel font for the score; color: --px-fill
btn-pause-label / btn-resume-label   teal pill buttons with text baked in as pixels
thumb-pong       24x24 thumbnail for the game list (--px-p1, --px-p2, --px-screen, --px-glyph)
Colors are CSS variables on inline SVG only (as <img> they show defaults).
Use sizes in multiples of the grid for the sharpest pixels; image-rendering: pixelated on scaled <img>.
