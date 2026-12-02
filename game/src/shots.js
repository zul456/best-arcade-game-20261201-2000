// The screenshot scenes behind ?shot=title|play|wave|over. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (fly toward the nearest shard, keep clear of rocks,
// shoot the nearest hostile), so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 14;
const WAVE_SECONDS = 150;
const OVER_LIMIT_SECONDS = 180;

/** A staged input object with the same shape the live game reads. */
function stagedInput() {
  return {
    keys: new Set(),
    justPressed: new Set(),
    mouse: { x: FIELD.width / 2, y: FIELD.height / 2, down: false, clicked: false },
  };
}

function nearest(world, list, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const item of list) {
    const d = Math.hypot(item.x - x, item.y - y);
    if (d < bestD) {
      bestD = d;
      best = item;
    }
  }
  return best === null ? null : { item: best, dist: bestD };
}

/**
 * Steer the ship: chase the nearest shard when the field is calm, back away
 * from the nearest hostile when it closes in, and always shoot at the nearest
 * hostile in range. `timid` makes the pilot panic — it flies straight at the
 * nearest hostile and never fires, so the ship is caught out, as a hurried
 * player is.
 */
function autopilot(world, timid = false) {
  const input = stagedInput();
  const ship = world.ship;
  const hostile = nearest(world, [...world.rocks, ...world.drones], ship.x, ship.y);
  if (timid) {
    if (hostile) {
      const dx = hostile.item.x - ship.x;
      const dy = hostile.item.y - ship.y;
      if (dx < -24) input.keys.add('KeyA');
      if (dx > 24) input.keys.add('KeyD');
      if (dy < -24) input.keys.add('KeyW');
      if (dy > 24) input.keys.add('KeyS');
      input.mouse.x = hostile.item.x;
      input.mouse.y = hostile.item.y;
    }
    return input;
  }
  const shard = nearest(world, world.shards, ship.x, ship.y);
  let tx = FIELD.width / 2;
  let ty = FIELD.height / 2;
  if (hostile && hostile.dist < 190) {
    const away = Math.atan2(ship.y - hostile.item.y, ship.x - hostile.item.x);
    tx = ship.x + Math.cos(away) * 300;
    ty = ship.y + Math.sin(away) * 300;
  } else if (shard) {
    tx = shard.item.x;
    ty = shard.item.y;
  } else if (hostile) {
    tx = hostile.item.x;
    ty = hostile.item.y;
  }
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  if (dx < -24) input.keys.add('KeyA');
  if (dx > 24) input.keys.add('KeyD');
  if (dy < -24) input.keys.add('KeyW');
  if (dy > 24) input.keys.add('KeyS');
  if (hostile) {
    input.mouse.x = hostile.item.x;
    input.mouse.y = hostile.item.y;
    input.mouse.down = hostile.dist < 620;
  }
  return input;
}

/**
 * Set `world` to the named scene (title, play, wave or over; any other name
 * is title) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    resetWorld(world, world.seed, true);
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, stagedInput(), null);
    }
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    resetWorld(world, world.seed, false);
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (world.over) break;
      stepWorld(world, STEP, autopilot(world), null);
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'wave') {
    resetWorld(world, world.seed, false);
    for (let i = 0; i < WAVE_SECONDS / STEP; i += 1) {
      if (world.over) break;
      // Wait until wave 3 is really underway: banner gone and at least five
      // hostiles actually on screen, so the frame shows the fight, not the
      // empty field while the wave is still trickling in.
      if (world.wave >= 3 && world.bannerTimer <= 0 && world.rocks.length + world.drones.length >= 5) break;
      stepWorld(world, STEP, autopilot(world), null);
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  // The pilot flies well for a while — a real score on the board — then
  // panics: no thrust, no fire, and the field catches up with the ship.
  resetWorld(world, world.seed, false);
  const goodSeconds = 30;
  for (let i = 0; i < goodSeconds / STEP; i += 1) {
    if (world.over) break;
    stepWorld(world, STEP, autopilot(world), null);
  }
  for (let i = 0; i < OVER_LIMIT_SECONDS / STEP; i += 1) {
    if (world.over) break;
    stepWorld(world, STEP, autopilot(world, true), null);
  }
  return { screen: SCREEN_OVER };
}

export { createWorld };
