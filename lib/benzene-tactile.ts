// Benzene drawn on 5 x 4 six-dot cells: 20 cells, the firmware's full cell index range (0-19).
// A demo tactile picture, not a standard Braille chemistry notation.
export const PICTURE_COLUMNS = 5;
const PICTURE = [
  '....##....',
  '...#..#...',
  '.##....##.',
  '#........#',
  '#...##...#',
  '#..#..#..#',
  '#..#..#..#',
  '#...##...#',
  '#........#',
  '.##....##.',
  '...#..#...',
  '....##....',
];

/** Raised dots for each cell, left to right then top to bottom. */
export const PICTURE_CELLS = Array.from({ length: 20 }, (_, index) => {
  const top = Math.floor(index / PICTURE_COLUMNS) * 3, left = (index % PICTURE_COLUMNS) * 2;
  return [1, 2, 3, 4, 5, 6].filter(dot => PICTURE[top + ((dot - 1) % 3)][left + (dot > 3 ? 1 : 0)] === '#');
});

/** Cell holding each carbon's corner, C1 to C6, placed as in the on-screen ring. */
export const ATOM_CELLS = [9, 14, 17, 10, 5, 2];
/** Outline cells, clockwise from carbon 1. */
export const RING_PATH = [9, 14, 19, 18, 17, 16, 15, 10, 5, 0, 1, 2, 3, 4];

export function describeCell(index: number) {
  const atom = ATOM_CELLS.indexOf(index) + 1;
  if (atom) return `carbon ${atom}`;
  const step = RING_PATH.indexOf(index);
  if (step < 0) return 'inner ring, shared electrons';
  let before = step;
  while (!ATOM_CELLS.includes(RING_PATH[before])) before--;
  const from = ATOM_CELLS.indexOf(RING_PATH[before]) + 1;
  return `bond between carbon ${from} and carbon ${(from % 6) + 1}`;
}
