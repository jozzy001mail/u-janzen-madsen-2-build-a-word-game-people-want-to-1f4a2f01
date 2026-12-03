// WORDFALL's round: timer, combos, hints, shuffle and the score.
// One round lasts 3 minutes; the target is 600 points (1 star at 300,
// 2 stars at 600, 3 stars at 1000). A combo grows when valid words land
// within 8 seconds of each other and multiplies every word's points.
import { Board, MIN_WORD, isAdjacent } from './board.js';
import { WORDS, MAX_WORD_LEN } from './words.js';
import { validateWord } from './scoring.js';
import { mulberry32 } from './letters.js';

export const ROUND_SECONDS = 180;
export const TARGET_SCORE = 600;
export const COMBO_WINDOW_MS = 8000;
export const STAR_LINES = [300, 600, 1000];

// Every prefix of every dictionary word, for pruning the hint search.
let PREFIXES = null;
function prefixes() {
  if (PREFIXES) return PREFIXES;
  PREFIXES = new Set();
  for (const word of WORDS) {
    for (let i = 1; i < word.length; i += 1) PREFIXES.add(word.slice(0, i));
  }
  return PREFIXES;
}

export class Game {
  constructor(seed) {
    this.seed = seed ?? Math.floor(Math.random() * 1000000);
    this.rand = mulberry32(this.seed);
    this.board = new Board(this.rand);
    this.state = 'title'; // title | playing | over
    this.score = 0;
    this.combo = 1;
    this.comboDeadline = 0;
    this.timeLeftMs = ROUND_SECONDS * 1000;
    this.startedAt = 0;
    this.wordsFound = []; // { word, points } newest last
    this.bestWord = null;
    this.longestWord = null;
    this.maxCombo = 1;
    this.hintsLeft = 3;
    this.shufflesLeft = 3;
    this.onEvent = null; // (event, data) => void, wired by main.js
  }

  emit(event, data) {
    if (this.onEvent) this.onEvent(event, data);
  }

  start() {
    this.state = 'playing';
    this.startedAt = Date.now();
    this.timeLeftMs = ROUND_SECONDS * 1000;
    this.emit('start', null);
  }

  /** Milliseconds left on the clock, updated by tick(). */
  tick() {
    if (this.state !== 'playing') return;
    this.timeLeftMs = ROUND_SECONDS * 1000 - (Date.now() - this.startedAt);
    if (this.timeLeftMs <= 0) {
      this.timeLeftMs = 0;
      this.end();
      return;
    }
    if (this.combo > 1 && Date.now() > this.comboDeadline) {
      this.combo = 1;
      this.emit('comboEnd', null);
    }
    this.emit('tick', null);
  }

  end() {
    this.state = 'over';
    this.emit('over', this.stats());
  }

  stats() {
    return {
      score: this.score,
      words: this.wordsFound.length,
      bestWord: this.bestWord,
      longestWord: this.longestWord,
      maxCombo: this.maxCombo,
      stars: STAR_LINES.filter((line) => this.score >= line).length,
      target: TARGET_SCORE,
    };
  }

  /** Submit a traced path of tile indexes. Returns the validation result. */
  submitPath(path) {
    if (this.state !== 'playing' || path.length === 0) {
      return { ok: false, reason: '', points: 0 };
    }
    const word = this.board.wordOf(path);
    const now = Date.now();
    const combo = now <= this.comboDeadline ? this.combo : 1;
    const result = validateWord(word, combo);
    if (!result.ok) {
      this.emit('invalid', { word, reason: result.reason });
      return result;
    }
    // Combo grows when words land inside the window, and the window restarts.
    // `combo` is the multiplier this word scored at; the next word scores higher.
    if (combo > this.maxCombo) this.maxCombo = combo;
    this.combo = combo + 1;
    this.comboDeadline = now + COMBO_WINDOW_MS;
    this.score += result.points;
    const found = { word, points: result.points };
    this.wordsFound.push(found);
    if (!this.bestWord || found.points > this.bestWord.points) this.bestWord = found;
    if (!this.longestWord || word.length > this.longestWord.word.length) {
      this.longestWord = found;
    }
    const fell = this.board.popAndRefill(path);
    this.emit('valid', { ...found, combo: this.combo - 1, fell, path });
    return { ...result, fell };
  }

  /** Find one valid word on the current board (the Hint button). */
  findWord() {
    if (this.state !== 'playing' || this.hintsLeft <= 0) return null;
    this.hintsLeft -= 1;
    const pref = prefixes();
    const board = this.board;
    let best = null;
    const dfs = (index, path, word) => {
      if (word.length >= MIN_WORD && WORDS.has(word)) {
        if (!best || word.length > best.word.length) best = { word, path: [...path] };
      }
      if (word.length >= MAX_WORD_LEN) return;
      if (!pref.has(word) && word.length >= 2) return;
      for (let i = 0; i < 36; i += 1) {
        if (path.includes(i) || !isAdjacent(index, i)) continue;
        path.push(i);
        dfs(i, path, word + board.letterAt(i).toLowerCase());
        path.pop();
      }
    };
    for (let i = 0; i < 36; i += 1) {
      dfs(i, [i], board.letterAt(i).toLowerCase());
      if (best && best.word.length >= 5) break;
    }
    this.emit('hint', best);
    return best;
  }

  /** Find a path spelling `word` on the board, for keyboard typing. */
  findPathForWord(word) {
    const upper = word.toUpperCase();
    const board = this.board;
    const dfs = (index, depth, path) => {
      if (depth === upper.length) return [...path];
      for (let i = 0; i < 36; i += 1) {
        if (path.includes(i)) continue;
        if (depth > 0 && !isAdjacent(index, i)) continue;
        if (board.letterAt(i) !== upper[depth]) continue;
        path.push(i);
        const found = dfs(i, depth + 1, path);
        if (found) return found;
        path.pop();
      }
      return null;
    };
    for (const start of board.indexesOf(upper[0])) {
      const found = dfs(start, 1, [start]);
      if (found) return found;
    }
    return null;
  }

  shuffle() {
    if (this.state !== 'playing' || this.shufflesLeft <= 0) return false;
    this.shufflesLeft -= 1;
    this.board.shuffle();
    this.emit('shuffle', null);
    return true;
  }
}
