// The whole game state and its rules: one fixed-step update, no rendering.
// The ship flies a neon salvage field, blasts drift-rocks and spark-drones,
// and scoops the star shards they leave behind. Waves escalate until the
// hull gives out; the score, lives and wave are the whole arcade contract.
import { BULLET, COMBO, DRONE, FIELD, LIVES, ROCK, SCORE, SHARD, SHIP, STEP, WAVE } from './config.js';
import { createRandom, int, pick, range } from './random.js';

/** A fresh world for `seed`. `demo` runs an ambient field for the title screen. */
export function createWorld(seed, demo = false) {
  const rng = createRandom(seed);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: rng() * FIELD.width, y: rng() * FIELD.height, r: 0.6 + rng() * 1.6, tw: rng() * Math.PI * 2 });
  }
  const world = {
    seed,
    rng,
    demo,
    time: 0,
    stepCount: 0,
    ship: {
      x: FIELD.width / 2,
      y: FIELD.height / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fireTimer: 0,
      invuln: 0,
      thrusting: false,
    },
    bullets: [],
    rocks: [],
    drones: [],
    shards: [],
    particles: [],
    popups: [],
    stars,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    mult: 1,
    lives: LIVES,
    wave: 1,
    toSpawn: 0,
    spawnTimer: 0,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    over: false,
    kills: 0,
  };
  if (demo) {
    for (let i = 0; i < 6; i += 1) spawnRock(world, true);
    world.ship.invuln = Infinity;
  } else {
    startWave(world);
  }
  return world;
}

/** Reset the world in place (same object, fresh state) for a new game. */
export function resetWorld(world, seed, demo = false) {
  const fresh = createWorld(seed, demo);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function startWave(world) {
  world.toSpawn = WAVE.baseCount + WAVE.perWave * world.wave;
  world.spawnTimer = 0.8;
  world.banner = `WAVE ${world.wave}`;
  world.bannerTimer = WAVE.banner;
}

function spawnRock(world, anywhere = false) {
  const { rng } = world;
  const radius = range(rng, ROCK.minRadius, ROCK.maxRadius);
  const edge = int(rng, 0, 3);
  const margin = ROCK.spawnMargin;
  let x;
  let y;
  if (anywhere) {
    x = range(rng, 60, FIELD.width - 60);
    y = range(rng, 60, FIELD.height - 60);
  } else if (edge === 0) {
    x = range(rng, 0, FIELD.width);
    y = -margin;
  } else if (edge === 1) {
    x = FIELD.width + margin;
    y = range(rng, 0, FIELD.height);
  } else if (edge === 2) {
    x = range(rng, 0, FIELD.width);
    y = FIELD.height + margin;
  } else {
    x = -margin;
    y = range(rng, 0, FIELD.height);
  }
  const angle = range(rng, 0, Math.PI * 2);
  const speed = range(rng, ROCK.minSpeed, ROCK.maxSpeed);
  const spikes = [];
  for (let i = 0; i < 9; i += 1) spikes.push(range(rng, 0.72, 1.18));
  world.rocks.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    hp: Math.max(1, Math.round(radius / 12)),
    rot: range(rng, 0, Math.PI * 2),
    rotSpeed: range(rng, -0.9, 0.9),
    spikes,
  });
}

function spawnDrone(world) {
  const { rng } = world;
  const edge = int(rng, 0, 3);
  const margin = ROCK.spawnMargin;
  let x;
  let y;
  if (edge === 0) {
    x = range(rng, 0, FIELD.width);
    y = -margin;
  } else if (edge === 1) {
    x = FIELD.width + margin;
    y = range(rng, 0, FIELD.height);
  } else if (edge === 2) {
    x = range(rng, 0, FIELD.width);
    y = FIELD.height + margin;
  } else {
    x = -margin;
    y = range(rng, 0, FIELD.height);
  }
  world.drones.push({ x, y, vx: 0, vy: 0, radius: DRONE.radius, hp: DRONE.hp, pulse: rng() * Math.PI * 2 });
}

function spawnShards(world, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const speed = range(world.rng, 40, 130);
    world.shards.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: SHARD.radius,
      life: SHARD.life,
    });
  }
}

function burst(world, x, y, count, color, speed = 260) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: range(world.rng, 0.3, 0.8),
      max: 0.8,
      size: range(world.rng, 2, 5),
      color,
    });
  }
}

function popup(world, x, y, text, color = '#eef1ff') {
  world.popups.push({ x, y, text, color, life: 0.9, max: 0.9 });
}

function addScore(world, base, x, y) {
  world.combo += 1;
  world.comboTimer = COMBO.window;
  world.mult = Math.min(COMBO.maxMult, 1 + Math.floor(world.combo / COMBO.perLevel));
  const gained = base * world.mult;
  world.score += gained;
  popup(world, x, y, `+${gained}`, world.mult > 1 ? '#ffd166' : '#eef1ff');
}

function hitShip(world, audio) {
  if (world.ship.invuln > 0 || world.over || world.demo) return;
  world.lives -= 1;
  world.ship.invuln = SHIP.invulnerable;
  world.shake = 0.35;
  world.combo = 0;
  world.mult = 1;
  burst(world, world.ship.x, world.ship.y, 26, '#5cf2d6', 320);
  burst(world, world.ship.x, world.ship.y, 14, '#ffb347', 200);
  if (audio) audio.boom();
  if (world.lives <= 0) {
    world.over = true;
    burst(world, world.ship.x, world.ship.y, 60, '#ff5d73', 420);
    if (audio) audio.over();
  }
}

function destroyRock(world, rock, audio) {
  addScore(world, SCORE.rock, rock.x, rock.y);
  world.kills += 1;
  burst(world, rock.x, rock.y, 18, '#b8a6e8', 280);
  spawnShards(world, rock.x, rock.y, rock.radius > 22 ? 3 : rock.radius > 16 ? 2 : 1);
  if (audio) audio.boom();
}

function destroyDrone(world, drone, audio) {
  addScore(world, SCORE.drone, drone.x, drone.y);
  world.kills += 1;
  burst(world, drone.x, drone.y, 22, '#ff5d73', 300);
  spawnShards(world, drone.x, drone.y, 2);
  if (audio) audio.boom();
}

const dist2 = (ax, ay, bx, by) => {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
};

/**
 * One fixed step. `input` is the live input object (or a staged one from
 * shots.js); `audio` may be null (headless staging). Returns nothing; the
 * caller reads `world.over` and the HUD fields.
 */
export function stepWorld(world, dt, input, audio) {
  world.time += dt;
  world.stepCount += 1;
  const ship = world.ship;

  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake -= dt;
  if (ship.invuln > 0 && ship.invuln !== Infinity) ship.invuln -= dt;
  if (ship.fireTimer > 0) ship.fireTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.mult = 1;
    }
  }

  // --- ship: thrust, aim, fire -------------------------------------------
  let ax = 0;
  let ay = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) ay -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) ay += 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ax -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ax += 1;
  const len = Math.hypot(ax, ay);
  ship.thrusting = len > 0;
  if (len > 0) {
    ship.vx += (ax / len) * SHIP.accel * dt;
    ship.vy += (ay / len) * SHIP.accel * dt;
  }
  ship.vx *= Math.pow(SHIP.drag, dt * 60);
  ship.vy *= Math.pow(SHIP.drag, dt * 60);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < SHIP.radius) {
    ship.x = SHIP.radius;
    ship.vx = Math.abs(ship.vx) * 0.5;
  }
  if (ship.x > FIELD.width - SHIP.radius) {
    ship.x = FIELD.width - SHIP.radius;
    ship.vx = -Math.abs(ship.vx) * 0.5;
  }
  if (ship.y < SHIP.radius) {
    ship.y = SHIP.radius;
    ship.vy = Math.abs(ship.vy) * 0.5;
  }
  if (ship.y > FIELD.height - SHIP.radius) {
    ship.y = FIELD.height - SHIP.radius;
    ship.vy = -Math.abs(ship.vy) * 0.5;
  }
  ship.angle = Math.atan2(input.mouse.y - ship.y, input.mouse.x - ship.x);
  const firing = input.mouse.down || input.keys.has('Space');
  if (firing && ship.fireTimer <= 0 && !world.over) {
    ship.fireTimer = SHIP.fireCooldown;
    const bx = ship.x + Math.cos(ship.angle) * (SHIP.radius + 6);
    const by = ship.y + Math.sin(ship.angle) * (SHIP.radius + 6);
    world.bullets.push({
      x: bx,
      y: by,
      vx: Math.cos(ship.angle) * SHIP.bulletSpeed + ship.vx * 0.4,
      vy: Math.sin(ship.angle) * SHIP.bulletSpeed + ship.vy * 0.4,
      life: BULLET.life,
    });
    if (audio) audio.shoot();
  }

  // --- spawning ------------------------------------------------------------
  if (!world.demo && !world.over) {
    if (world.toSpawn > 0) {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        const interval = Math.max(WAVE.minInterval, WAVE.spawnInterval - WAVE.intervalPerWave * world.wave);
        world.spawnTimer = interval;
        world.toSpawn -= 1;
        const droneChance = world.wave >= DRONE.firstWave ? Math.min(0.4, 0.12 + world.wave * 0.03) : 0;
        if (world.rng() < droneChance) spawnDrone(world);
        else spawnRock(world);
      }
    } else if (world.rocks.length === 0 && world.drones.length === 0 && world.bannerTimer <= 0) {
      const bonus = SCORE.waveBonus * world.wave;
      world.score += bonus;
      popup(world, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${bonus}`, '#ffd166');
      world.wave += 1;
      startWave(world);
      if (audio) audio.wave();
    }
  }

  // --- bullets --------------------------------------------------------------
  for (let i = world.bullets.length - 1; i >= 0; i -= 1) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
      world.bullets.splice(i, 1);
    }
  }

  // --- rocks: drift and wrap -------------------------------------------------
  for (const rock of world.rocks) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.rotSpeed * dt;
    const m = ROCK.spawnMargin + rock.radius;
    if (rock.x < -m) rock.x = FIELD.width + m;
    if (rock.x > FIELD.width + m) rock.x = -m;
    if (rock.y < -m) rock.y = FIELD.height + m;
    if (rock.y > FIELD.height + m) rock.y = -m;
  }

  // --- drones: chase the ship --------------------------------------------------
  const chase = Math.min(DRONE.chaseMax, DRONE.chase + DRONE.chasePerWave * world.wave);
  for (const drone of world.drones) {
    drone.pulse += dt * 4;
    const dx = ship.x - drone.x;
    const dy = ship.y - drone.y;
    const d = Math.hypot(dx, dy) || 1;
    drone.vx += (dx / d) * chase * 2.4 * dt;
    drone.vy += (dy / d) * chase * 2.4 * dt;
    const ds = Math.hypot(drone.vx, drone.vy);
    if (ds > chase) {
      drone.vx = (drone.vx / ds) * chase;
      drone.vy = (drone.vy / ds) * chase;
    }
    drone.x += drone.vx * dt;
    drone.y += drone.vy * dt;
  }

  // --- shards: drift, magnet, expire -------------------------------------------
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const s = world.shards[i];
    const d = Math.hypot(ship.x - s.x, ship.y - s.y);
    if (d < SHARD.magnet && d > 1) {
      s.vx += ((ship.x - s.x) / d) * SHARD.magnetSpeed * dt * 3;
      s.vy += ((ship.y - s.y) / d) * SHARD.magnetSpeed * dt * 3;
    }
    s.vx *= Math.pow(0.98, dt * 60);
    s.vy *= Math.pow(0.98, dt * 60);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    if (s.life <= 0) world.shards.splice(i, 1);
  }

  // --- bullets vs rocks and drones ----------------------------------------------
  for (let i = world.bullets.length - 1; i >= 0; i -= 1) {
    const b = world.bullets[i];
    let spent = false;
    for (let j = world.rocks.length - 1; j >= 0; j -= 1) {
      const rock = world.rocks[j];
      const rr = rock.radius + BULLET.radius;
      if (dist2(b.x, b.y, rock.x, rock.y) < rr * rr) {
        rock.hp -= 1;
        burst(world, b.x, b.y, 4, '#b8a6e8', 140);
        if (rock.hp <= 0) {
          world.rocks.splice(j, 1);
          destroyRock(world, rock, audio);
        }
        spent = true;
        break;
      }
    }
    if (!spent) {
      for (let j = world.drones.length - 1; j >= 0; j -= 1) {
        const drone = world.drones[j];
        const rr = drone.radius + BULLET.radius;
        if (dist2(b.x, b.y, drone.x, drone.y) < rr * rr) {
          drone.hp -= 1;
          burst(world, b.x, b.y, 4, '#ff5d73', 140);
          if (drone.hp <= 0) {
            world.drones.splice(j, 1);
            destroyDrone(world, drone, audio);
          }
          spent = true;
          break;
        }
      }
    }
    if (spent) world.bullets.splice(i, 1);
  }

  // --- ship vs rocks, drones, shards ----------------------------------------------
  if (!world.over && !world.demo) {
    for (const rock of world.rocks) {
      const rr = rock.radius + SHIP.radius - 4;
      if (dist2(ship.x, ship.y, rock.x, rock.y) < rr * rr) {
        hitShip(world, audio);
        break;
      }
    }
    if (!world.over) {
      for (const drone of world.drones) {
        const rr = drone.radius + SHIP.radius - 4;
        if (dist2(ship.x, ship.y, drone.x, drone.y) < rr * rr) {
          hitShip(world, audio);
          break;
        }
      }
    }
  }
  if (!world.over) {
    for (let i = world.shards.length - 1; i >= 0; i -= 1) {
      const s = world.shards[i];
      const rr = s.radius + SHIP.radius + 4;
      if (dist2(ship.x, ship.y, s.x, s.y) < rr * rr) {
        world.shards.splice(i, 1);
        addScore(world, SHARD.value, s.x, s.y);
        burst(world, s.x, s.y, 6, '#7ee081', 120);
        if (audio) audio.pickup(world.combo);
      }
    }
  }

  // --- particles and popups ---------------------------------------------------------
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.popups.length - 1; i >= 0; i -= 1) {
    const p = world.popups[i];
    p.y -= 34 * dt;
    p.life -= dt;
    if (p.life <= 0) world.popups.splice(i, 1);
  }
}

export { STEP };
