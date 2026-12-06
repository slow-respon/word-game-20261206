// Wordcatcher: the numbers that tune the game. One place, so the feel can be
// retuned without touching the world or the renderer.
export const STEP = 1 / 60;
export const FIELD = { width: 960, height: 600 };
export const PANEL = { height: 92 };
export const CATCHER = { width: 116, height: 26, y: 542, speed: 540 };
export const TILE = { size: 46 };
export const GAME = {
  startTime: 90,
  timeBonus: 8,
  timeCap: 99,
  lives: 3,
  comboCap: 5,
  catchPoints: 10,
  wordBonus: 25,
  wordBonusPerLetter: 5,
  levelEveryWords: 3,
};
export const BEST_KEY = 'wordcatcher-best';

/** Fall speed of a letter tile, pixels per second, at a level. */
export function fallSpeed(level) {
  return Math.min(95 + (level - 1) * 16, 260);
}

/** Seconds between letter spawns, at a level. */
export function spawnInterval(level) {
  return Math.max(0.85 - (level - 1) * 0.05, 0.45);
}

/** Chance a spawned letter is the next letter the answer needs. */
export const NEEDED_CHANCE = 0.45;

/** Which answer lengths a level draws from. */
export function lengthBand(level) {
  if (level <= 1) return [3, 4];
  if (level === 2) return [4, 5];
  if (level === 3) return [5, 6];
  return [6, 7];
}
