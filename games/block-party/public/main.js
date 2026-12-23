import { CORAL, MINT, SKY, SUN, box, run, sound } from "./kit.js";
import { SIZE, canPlace, createBoard, fits, pickPiece, place } from "./logic.js";

const COLORS = [null, CORAL, SUN, MINT, SKY, "#e94f7c"];
const CELL = 40;
let board, tray, drag, wide;

const slot = (i) => (wide ? { x: 420, y: 12 + i * 110 } : { x: 4 + i * 110, y: 340 });
const span = (cells, axis) => Math.max(...cells.map((c) => c[axis])) + 1;
const origin = () => ({ x: wide ? 40 : 4, y: 4 });

function tile(ctx, x, y, size, color) {
  box(ctx, x + 1, y + 1, size - 2, size - 2, size * 0.18, color);
  box(ctx, x + size * 0.14, y + size * 0.12, size * 0.72, size * 0.14, size * 0.07, "rgb(255 255 255 / 0.35)");
}
function target() {
  const o = origin();
  return { x: Math.round((drag.x - o.x) / CELL), y: Math.round((drag.y - o.y) / CELL) };
}
/** Keeps the held piece above the finger, so it stays visible. */
function hold(x, y) {
  const { cells } = tray[drag.i];
  drag.x = x - (span(cells, 0) * CELL) / 2;
  drag.y = y - span(cells, 1) * CELL - 24;
}

run({
  title: "Block Party",
  text: "Drag the blocks onto the board. Fill a row or column to clear it.",
  back: "#1b2f7a",
  size(aspect) {
    wide = aspect > 1.1;
    return wide ? { w: 540, h: 332 } : { w: 328, h: 452 };
  },
  start() {
    board = createBoard();
    tray = [0, 1, 2].map(() => pickPiece());
    drag = null;
  },
  draw(k, ctx) {
    const o = origin();
    box(ctx, o.x - 4, o.y - 4, 328, 328, 12, "#1e1738");
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const color = COLORS[board[y][x]];
      if (color) tile(ctx, o.x + x * CELL, o.y + y * CELL, CELL, color);
      else box(ctx, o.x + x * CELL + 1, o.y + y * CELL + 1, CELL - 2, CELL - 2, 6, "#2a2149");
    }
    if (drag) {
      const t = target();
      const { cells, color } = tray[drag.i];
      if (fits(board, cells, t.x, t.y)) {
        ctx.globalAlpha = 0.4;
        for (const [a, b] of cells) box(ctx, o.x + (t.x + a) * CELL + 1, o.y + (t.y + b) * CELL + 1, CELL - 2, CELL - 2, 6, COLORS[color]);
        ctx.globalAlpha = 1;
      }
    }
    tray.forEach((piece, i) => {
      const s = slot(i);
      box(ctx, s.x, s.y, 102, 102, 12, "#372c62");
      if (!piece || drag?.i === i) return;
      const size = 20;
      const x = s.x + 51 - (span(piece.cells, 0) * size) / 2;
      const y = s.y + 51 - (span(piece.cells, 1) * size) / 2;
      ctx.globalAlpha = canPlace(board, piece.cells) ? 1 : 0.35;
      for (const [a, b] of piece.cells) tile(ctx, x + a * size, y + b * size, size, COLORS[piece.color]);
      ctx.globalAlpha = 1;
    });
    if (drag) for (const [a, b] of tray[drag.i].cells) tile(ctx, drag.x + a * CELL, drag.y + b * CELL, CELL, COLORS[tray[drag.i].color]);
  },
  down(_k, x, y) {
    const i = tray.findIndex((p, n) => p && x >= slot(n).x - 4 && x <= slot(n).x + 106 && y >= slot(n).y - 4 && y <= slot(n).y + 106);
    if (i < 0) return;
    drag = { i };
    hold(x, y);
    sound("tap");
  },
  move: (_k, x, y) => drag && hold(x, y),
  up(k) {
    if (!drag) return;
    const t = target();
    const piece = tray[drag.i];
    if (fits(board, piece.cells, t.x, t.y)) {
      const result = place(board, piece, t.x, t.y);
      tray[drag.i] = null;
      k.add(result.points);
      sound(result.lines ? "great" : "tap");
      const o = origin();
      for (const [x, y, color] of result.cleared) k.burst(o.x + (x + 0.5) * CELL, o.y + (y + 0.5) * CELL, COLORS[color], 3);
      if (tray.every((p) => !p)) tray = [0, 1, 2].map(() => pickPiece());
    }
    drag = null;
    if (!tray.some((p) => p && canPlace(board, p.cells))) { sound("bad"); k.over(); }
  },
});
