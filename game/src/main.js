// WORDFALL's wiring: boots the game, collects the DOM nodes, and handles
// every input — mouse/touch tracing on the grid, keyboard typing of words,
// and the buttons. A traced path submits when the pointer lifts; typing a
// word and pressing Enter finds a path for it on the board, if one exists.
import { Game } from './game.js';
import { Renderer } from './render.js';
import { Board, isAdjacent, MIN_WORD } from './board.js';
import { WORDS } from './words.js';
import { applyShot } from './shots.js';

const $ = (id) => document.getElementById(id);

function collectEls() {
  return {
    grid: $('grid'),
    boardWrap: $('board-wrap'),
    preview: $('preview'),
    score: $('score'),
    targetFill: $('target-fill'),
    targetLabel: $('target-label'),
    timer: $('timer'),
    combo: $('combo'),
    comboFill: $('combo-fill'),
    hintBtn: $('hint-btn'),
    shuffleBtn: $('shuffle-btn'),
    foundList: $('found-list'),
    finalScore: $('final-score'),
    finalWords: $('final-words'),
    finalBest: $('final-best'),
    finalLongest: $('final-longest'),
    finalCombo: $('final-combo'),
    stars: $('stars'),
    endTitle: $('end-title'),
    endLine: $('end-line'),
    screens: {
      title: $('screen-title'),
      play: $('screen-play'),
      over: $('screen-over'),
    },
  };
}

// Tiny WebAudio blips — no sound files, so the game stays fully offline.
let audioCtx = null;
let muted = false;
function blip(freq, ms = 70, type = 'sine', gain = 0.05) {
  if (muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + ms / 1000);
    osc.stop(audioCtx.currentTime + ms / 1000);
  } catch {
    // Sound is garnish: a browser without audio still plays.
  }
}

function boot() {
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') ?? '1');
  const shot = params.get('shot');
  const game = new Game(Number.isFinite(seed) ? seed : 1);
  const els = collectEls();
  const renderer = new Renderer(game, els);
  renderer.renderBoard();
  renderer.renderHud();
  renderer.renderFound();

  let tracing = false;
  let path = [];
  let typed = '';

  const currentWord = () => game.board.wordOf(path);

  game.onEvent = (event, data) => {
    if (event === 'start') {
      renderer.showScreen('play');
      renderer.renderBoard();
      renderer.renderHud();
      renderer.renderFound();
      renderer.renderPreview('', false);
      blip(660, 90);
    } else if (event === 'tick') {
      renderer.renderHud();
    } else if (event === 'valid') {
      renderer.renderBoard(data.fell);
      renderer.renderHud();
      renderer.renderFound();
      renderer.renderPreview('', false);
      renderer.floatScore(data.points, data.path);
      blip(520 + Math.min(400, data.points * 8), 90, 'triangle');
      setTimeout(() => blip(780, 70, 'triangle'), 80);
    } else if (event === 'invalid') {
      renderer.flashInvalid(data.reason);
      blip(160, 140, 'sawtooth', 0.03);
    } else if (event === 'hint') {
      renderer.showHint(data ? data.path : null);
      renderer.renderHud();
    } else if (event === 'shuffle') {
      renderer.renderBoard();
      renderer.renderHud();
      renderer.renderPreview('', false);
      blip(440, 80);
    } else if (event === 'comboEnd') {
      renderer.renderHud();
    } else if (event === 'over') {
      renderer.renderBoard();
      renderer.renderHud();
      renderer.renderEnd(data);
      blip(392, 120);
      setTimeout(() => blip(330, 120), 130);
      setTimeout(() => blip(262, 200), 260);
    }
  };

  // ---- pointer tracing ----
  const tileIndexFromEvent = (event) => {
    const target = event.target.closest('.tile');
    if (!target) return null;
    return Number(target.dataset.index);
  };
  const addToPath = (index) => {
    if (index === null || path.includes(index)) return;
    if (path.length > 0 && !isAdjacent(path[path.length - 1], index)) return;
    path.push(index);
    renderer.renderPath(path);
    const word = currentWord();
    renderer.renderPreview(word, word.length >= MIN_WORD && WORDS.has(word));
    if (path.length > 1) blip(300 + path.length * 40, 30, 'sine', 0.02);
  };
  const endTrace = () => {
    if (!tracing) return;
    tracing = false;
    if (path.length >= 1) game.submitPath(path);
    path = [];
    renderer.renderPath(path);
  };

  els.grid.addEventListener('pointerdown', (event) => {
    if (game.state !== 'playing') return;
    event.preventDefault();
    tracing = true;
    path = [];
    addToPath(tileIndexFromEvent(event));
  });
  els.grid.addEventListener('pointerover', (event) => {
    if (!tracing) return;
    addToPath(tileIndexFromEvent(event));
  });
  window.addEventListener('pointerup', endTrace);
  els.grid.addEventListener('pointerleave', () => {
    // Keep tracing if the pointer slips off the grid briefly; pointerup ends it.
  });

  // ---- keyboard: type a word, Enter to play it ----
  document.addEventListener('keydown', (event) => {
    if (game.state === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      game.start();
      return;
    }
    if (game.state === 'over' && event.key === 'Enter') {
      event.preventDefault();
      location.reload();
      return;
    }
    if (game.state !== 'playing') return;
    if (event.key === 'Escape') {
      typed = '';
      path = [];
      renderer.renderPath(path);
      renderer.renderPreview('', false);
      return;
    }
    if (event.key === 'Backspace') {
      typed = typed.slice(0, -1);
      const found = typed ? game.findPathForWord(typed) : null;
      path = found ?? [];
      renderer.renderPath(path);
      renderer.renderPreview(typed, !!found && typed.length >= MIN_WORD && WORDS.has(typed));
      return;
    }
    if (event.key === 'Enter') {
      if (typed.length >= MIN_WORD) {
        const found = game.findPathForWord(typed);
        if (found) game.submitPath(found);
        else renderer.flashInvalid(`No path on the board spells "${typed.toUpperCase()}"`);
      } else if (typed.length > 0) {
        renderer.flashInvalid(`Too short — words need ${MIN_WORD}+ letters`);
      }
      typed = '';
      path = [];
      renderer.renderPath(path);
      return;
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      typed = (typed + event.key.toLowerCase()).slice(0, 12);
      const found = game.findPathForWord(typed);
      path = found ?? [];
      renderer.renderPath(path);
      renderer.renderPreview(typed, !!found && typed.length >= MIN_WORD && WORDS.has(typed));
    }
  });

  // ---- buttons ----
  $('start-btn').addEventListener('click', () => game.start());
  $('again-btn').addEventListener('click', () => location.reload());
  $('howto-btn').addEventListener('click', () => renderer.showScreen('title'));
  $('back-btn').addEventListener('click', () => renderer.showScreen('play'));
  $('mute-btn').addEventListener('click', (event) => {
    muted = !muted;
    event.currentTarget.textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
  });
  els.hintBtn.addEventListener('click', () => game.findWord());
  els.shuffleBtn.addEventListener('click', () => game.shuffle());

  // The clock ticks four times a second; cheap and smooth enough for a timer.
  setInterval(() => game.tick(), 250);

  if (shot) {
    // Screenshot scenes render a fixed frame; the clock stays frozen.
    applyShot(game, renderer, els, shot);
  } else {
    renderer.showScreen('title');
  }
}

document.addEventListener('DOMContentLoaded', boot);
