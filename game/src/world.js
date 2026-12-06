// Wordcatcher: the game itself. Letters rain from the top; the tray at the
// bottom catches them. The clue names a word, the blanks name its length, and
// only the answer's letters, caught in order, fill the tray. A letter from the
// answer caught out of order is a dud, and the letter you need, let fall past
// the tray, costs a life.
import { CATCHER, FIELD, GAME, TILE, fallSpeed, spawnInterval } from './config.js';
import { pickWord } from './words.js';

export const EVENT_CORRECT = 1;
export const EVENT_WRONG = 2;
export const EVENT_MISS = 4;
export const EVENT_WORD = 8;
export const EVENT_OVER = 16;

const LETTER_COLORS = [
  '#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9',
  '#4dabf7', '#9775fa', '#f783ac', '#e599f7', '#63e6be',
];
const GOLD = '#ffd43b';
const RED = '#ff6b6b';

function colorFor(letter) {
  return LETTER_COLORS[(letter.charCodeAt(0) - 65) % LETTER_COLORS.length];
}

export function createWorld(random) {
  const state = {
    score: 0,
    lives: GAME.lives,
    timeLeft: GAME.startTime,
    combo: 1,
    level: 1,
    wordsDone: 0,
    bestWord: '',
    word: null,
    caught: 0,
    letters: [],
    particles: [],
    catcher: { x: (FIELD.width - CATCHER.width) / 2 },
    spawnT: 0.4,
    sinceNeeded: 0,
    flash: null,
    message: null,
    over: false,
    overReason: '',
    attractT: 0,
  };

  function nextLetter() {
    return state.word.answer[state.caught];
  }

  function reflagLetters() {
    const needed = nextLetter();
    for (const tile of state.letters) tile.needed = tile.letter === needed;
  }

  function dealWord() {
    const avoid = state.word === null ? '' : state.word.answer;
    state.word = pickWord(random, state.level, avoid);
    state.caught = 0;
    reflagLetters();
  }

  function burst(x, y, color, count, text) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: random.range(-140, 140),
        vy: random.range(-220, -40),
        life: 0,
        maxLife: random.range(0.4, 0.8),
        color,
        size: random.range(3, 7),
        text: null,
      });
    }
    if (text) {
      state.particles.push({
        x, y: y - 10, vx: 0, vy: -46, life: 0, maxLife: 1.1, color, size: 22, text,
      });
    }
  }

  function spawnLetter(forceNeeded) {
    const needed = nextLetter();
    const makeNeeded = forceNeeded || random.next() < 0.45;
    let letter;
    if (makeNeeded) {
      letter = needed;
    } else if (random.next() < 0.5) {
      // A dud from the answer itself: the trap is catching the right letters
      // in the wrong order.
      const others = state.word.answer.split('').filter((c) => c !== needed);
      letter = others.length > 0 ? random.pick(others) : String.fromCharCode(65 + random.int(26));
    } else {
      letter = String.fromCharCode(65 + random.int(26));
    }
    state.letters.push({
      x: random.range(8, FIELD.width - TILE.size - 8),
      y: -TILE.size,
      letter,
      needed: letter === needed,
      speed: fallSpeed(state.level) * random.range(0.9, 1.15),
      color: colorFor(letter),
      wobble: random.range(0, Math.PI * 2),
    });
    if (letter === needed) state.sinceNeeded = 0;
  }

  function reset() {
    state.score = 0;
    state.lives = GAME.lives;
    state.timeLeft = GAME.startTime;
    state.combo = 1;
    state.level = 1;
    state.wordsDone = 0;
    state.bestWord = '';
    state.word = null;
    state.caught = 0;
    state.letters = [];
    state.particles = [];
    state.catcher.x = (FIELD.width - CATCHER.width) / 2;
    state.spawnT = 0.4;
    state.sinceNeeded = 0;
    state.flash = null;
    state.message = null;
    state.over = false;
    state.overReason = '';
    state.attractT = 0;
    dealWord();
  }

  function completeWord() {
    const len = state.word.answer.length;
    const bonus = GAME.wordBonus + GAME.wordBonusPerLetter * len;
    state.score += bonus;
    state.timeLeft = Math.min(state.timeLeft + GAME.timeBonus, GAME.timeCap);
    state.wordsDone += 1;
    if (len > state.bestWord.length) state.bestWord = state.word.answer;
    state.level = 1 + Math.floor(state.wordsDone / GAME.levelEveryWords);
    const cx = state.catcher.x + CATCHER.width / 2;
    burst(cx, CATCHER.y - 20, GOLD, 22, `WORD! +${bonus}`);
    state.message = { text: `${state.word.answer} — ${state.word.clue}`, t: 2.2 };
    dealWord();
    return EVENT_WORD;
  }

  function step(dt, direction, attract) {
    let events = 0;
    // Particles and flashes always age.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      if (p.life >= p.maxLife) state.particles.splice(i, 1);
    }
    if (state.flash !== null) {
      state.flash.t -= dt;
      if (state.flash.t <= 0) state.flash = null;
    }
    if (state.message !== null) {
      state.message.t -= dt;
      if (state.message.t <= 0) state.message = null;
    }

    if (attract) {
      // Title-screen rain: letters drift down for show, nothing is caught.
      state.attractT += dt;
      if (state.attractT > 0.55) {
        state.attractT = 0;
        const letter = String.fromCharCode(65 + random.int(26));
        state.letters.push({
          x: random.range(8, FIELD.width - TILE.size - 8),
          y: -TILE.size,
          letter,
          needed: false,
          speed: random.range(55, 110),
          color: colorFor(letter),
          wobble: random.range(0, Math.PI * 2),
        });
      }
      for (let i = state.letters.length - 1; i >= 0; i -= 1) {
        const tile = state.letters[i];
        tile.y += tile.speed * dt;
        if (tile.y > FIELD.height + TILE.size) state.letters.splice(i, 1);
      }
      return events;
    }

    if (state.over) return events;

    // The tray follows the player's direction.
    if (direction !== 0) {
      state.catcher.x = Math.min(
        FIELD.width - CATCHER.width,
        Math.max(0, state.catcher.x + direction * CATCHER.speed * dt),
      );
    }

    // The clock runs out, the game ends.
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.over = true;
      state.overReason = 'time';
      return EVENT_OVER;
    }

    // Spawn: the needed letter is due at least every few seconds.
    state.spawnT -= dt;
    state.sinceNeeded += dt;
    if (state.spawnT <= 0) {
      state.spawnT = spawnInterval(state.level);
      spawnLetter(state.sinceNeeded > 2.5);
    }

    const trayTop = CATCHER.y;
    const trayLeft = state.catcher.x;
    const trayRight = state.catcher.x + CATCHER.width;
    for (let i = state.letters.length - 1; i >= 0; i -= 1) {
      const tile = state.letters[i];
      tile.y += tile.speed * dt;
      tile.wobble += dt * 2;
      const bottom = tile.y + TILE.size;
      if (bottom >= trayTop && tile.y <= trayTop + CATCHER.height
        && tile.x + TILE.size > trayLeft + 4 && tile.x < trayRight - 4) {
        // Caught in the tray.
        state.letters.splice(i, 1);
        if (tile.needed) {
          const points = GAME.catchPoints * state.combo;
          state.score += points;
          state.combo = Math.min(state.combo + 1, GAME.comboCap);
          state.caught += 1;
          burst(tile.x + TILE.size / 2, tile.y + TILE.size / 2, tile.color, 8, `+${points}`);
          events |= EVENT_CORRECT;
          if (state.caught >= state.word.answer.length) events |= completeWord();
          else reflagLetters();
        } else {
          state.combo = 1;
          state.flash = { color: RED, t: 0.18 };
          burst(tile.x + TILE.size / 2, tile.y, RED, 6, 'DUD!');
          events |= EVENT_WRONG;
        }
        continue;
      }
      if (tile.y > FIELD.height) {
        // Let fall: the letter you needed costs a life.
        state.letters.splice(i, 1);
        if (tile.needed) {
          state.lives -= 1;
          state.combo = 1;
          state.flash = { color: RED, t: 0.3 };
          burst(trayLeft + CATCHER.width / 2, FIELD.height - 30, RED, 10, 'MISSED!');
          events |= EVENT_MISS;
          if (state.lives <= 0) {
            state.over = true;
            state.overReason = 'lives';
            events |= EVENT_OVER;
          }
        }
      }
    }
    return events;
  }

  return { state, reset, step, nextLetter };
}
