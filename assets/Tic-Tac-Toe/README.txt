TIC-TAC-TOE PIXEL ASSETS
mark-x / mark-o      16x16, green X (player 1) / blue O (player 2); recolor with --px-fill, --px-fill-light, --px-fill-dark
cell / cell-hover    16x16 tiles; empty tile color: --px-track. Hover tile is gold.
board                46x46 hash grid (3 cells of 14px + 2px lines); lines: --px-line, --px-line-dark
win-line-*           gold strike lines, sized to the 46px board (horizontal, vertical, diagonal-down, diagonal-up)
icon-draw            round gold "=" badge for a tie
thumb-tictactoe      24x24 thumbnail for the game list; colors: --px-x, --px-o
Colors are CSS variables on inline SVG only (as <img> they show defaults). Add image-rendering: pixelated for scaled <img>.
