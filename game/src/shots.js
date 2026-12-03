// Deterministic screenshot scenes behind ?shot=start|play|cascade|end.
// Each scene plays the real game forward from a fixed seed, so the same URL
// always renders the same frame: the cover shows the how-to screen, the
// play scene a word mid-trace, the cascade scene the moment a scored word
// pops and fresh letters rain in, and the end scene the results screen.
import { Game } from './game.js';

export function applyShot(game, renderer, els, shot) {
  if (shot === 'start') {
    renderer.showScreen('title');
    return;
  }
  if (shot === 'play') {
    game.start();
    game.score = 120;
    game.wordsFound = [
      { word: 'rain', points: 14 },
      { word: 'game', points: 18 },
      { word: 'word', points: 22 },
    ];
    game.bestWord = { word: 'word', points: 22 };
    game.longestWord = { word: 'word', points: 22 };
    renderer.renderBoard();
    renderer.renderHud();
    renderer.renderFound();
    const hint = game.findWord();
    if (hint) {
      game.hintsLeft = 3; // the scene's hint is free: it only stages the shot
      renderer.renderPath(hint.path);
      renderer.renderPreview(hint.word, true);
    }
    renderer.showScreen('play');
    return;
  }
  if (shot === 'cascade') {
    game.start();
    game.score = 246;
    game.wordsFound = [
      { word: 'rain', points: 14 },
      { word: 'fall', points: 21 },
      { word: 'cascade', points: 26 },
    ];
    game.bestWord = { word: 'cascade', points: 26 };
    game.longestWord = { word: 'cascade', points: 26 };
    const hint = game.findWord();
    if (hint) {
      game.hintsLeft = 3;
      const fell = game.board.popAndRefill(hint.path);
      game.score += 26;
      renderer.renderBoard(fell);
      renderer.floatScore(26, hint.path);
    } else {
      renderer.renderBoard();
    }
    renderer.renderHud();
    renderer.renderFound();
    renderer.renderPreview('cascade', true);
    renderer.showScreen('play');
    return;
  }
  if (shot === 'end') {
    game.start();
    game.score = 742;
    game.wordsFound = [
      { word: 'rain', points: 14 },
      { word: 'game', points: 18 },
      { word: 'word', points: 22 },
      { word: 'fall', points: 21 },
      { word: 'cascade', points: 34 },
      { word: 'letter', points: 41 },
    ];
    game.bestWord = { word: 'letter', points: 41 };
    game.longestWord = { word: 'cascade', points: 34 };
    game.maxCombo = 3;
    game.end();
    renderer.renderBoard();
    renderer.renderEnd(game.stats());
    return;
  }
}
