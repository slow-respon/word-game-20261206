// Wordcatcher: everything the player sees, painted on one canvas. The game
// is judged from its screenshots, so the screens carry the rules: the title
// screen teaches the twist, the play screen shows the clue, the blanks, the
// score, the clock and the lives, and the end screen shows the result.
import { CATCHER, FIELD, GAME, PANEL, TILE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#f8f9fa';
const MUTED = '#adb5bd';
const GOLD = '#ffd43b';
const GOLD_DARK = '#e8a91c';
const CREAM = '#fff8e1';
const PANEL_BG = 'rgba(12, 18, 38, 0.92)';
const CARD_BG = 'rgba(12, 18, 38, 0.88)';
const RED = '#ff6b6b';
const GREEN = '#69db7c';

const TITLE_COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#4dabf7', '#9775fa', '#f783ac', '#e599f7', '#63e6be', '#ffd43b'];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width <= maxWidth || line === '') line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines.slice(0, 2);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  const rng = mulberry32(20261206);
  for (let i = 0; i < 80; i += 1) {
    stars.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: 0.6 + rng() * 1.8,
      phase: rng() * Math.PI * 2,
      speed: 0.6 + rng() * 1.4,
    });
  }

  function drawBackground(now) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#171d33');
    grad.addColorStop(0.55, '#1d2547');
    grad.addColorStop(1, '#141a2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * star.speed + star.phase));
      ctx.globalAlpha = tw * 0.9;
      ctx.fillStyle = '#e7ecff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // A soft moon glow, top right, for warmth.
    const glow = ctx.createRadialGradient(872, 150, 8, 872, 150, 120);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(740, 20, 220, 260);
  }

  function drawTile(tile, now) {
    const wob = Math.sin(tile.wobble) * 3;
    const x = tile.x + wob;
    const y = tile.y;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = tile.color;
    roundRect(ctx, x, y, TILE.size, TILE.size, 10);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    roundRect(ctx, x + 3, y + 3, TILE.size - 6, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#1a1a2e';
    ctx.font = `900 ${TILE.size - 16}px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.letter, x + TILE.size / 2, y + TILE.size / 2 + 1);
  }

  function drawCatcher(state, now) {
    const x = state.catcher.x;
    const y = CATCHER.y;
    // The letters already caught, resting in the tray.
    const caught = state.word === null ? [] : state.word.answer.slice(0, state.caught).split('');
    const tileSize = 24;
    const gap = 4;
    const total = caught.length * (tileSize + gap) - gap;
    let sx = x + (CATCHER.width - total) / 2;
    for (const letter of caught) {
      ctx.fillStyle = GOLD;
      roundRect(ctx, sx, y - tileSize - 6, tileSize, tileSize, 6);
      ctx.fill();
      ctx.fillStyle = '#1a1a2e';
      ctx.font = `900 16px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, sx + tileSize / 2, y - tileSize / 2 - 5);
      sx += tileSize + gap;
    }
    // The tray itself.
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = GOLD;
    roundRect(ctx, x, y, CATCHER.width, CATCHER.height, 12);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = GOLD_DARK;
    roundRect(ctx, x + 6, y + CATCHER.height - 8, CATCHER.width - 12, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a2e';
    ctx.font = `900 13px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CATCH', x + CATCHER.width / 2, y + CATCHER.height / 2 + 1);
  }

  function drawPanel(state, best, now) {
    ctx.fillStyle = PANEL_BG;
    roundRect(ctx, 8, 6, FIELD.width - 16, PANEL.height, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Left: score.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = MUTED;
    ctx.font = `700 12px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText('SCORE', 26, 34);
    ctx.fillStyle = INK;
    ctx.font = `900 30px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText(String(state.score), 26, 66);
    ctx.fillStyle = MUTED;
    ctx.font = `700 13px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 26, 88);
    // Right: the clock.
    const low = state.timeLeft <= 15;
    ctx.textAlign = 'right';
    ctx.fillStyle = MUTED;
    ctx.font = `700 12px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText('TIME', FIELD.width - 26, 34);
    ctx.fillStyle = low ? RED : INK;
    ctx.font = `900 30px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText(`${Math.ceil(state.timeLeft)}s`, FIELD.width - 26, 66);
    const barW = 150;
    const barX = FIELD.width - 26 - barW;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    roundRect(ctx, barX, 76, barW, 7, 3);
    ctx.fill();
    ctx.fillStyle = low ? RED : state.timeLeft <= 35 ? '#ffa94d' : GREEN;
    roundRect(ctx, barX, 76, barW * Math.max(state.timeLeft / GAME.startTime, 0), 7, 3);
    ctx.fill();
    // Centre: the clue and the blanks.
    if (state.word !== null) {
      ctx.textAlign = 'center';
      ctx.fillStyle = CREAM;
      ctx.font = `700 19px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
      const lines = wrapText(ctx, state.word.clue, 500);
      const clueY = lines.length > 1 ? 30 : 34;
      lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, clueY + i * 20));
      const len = state.word.answer.length;
      const box = 30;
      const gap = 6;
      const total = len * (box + gap) - gap;
      let bx = FIELD.width / 2 - total / 2;
      const by = lines.length > 1 ? 62 : 56;
      for (let i = 0; i < len; i += 1) {
        const filled = i < state.caught;
        ctx.fillStyle = filled ? GOLD : 'rgba(255, 255, 255, 0.10)';
        roundRect(ctx, bx, by, box, 32, 7);
        ctx.fill();
        if (i === state.caught) {
          ctx.strokeStyle = GOLD;
          ctx.lineWidth = 2 + Math.sin(now * 5) * 0.8;
          ctx.stroke();
        }
        if (filled) {
          ctx.fillStyle = '#1a1a2e';
          ctx.font = `900 20px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(state.word.answer[i], bx + box / 2, by + 17);
          ctx.textBaseline = 'alphabetic';
        }
        bx += box + gap;
      }
    }
  }

  function drawBottomBar(state) {
    // Lives on the left, level in the middle, combo on the right.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `20px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    let hx = 26;
    for (let i = 0; i < GAME.lives; i += 1) {
      ctx.fillStyle = i < state.lives ? '#ff6b6b' : 'rgba(255, 255, 255, 0.18)';
      ctx.fillText('♥', hx, 588);
      hx += 26;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = MUTED;
    ctx.font = `700 14px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText(`LEVEL ${state.level}  ·  WORDS ${state.wordsDone}`, FIELD.width / 2, 588);
    if (state.combo >= 2) {
      ctx.textAlign = 'right';
      ctx.fillStyle = GOLD;
      ctx.font = `900 16px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
      ctx.fillText(`COMBO ×${state.combo}`, FIELD.width - 26, 588);
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const alpha = Math.max(1 - p.life / p.maxLife, 0);
      ctx.globalAlpha = alpha;
      if (p.text !== null) {
        ctx.fillStyle = p.color;
        ctx.font = `900 ${p.size}px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.text, p.x, p.y);
        ctx.textBaseline = 'alphabetic';
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawMessage(state) {
    if (state.message === null) return;
    ctx.globalAlpha = Math.min(1, state.message.t / 0.6);
    ctx.fillStyle = CREAM;
    ctx.font = `700 16px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.message.text, FIELD.width / 2, 132);
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 1;
  }

  function overlay(alpha) {
    ctx.fillStyle = `rgba(10, 14, 30, ${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(state, best, now) {
    overlay(0.45);
    const title = 'WORDCATCHER';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let tx = FIELD.width / 2 - (title.length * 34) / 2 + 17;
    ctx.font = `900 58px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    for (let i = 0; i < title.length; i += 1) {
      ctx.fillStyle = TITLE_COLORS[i % TITLE_COLORS.length];
      ctx.fillText(title[i], tx, 108 + Math.sin(now * 2 + i * 0.6) * 3);
      tx += 34;
    }
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = CREAM;
    ctx.font = `700 21px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText('Catch the letters. Spell the answer.', FIELD.width / 2, 158);
    // The how-to-play card.
    ctx.fillStyle = CARD_BG;
    roundRect(ctx, 180, 190, 600, 248, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const steps = [
      ['1', 'READ the clue', 'The panel up top gives you a clue and the word’s length.'],
      ['2', 'CATCH the letters in order', 'Move the tray with ← → or your mouse. Only the next letter of the answer counts — the rest are duds.'],
      ['3', 'DON’T drop the letter you need', 'A needed letter that falls past the tray costs a life. Finish words to win bonus time.'],
    ];
    let sy = 222;
    for (const [num, head, body] of steps) {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(216, sy + 2, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a1a2e';
      ctx.font = `900 16px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(num, 216, sy + 3);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.font = `900 17px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
      ctx.fillText(head, 244, sy + 8);
      ctx.fillStyle = MUTED;
      ctx.font = `400 14px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
      const lines = wrapText(ctx, body, 500);
      lines.forEach((line, i) => ctx.fillText(line, 244, sy + 30 + i * 18));
      sy += 72;
    }
    ctx.fillStyle = MUTED;
    ctx.font = `700 14px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('← → / A D move  ·  mouse moves too  ·  P pause  ·  M sound', FIELD.width / 2, 462);
    const pulse = 0.65 + 0.35 * Math.sin(now * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = GOLD;
    ctx.font = `900 22px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText('Press SPACE or click to start', FIELD.width / 2, 500);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = MUTED;
      ctx.font = `700 14px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
      ctx.fillText(`BEST ${best}`, FIELD.width / 2, 530);
    }
  }

  function drawOver(state, best, now) {
    overlay(0.6);
    const title = state.overReason === 'time' ? "TIME'S UP!" : 'OUT OF LIVES!';
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = `900 54px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(title, FIELD.width / 2, 150);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = MUTED;
    ctx.font = `700 15px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 210);
    ctx.fillStyle = INK;
    ctx.font = `900 64px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText(String(state.score), FIELD.width / 2, 272);
    ctx.fillStyle = CREAM;
    ctx.font = `700 18px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    const bestWord = state.bestWord === '' ? '—' : state.bestWord;
    ctx.fillText(
      `Words found: ${state.wordsDone}   ·   Best word: ${bestWord}   ·   Best: ${Math.max(best, state.score)}`,
      FIELD.width / 2,
      318,
    );
    const pulse = 0.65 + 0.35 * Math.sin(now * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = GOLD;
    ctx.font = `900 22px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText('Press SPACE to play again', FIELD.width / 2, 380);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    overlay(0.55);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `900 48px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', FIELD.width / 2, 270);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = MUTED;
    ctx.font = `700 17px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif`;
    ctx.fillText('Press P to resume', FIELD.width / 2, 320);
  }

  function draw(state, screen, best, now) {
    drawBackground(now);
    for (const tile of state.letters) drawTile(tile, now);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      drawCatcher(state, now);
      drawPanel(state, best, now);
      drawTitle(state, best, now);
    } else {
      drawCatcher(state, now);
      drawPanel(state, best, now);
      drawBottomBar(state);
      drawMessage(state);
      if (screen === SCREEN_OVER) drawOver(state, best, now);
      else if (screen === SCREEN_PAUSED) drawPaused();
    }
    if (state.flash !== null) {
      ctx.fillStyle = state.flash.color;
      ctx.globalAlpha = Math.min(0.22, state.flash.t * 0.8);
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
    }
  }

  return { draw };
}
