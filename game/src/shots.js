// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed stretch, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { CATCHER, FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;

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

/** The good pilot: chase the lowest falling letter the answer needs. */
function goodPilot(world) {
  const needed = world.nextLetter();
  let target = null;
  let lowest = -Infinity;
  for (const tile of world.state.letters) {
    if (tile.letter === needed && tile.y > lowest) {
      lowest = tile.y;
      target = tile.x + 23;
    }
  }
  const centre = world.state.catcher.x + CATCHER.width / 2;
  if (target === null) target = FIELD.width / 2;
  if (target > centre + 10) return 1;
  if (target < centre - 10) return -1;
  return 0;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      if (world.step(STEP, goodPilot(world), false) & EVENT_OVER) break;
    }
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // End: a careless pilot that wanders at random, so the letters it needs
  // keep falling past and the game ends on lives, as a hurried player loses.
  const rng = mulberry32(1234);
  let direction = 0;
  let changeIn = 0;
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    changeIn -= STEP;
    if (changeIn <= 0) {
      changeIn = 0.5;
      direction = rng() < 0.33 ? -1 : rng() < 0.5 ? 1 : 0;
    }
    if (world.step(STEP, direction, false) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
