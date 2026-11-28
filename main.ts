// Lullock's hand-in: copy game/ and screenshots/ beside this file into
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and write
// /output/dossier.json with the house library, buildDossier, from
// vendor/makefun-game.ts. Node 22, standard library only, no network.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps (gate.json): game/ at most 993 files and 48 MiB,
// screenshots/ at most 4 files of 256 KiB, dossier text at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listProblems(out).map((line) => `  ${line}`).join('\n'));
  process.exitCode = 1;
}

/**
 * A short list of what buildDossier would refuse, so a local run shows
 * every problem at once instead of stopping at the first one.
 */
function listProblems(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      entries += 1;
      const st = lstatSync(join(path, entry.name));
      if (!st.isFile() && !st.isDirectory()) {
        found.push(`game/${childRel} is not a plain file or directory`);
      } else if (st.isFile()) {
        bytes += st.size;
        if (Buffer.byteLength(childRel) > 1000) found.push(`game/${childRel} path is over 1000 bytes`);
      } else {
        walk(join(path, entry.name), childRel);
      }
    }
  };
  if (!existsSync(gameDir)) found.push('game/ is missing');
  else walk(gameDir, '');
  if (entries > 993) found.push(`game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`game/ is ${bytes} bytes (max 50331648)`);
  if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html is missing');

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > 4) found.push(`screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`screenshots/${name} is ${size} bytes (max 262144)`);
    }
  }
  return found.length > 0 ? found : ['(no further problem found by this listing)'];
}
