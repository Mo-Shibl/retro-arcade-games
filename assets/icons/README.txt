PIXEL ARCADE ICONS
==================
All icons are drawn on a pixel grid (1 SVG unit = 1 pixel, shape-rendering: crispEdges).
Default size is 4x the grid; resize freely with CSS (use multiples of the grid for the sharpest result).

USING THEM
  <img src="icons/btn-play.svg" alt="Start game">           -> works, default colors
  Inline the <svg> in your HTML                              -> CSS can recolor it

CSS VARIABLES (inline SVG only)
  --px-outline      outline / line color        (#1B1B2F)
  --px-glyph        white glyph / arrow fill    (#FFFFFF)
  --px-fill         main color of the icon
  --px-fill-light   highlight
  --px-fill-dark    shade
  --px-track        empty part of stats bars    (#EDEDF5)
  --progress        stats bar fill, 0 to 1      (e.g. style="--progress:.4")

Example:
  .player-2-bar { --px-fill:#3B5BDB; --px-fill-light:#7C93F5; --px-fill-dark:#2540A8; --progress:.3; }

Tip: add  image-rendering: pixelated;  to <img> icons that you scale up.
