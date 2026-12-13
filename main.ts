// Tidewarden Squad — hex-grid pirate tactics for make.fun
// (best-turn-based-tactics-game-20261213-1600). Node 22, standard library only.
//
// The game is the static site in game/ (index.html + ES modules, no library,
// no network, all art and sound generated in code). This program hands it in:
// it copies game/ and screenshots/ beside this file into the output folder
// (MAKEFUN_OUTPUT_DIR, default /output) and writes dossier.json there with the
// vendored make.fun library — the summary the judge reads.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: serve game/ with any static server and open index.html.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Preflight: fail loudly and specifically before copying anything, so a local
// run tells us exactly which required piece is missing or oversized.
const problems: string[] = [];
const need = (rel: string, what: string) => {
  if (!existsSync(join(here, rel))) problems.push(`missing ${rel} (${what})`);
};
need('game/index.html', 'game entry point');
for (const mod of ['main.js', 'data.js', 'hex.js', 'units.js', 'ai.js', 'render.js', 'hud.js', 'audio.js']) {
  need(join('game', 'src', mod), 'game module');
}
need('vendor/makefun-game.ts', 'vendored dossier library');
const shotsDir = join(here, 'screenshots');
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  problems.push(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
}
for (const shot of shots) {
  const bytes = statSync(join(shotsDir, shot)).size;
  if (bytes > 262144) problems.push(`screenshots/${shot} is ${bytes} bytes (max 262144)`);
}
if (problems.length > 0) {
  console.error('Tidewarden Squad preflight failed:\n - ' + problems.join('\n - '));
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// The scorer's caps: dossier text budget plus the screenshot/game limits the
// grader enforces, mirrored here so a local run refuses what it would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Tidewarden Squad: game/ + ${shots.length} screenshots copied to ${out}, dossier.json written.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Dossier refused: ' + err.message);
    process.exit(1);
  }
  throw err;
}
