// Starfall Salvage: the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, mkdirSync, openSync, readSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

/** The files under a directory, walked recursively (no symlinks followed). */
function walk(dir: string, rel = ''): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  let entries;
  try {
    entries = readdirSync(join(dir, rel), { withFileTypes: true });
  } catch {
    fail(`${rel === '' ? dir : join(dir, rel)} cannot be read`);
  }
  for (const entry of entries!) {
    const child = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) found.push(...walk(dir, child));
    else if (entry.isFile()) found.push({ path: child, bytes: statSync(join(dir, child)).size });
    else fail(`game/${child} is a symbolic link or special file (game/ holds plain files only)`);
  }
  return found;
}

// --- pre-flight: the refusals buildDossier makes most often, in plain words ---
const gameDir = join(here, 'game');
if (!existsSync(join(gameDir, 'index.html'))) {
  fail('game/index.html is missing (the page a browser opens, at game/\'s root)');
}
const gameFiles = walk(gameDir);
if (gameFiles.length > 993) fail(`game/ has ${gameFiles.length} files (max 993)`);
const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
if (gameBytes > 50331648) fail(`game/'s files come to ${gameBytes} bytes (max 50,331,648)`);

const shotsDir = join(here, 'screenshots');
if (!existsSync(shotsDir)) fail('screenshots/ is missing (it holds your PNG or JPEG screenshots)');
const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
if (shots.length === 0) fail('screenshots/ holds no image (the first by name is the cover)');
if (shots.length > DOSSIER_MAX_IMAGES) {
  fail(`screenshots/ has ${shots.length} files (max ${DOSSIER_MAX_IMAGES}): ${shots.join(', ')}`);
}
for (const name of shots) {
  const size = statSync(join(shotsDir, name)).size;
  if (size > DOSSIER_MAX_BYTES) fail(`screenshots/${name} is ${size} bytes (max ${DOSSIER_MAX_BYTES})`);
  const head = new Uint8Array(8);
  const fd = openSync(join(shotsDir, name), 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (!isPng && !isJpeg) fail(`screenshots/${name} is neither a PNG nor a JPEG`);
}

// --- copy and write the dossier ------------------------------------------------
mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: DOSSIER_MAX_IMAGES, max_bytes: DOSSIER_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) fail(`no dossier.json written: ${err.message}`);
  throw err;
}

console.log(
  `main.ts: handed in ${gameFiles.length} game files (${gameBytes} bytes) and ${shots.length} screenshots -> ${out}`,
);
