// The letter grid: state, tracing rules and the rain-down refill.
// A tile is { letter, id }; the board is a flat array, row-major, 6 wide.
// Tracing is king-move adjacency (8 directions), one tile per word at most.
import { dealLetters } from './letters.js';

export const COLS = 6;
export const ROWS = 6;
export const MIN_WORD = 3;

export function indexOf(col, row) {
  return row * COLS + col;
}
export function colOf(index) {
  return index % COLS;
}
export function rowOf(index) {
  return Math.floor(index / COLS);
}

/** True when tile `b` touches tile `a` (king move) and is a different tile. */
export function isAdjacent(a, b) {
  if (a === b) return false;
  return (
    Math.abs(colOf(a) - colOf(b)) <= 1 && Math.abs(rowOf(a) - rowOf(b)) <= 1
  );
}

export class Board {
  constructor(rand) {
    this.rand = rand;
    this.tiles = dealLetters(COLS * ROWS, rand).map((letter, i) => ({
      letter,
      id: i,
    }));
    this.nextId = COLS * ROWS;
  }

  letterAt(index) {
    return this.tiles[index].letter;
  }

  /** The word spelled by a path of tile indexes, as a lowercase string. */
  wordOf(path) {
    return path.map((i) => this.tiles[i].letter).join('').toLowerCase();
  }

  /**
   * Remove the tiles of `path`, let the tiles above fall, and rain fresh
   * letters in from the top. Returns the list of tiles that fell, as
   * { index, fromRow } pairs, so the renderer can animate the drop.
   */
  popAndRefill(path) {
    const gone = new Set(path);
    const fell = [];
    for (let col = 0; col < COLS; col += 1) {
      let write = ROWS - 1;
      for (let row = ROWS - 1; row >= 0; row -= 1) {
        const index = indexOf(col, row);
        if (!gone.has(index)) {
          if (write !== row) {
            this.tiles[indexOf(col, write)] = this.tiles[index];
            fell.push({ index: indexOf(col, write), fromRow: row });
          }
          write -= 1;
        }
      }
      for (let row = write; row >= 0; row -= 1) {
        this.tiles[indexOf(col, row)] = {
          letter: dealLetters(1, this.rand)[0],
          id: this.nextId,
        };
        this.nextId += 1;
        fell.push({ index: indexOf(col, row), fromRow: row - (write + 1) });
      }
    }
    return fell;
  }

  /** Re-deal every tile (the Shuffle button). */
  shuffle() {
    const letters = dealLetters(COLS * ROWS, this.rand);
    this.tiles = letters.map((letter, i) => ({ letter, id: this.nextId + i }));
    this.nextId += COLS * ROWS;
  }

  /** All indexes holding `letter` (used by keyboard typing to find a path). */
  indexesOf(letter) {
    const out = [];
    for (let i = 0; i < this.tiles.length; i += 1) {
      if (this.tiles[i].letter === letter) out.push(i);
    }
    return out;
  }
}
