// Scoring and word validation for WORDFALL.
import { POINTS } from './letters.js';
import { WORDS } from './words.js';
import { MIN_WORD } from './board.js';

/** Length bonus: longer words pay extra on top of their letter points. */
export function lengthBonus(len) {
  if (len <= 3) return 0;
  if (len === 4) return 2;
  if (len === 5) return 5;
  if (len === 6) return 9;
  if (len === 7) return 14;
  if (len === 8) return 20;
  return 27;
}

/** Points for `word` at the given combo multiplier (before the multiplier). */
export function basePoints(word) {
  let sum = 0;
  for (const ch of word.toUpperCase()) sum += POINTS[ch] ?? 1;
  return sum + lengthBonus(word.length);
}

/** Combo multiplier: x1, x2, x3, then capped at x4. */
export function comboMultiplier(combo) {
  return Math.min(4, Math.max(1, combo));
}

/**
 * Check a traced word. Returns { ok, reason, points } where points is the
 * base score before the combo multiplier (0 when the word is rejected).
 */
export function validateWord(word, combo) {
  if (word.length < MIN_WORD) {
    return { ok: false, reason: `Too short — words need ${MIN_WORD}+ letters`, points: 0 };
  }
  if (!WORDS.has(word)) {
    return { ok: false, reason: `"${word.toUpperCase()}" is not in the word list`, points: 0 };
  }
  return { ok: true, reason: '', points: basePoints(word) * comboMultiplier(combo) };
}
