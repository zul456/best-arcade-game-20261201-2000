// All canvas drawing for Starfall Salvage: the neon field, the ship, the
// enemies, the shards, the particles, and every screen — title, pause and
// game over. It only reads state; the rules live in world.js.
import { FIELD, FONT, LIVES, PALETTE, SHARD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Radius of the ring drawn around the ship while it is invulnerable. */
const SHIP_RADIUS_SHIELD = 26;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShipShape(ctx, x, y, angle, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4, 0, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#0b1026';
  ctx.fill();
  ctx.restore();
}

function drawRockShape(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.beginPath();
  for (let i = 0; i < rock.spikes.length; i += 1) {
    const angle = (i / rock.spikes.length) * Math.PI * 2;
    const r = rock.radius * rock.spikes[i];
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.rock;
  ctx.fill();
  ctx.strokeStyle = PALETTE.rockEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, rock.radius * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(125,107,176,0.5)';
  ctx.fill();
  ctx.restore();
}

function drawDroneShape(ctx, drone, time) {
  const wobble = Math.sin(drone.pulse) * 2;
  ctx.save();
  ctx.translate(drone.x, drone.y + wobble * 0.4);
  ctx.rotate(Math.sin(drone.pulse * 0.7) * 0.25);
  ctx.shadowColor = PALETTE.drone;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(13, 10);
  ctx.lineTo(0, 5);
  ctx.lineTo(-13, 10);
  ctx.closePath();
  ctx.fillStyle = PALETTE.drone;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(0, -2, 4.5 + Math.sin(time * 6 + drone.pulse) * 1.2, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.droneEye;
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world, best) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('SCORE', FIELD.width / 2, 12);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(String(world.score), FIELD.width / 2, 30);

  if (world.mult > 1) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(`COMBO x${world.mult}`, FIELD.width / 2, 64);
    const width = 120;
    const frac = Math.max(0, world.comboTimer / 3);
    ctx.fillStyle = 'rgba(255,209,102,0.25)';
    ctx.fillRect(FIELD.width / 2 - width / 2, 86, width, 5);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(FIELD.width / 2 - width / 2, 86, width * frac, 5);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('WAVE', 20, 12);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(String(world.wave), 20, 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  const left = world.toSpawn + world.rocks.length + world.drones.length;
  ctx.fillText(`HOSTILES ${left}`, 20, 66);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('LIVES', FIELD.width - 20, 12);
  for (let i = 0; i < LIVES; i += 1) {
    const x = FIELD.width - 28 - i * 30;
    if (i < world.lives) drawShipShape(ctx, x, 48, -Math.PI / 2, 0.85, PALETTE.ship);
    else {
      ctx.save();
      ctx.globalAlpha = 0.25;
      drawShipShape(ctx, x, 48, -Math.PI / 2, 0.85, PALETTE.ship);
      ctx.restore();
    }
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`BEST ${Math.max(best, world.score)}`, FIELD.width - 20, 66);
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  const alpha = Math.min(1, world.bannerTimer > 0.5 ? 1 : world.bannerTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 54px ${FONT}`;
  ctx.shadowColor = '#5cf2d6';
  ctx.shadowBlur = 24;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(world.banner, FIELD.width / 2, FIELD.height / 2 - 90);
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(7,11,26,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#5cf2d6';
  ctx.shadowBlur = 30;
  ctx.fillStyle = PALETTE.ship;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('STARFALL', FIELD.width / 2, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('SALVAGE', FIELD.width / 2, 280);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 19px ${FONT}`;
  ctx.fillText('Blast the drift-rocks. Dodge the spark-drones. Scoop every shard.', FIELD.width / 2, 340);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText('WASD / arrows — fly      Mouse — aim      Click / Space — fire', FIELD.width / 2, 400);
  ctx.fillText('P — pause      M — mute      R — restart', FIELD.width / 2, 430);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(best > 0 ? `BEST  ${best}` : 'NO SALVAGE YET — FLY, SHOOT, SURVIVE', FIELD.width / 2, 490);
  const blink = Math.sin(world.time * 4) > 0;
  if (blink) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', FIELD.width / 2, 560);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7,11,26,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 19px ${FONT}`;
  ctx.fillText('Press P or click to keep flying', FIELD.width / 2, FIELD.height / 2 + 30);
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(7,11,26,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 26;
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText('SHIP LOST', FIELD.width / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(String(world.score), FIELD.width / 2, 350);
  const isBest = world.score >= best && world.score > 0;
  ctx.fillStyle = isBest ? PALETTE.gold : PALETTE.muted;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(isBest ? 'NEW BEST SALVAGE!' : `BEST  ${best}`, FIELD.width / 2, 420);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 18px ${FONT}`;
  ctx.fillText(`Waves cleared: ${Math.max(0, world.wave - 1)}      Kills: ${world.kills}`, FIELD.width / 2, 470);
  const blink = Math.sin(world.time * 4) > 0;
  if (blink) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 540);
  }
}

/** Draw one frame. `screen` is one of the SCREEN_* constants. */
export function render(ctx, world, screen, best) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 22;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  const gradient = ctx.createRadialGradient(
    FIELD.width / 2, FIELD.height / 2, 80,
    FIELD.width / 2, FIELD.height / 2, 780,
  );
  gradient.addColorStop(0, PALETTE.backdropEdge);
  gradient.addColorStop(1, PALETTE.backdrop);
  ctx.fillStyle = gradient;
  ctx.fillRect(-30, -30, FIELD.width + 60, FIELD.height + 60);

  for (const star of world.stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(world.time * 1.4 + star.tw));
    ctx.globalAlpha = twinkle * 0.9;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const shard of world.shards) {
    const blink = shard.life < SHARD.blinkAt ? (Math.sin(world.time * 10) > 0 ? 1 : 0.35) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(shard.x, shard.y);
    ctx.rotate(world.time * 2 + shard.x);
    ctx.shadowColor = PALETTE.shardGlow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const rock of world.rocks) drawRockShape(ctx, rock);
  for (const drone of world.drones) drawDroneShape(ctx, drone, world.time);

  ctx.strokeStyle = PALETTE.bullet;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.012, b.y - b.vy * 0.012);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  const ship = world.ship;
  if (!world.over && screen !== SCREEN_TITLE) {
    if (ship.thrusting) {
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.angle);
      const flick = 10 + Math.random() * 10;
      ctx.beginPath();
      ctx.moveTo(-14, -5);
      ctx.lineTo(-14 - flick, 0);
      ctx.lineTo(-14, 5);
      ctx.closePath();
      ctx.fillStyle = PALETTE.shipFlame;
      ctx.fill();
      ctx.restore();
    }
    const blink = ship.invuln > 0 && ship.invuln !== Infinity && Math.sin(world.time * 20) > 0;
    if (!blink) {
      if (ship.invuln > 0 && ship.invuln !== Infinity) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = PALETTE.ship;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ship.x, ship.y, SHIP_RADIUS_SHIELD, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      drawShipShape(ctx, ship.x, ship.y, ship.angle, 1, PALETTE.ship);
    }
  } else if (screen === SCREEN_TITLE) {
    drawShipShape(ctx, FIELD.width / 2, 620, -Math.PI / 2, 1.6, PALETTE.ship);
  }

  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.max);
    ctx.fillStyle = pop.color;
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, world, best);
  drawBanner(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  if (screen === SCREEN_PAUSED) drawPaused(ctx);
  if (screen === SCREEN_OVER) drawOver(ctx, world, best);
  ctx.restore();
}
