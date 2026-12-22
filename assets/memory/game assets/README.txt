MEMORY PIXEL ASSETS - square cards (16 cards = 8 pairs)
card-back              32x32 card back (blue, lattice + diamond); recolor --px-fill / -light / -dark
card-front-frame       32x32 card face with a TRANSPARENT window; put your image behind it
card-front-blank       same frame with a dark window (empty / loading state)
card-selected-frame    36x36 gold frame to overlay on the selected card (extends 2px outside the card)
card-slot              32x32 dashed slot for a removed (matched) pair
icon-match             16x16 green check badge
icon-timer, icon-moves 16x16 HUD icons
thumb-memory           24x24 thumbnail for the game list
symbol-*               8 placeholder symbols (14x14), only used as stand-in images in the preview

IMAGE WINDOW: the window is the 22x22 area at x=5..26, y=5..26 of the 32x32 card,
i.e. left/top 15.625%, width/height 68.75%. Position your <img> there, behind the frame SVG:
  <div class="card"><img class="photo" src="..."><img class="frame" src="card-front-frame.svg"></div>
  .photo{position:absolute;left:15.625%;top:15.625%;width:68.75%;height:68.75%;object-fit:cover}
  .frame{position:absolute;inset:0;width:100%}
Use card sizes that are multiples of 32px (64, 96, 128) for crisp pixels.
