export const SIZE = 8;
const SHAPES = ["1", "11", "1/1", "111", "1/1/1", "1111", "1/1/1/1", "11/11", "10/11", "01/11", "11/10", "11/01", "111/010", "111/100", "111/001", "111/111/111", "110/011", "011/110"].map((s) =>
  s.split("/").flatMap((row, y) => [...row].flatMap((c, x) => (c === "1" ? [[x, y]] : []))),
);

export const createBoard = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
export const pickPiece = (random = Math.random) => ({
  cells: SHAPES[Math.floor(random() * SHAPES.length)],
  color: 1 + Math.floor(random() * 5),
});
export const fits = (board, cells, x, y) => cells.every(([a, b]) => board[y + b]?.[x + a] === 0);
export const canPlace = (board, cells) => board.some((row, y) => row.some((_, x) => fits(board, cells, x, y)));

/** Places the piece and clears full rows and columns. Returns the points and the cleared cells. */
export function place(board, piece, x, y) {
  for (const [a, b] of piece.cells) board[y + b][x + a] = piece.color;
  const rows = board.flatMap((row, i) => (row.every(Boolean) ? [i] : []));
  const columns = board[0].flatMap((_, i) => (board.every((row) => row[i]) ? [i] : []));
  const cleared = [];
  board.forEach((row, r) => row.forEach((color, c) => {
    if (rows.includes(r) || columns.includes(c)) { cleared.push([c, r, color]); }
  }));
  for (const [c, r] of cleared) board[r][c] = 0;
  const lines = rows.length + columns.length;
  return { points: piece.cells.length + lines * lines * 10, cleared, lines };
}
