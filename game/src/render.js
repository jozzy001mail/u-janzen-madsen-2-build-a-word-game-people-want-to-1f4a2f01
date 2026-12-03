// Renders WORDFALL into the DOM: the grid, the HUD, the live word preview,
// the found-words list, and the title / game-over overlays. All feedback a
// player gets — valid pops, invalid shakes, combo meter, score popups —
// lives here, so the game logic in game.js stays DOM-free and testable.
import { COLS, ROWS, indexOf } from './board.js';
import { TARGET_SCORE, ROUND_SECONDS } from './game.js';
import { basePoints } from './scoring.js';
import { POINTS } from './letters.js';

export class Renderer {
  constructor(game, els) {
    this.game = game;
    this.els = els; // named DOM nodes, collected by main.js
    this.tileEls = [];
    this.buildGrid();
  }

  buildGrid() {
    const grid = this.els.grid;
    grid.innerHTML = '';
    this.tileEls = [];
    for (let i = 0; i < COLS * ROWS; i += 1) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.index = String(i);
      const letter = document.createElement('span');
      letter.className = 'tile-letter';
      tile.appendChild(letter);
      const points = document.createElement('span');
      points.className = 'tile-points';
      tile.appendChild(points);
      grid.appendChild(tile);
      this.tileEls.push(tile);
    }
  }

  renderBoard(fell) {
    const board = this.game.board;
    for (let i = 0; i < this.tileEls.length; i += 1) {
      const tile = this.tileEls[i];
      const letter = board.letterAt(i);
      tile.querySelector('.tile-letter').textContent = letter;
      tile.querySelector('.tile-points').textContent = String(POINTS[letter]);
      tile.classList.remove('selected', 'hinted', 'falling', 'popping');
    }
    if (fell) {
      for (const { index, fromRow } of fell) {
        const tile = this.tileEls[index];
        const row = Math.floor(index / COLS);
        const distance = row - fromRow;
        if (distance > 0) {
          tile.style.setProperty('--fall', `${distance * 62}px`);
          tile.classList.add('falling');
        }
      }
    }
  }

  /** Highlight the tiles of the path being traced right now. */
  renderPath(path) {
    for (const tile of this.tileEls) tile.classList.remove('selected');
    for (const i of path) this.tileEls[i].classList.add('selected');
  }

  renderPreview(word, valid) {
    const preview = this.els.preview;
    if (!word) {
      preview.textContent = 'Trace letters to spell a word…';
      preview.className = 'preview idle';
      return;
    }
    const points = basePoints(word);
    preview.textContent = `${word.toUpperCase()} · ${points} pts${valid ? ' ✓' : ''}`;
    preview.className = `preview ${valid ? 'good' : 'live'}`;
  }

  renderHud() {
    const game = this.game;
    this.els.score.textContent = String(game.score);
    this.els.targetFill.style.width = `${Math.min(100, (game.score / TARGET_SCORE) * 100)}%`;
    this.els.targetLabel.textContent = `${game.score} / ${TARGET_SCORE} target`;
    const seconds = Math.max(0, Math.ceil(game.timeLeftMs / 1000));
    this.els.timer.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    this.els.timer.classList.toggle('low', seconds <= 30);
    const combo = game.combo > 1 && Date.now() <= game.comboDeadline ? game.combo - 1 : 0;
    this.els.combo.textContent = combo > 0 ? `🔥 Combo x${combo + 1}` : '';
    this.els.comboFill.style.width =
      combo > 0
        ? `${Math.max(0, ((game.comboDeadline - Date.now()) / 8000) * 100)}%`
        : '0%';
    this.els.hintBtn.textContent = `💡 Hint (${game.hintsLeft})`;
    this.els.hintBtn.disabled = game.hintsLeft <= 0 || game.state !== 'playing';
    this.els.shuffleBtn.textContent = `🔀 Shuffle (${game.shufflesLeft})`;
    this.els.shuffleBtn.disabled = game.shufflesLeft <= 0 || game.state !== 'playing';
  }

  renderFound() {
    const list = this.els.foundList;
    list.innerHTML = '';
    const words = this.game.wordsFound.slice(-8).reverse();
    if (words.length === 0) {
      list.innerHTML = '<li class="empty">No words yet — trace your first!</li>';
      return;
    }
    for (const { word, points } of words) {
      const li = document.createElement('li');
      li.innerHTML = `<span class="found-word">${word.toUpperCase()}</span><span class="found-points">+${points}</span>`;
      list.appendChild(li);
    }
  }

  /** A floating "+N" over the board when a word scores. */
  floatScore(points, path) {
    if (!path || path.length === 0) return;
    const last = this.tileEls[path[path.length - 1]];
    const popup = document.createElement('div');
    popup.className = 'score-pop';
    popup.textContent = `+${points}`;
    popup.style.left = `${last.offsetLeft + 20}px`;
    popup.style.top = `${last.offsetTop}px`;
    this.els.boardWrap.appendChild(popup);
    setTimeout(() => popup.remove(), 1100);
  }

  flashInvalid(reason) {
    const preview = this.els.preview;
    preview.textContent = reason;
    preview.className = 'preview bad';
    this.els.grid.classList.add('shake');
    setTimeout(() => this.els.grid.classList.remove('shake'), 450);
  }

  showHint(path) {
    if (!path) {
      this.flashInvalid('No word found — try Shuffle!');
      return;
    }
    for (const i of path) this.tileEls[i].classList.add('hinted');
    setTimeout(() => {
      for (const i of path) this.tileEls[i].classList.remove('hinted');
    }, 2200);
  }

  showScreen(name) {
    for (const [key, el] of Object.entries(this.els.screens)) {
      el.classList.toggle('hidden', key !== name);
    }
  }

  renderEnd(stats) {
    this.els.finalScore.textContent = String(stats.score);
    this.els.finalWords.textContent = String(stats.words);
    this.els.finalBest.textContent = stats.bestWord
      ? `${stats.bestWord.word.toUpperCase()} (+${stats.bestWord.points})`
      : '—';
    this.els.finalLongest.textContent = stats.longestWord
      ? stats.longestWord.word.toUpperCase()
      : '—';
    this.els.finalCombo.textContent = `x${stats.maxCombo}`;
    this.els.stars.textContent = '★'.repeat(stats.stars) + '☆'.repeat(3 - stats.stars);
    this.els.endTitle.textContent =
      stats.score >= TARGET_SCORE ? '🎉 Target smashed!' : '⏰ Time’s up!';
    this.els.endLine.textContent =
      stats.score >= TARGET_SCORE
        ? `You beat the ${TARGET_SCORE}-point target with ${stats.score} points.`
        : `You scored ${stats.score} of the ${TARGET_SCORE}-point target — one more round?`;
    this.showScreen('over');
  }
}
