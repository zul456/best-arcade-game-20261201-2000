// Every tuning number and colour for Starfall Salvage, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 15,
  accel: 1500,
  maxSpeed: 430,
  drag: 0.92,
  fireCooldown: 0.15,
  bulletSpeed: 780,
  invulnerable: 2,
};

export const LIVES = 3;

export const ROCK = {
  minRadius: 14,
  maxRadius: 30,
  minSpeed: 40,
  maxSpeed: 120,
  /** Rocks drift in from off-screen and wrap around the field edges. */
  spawnMargin: 40,
};

export const DRONE = {
  radius: 13,
  chase: 100,
  chasePerWave: 6,
  chaseMax: 230,
  hp: 2,
  /** Drones only start appearing from this wave on. */
  firstWave: 2,
};

export const SHARD = {
  radius: 7,
  magnet: 150,
  magnetSpeed: 340,
  life: 12,
  /** Seconds of life left when a shard starts blinking before it expires. */
  blinkAt: 3,
  value: 10,
};

export const BULLET = { radius: 4, life: 0.9 };

export const WAVE = {
  baseCount: 4,
  perWave: 2,
  spawnInterval: 1.1,
  intervalPerWave: 0.06,
  minInterval: 0.35,
  /** Seconds the "WAVE N" banner stays up at the start of a wave. */
  banner: 2.5,
};

export const COMBO = {
  /** Seconds without scoring before the combo resets. */
  window: 3,
  /** Combo hits per multiplier level. */
  perLevel: 6,
  maxMult: 5,
};

export const SCORE = { rock: 25, drone: 50, waveBonus: 50 };

export const PALETTE = {
  backdrop: '#070b1a',
  backdropEdge: '#0d1330',
  star: '#cdd7ff',
  ship: '#5cf2d6',
  shipFlame: '#ffb347',
  bullet: '#ffe66d',
  rock: '#b8a6e8',
  rockEdge: '#7d6bb0',
  drone: '#ff5d73',
  droneEye: '#ffd166',
  shard: '#7ee081',
  shardGlow: '#b7f5c0',
  particle: '#ffffff',
  panel: '#101736',
  text: '#eef1ff',
  muted: '#8b93b8',
  danger: '#ff5d73',
  gold: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-salvage.best';
