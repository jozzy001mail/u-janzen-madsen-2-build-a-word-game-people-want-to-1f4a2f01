// Letter drawing and values for WORDFALL.
// A seeded RNG (mulberry32) so a ?seed= URL always deals the same board,
// which is what the screenshot scenes rely on. Letters come from a weighted
// bag shaped like English, with enough vowels that a board stays playable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Scrabble-style point values: rare letters pay more.
export const POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// How often each letter appears in the bag (rough English frequency).
const BAG =
  'EEEEEEEEEEEE' +
  'AAAAAAAAA' +
  'IIIIIIIII' +
  'OOOOOOOO' +
  'NNNNNN' +
  'RRRRRR' +
  'TTTTTT' +
  'LLLL' +
  'SSSS' +
  'UUUU' +
  'DDDD' +
  'GGGG' +
  'BB' + 'CC' + 'MM' + 'PP' +
  'FF' + 'HH' + 'VV' + 'WW' + 'YY' +
  'K' + 'J' + 'X' + 'Q' + 'Z';

const VOWELS = 'AEIOU';

/** Draw one letter from the bag using `rand` (a function returning [0,1)). */
export function drawLetter(rand) {
  return BAG[Math.floor(rand() * BAG.length)];
}

/**
 * Deal a fresh board's letters: `count` tiles, with at least one vowel in
 * every three tiles so the board never strands the player with consonants.
 */
export function dealLetters(count, rand) {
  const letters = [];
  for (let i = 0; i < count; i += 1) {
    if (i % 3 === 2) letters.push(VOWELS[Math.floor(rand() * VOWELS.length)]);
    else letters.push(drawLetter(rand));
  }
  return letters;
}
