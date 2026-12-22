// main.ts (Node 22, standard library only): hands in The Still Hour for the make.fun escape room
// bounty. The game itself is game/, plain static files a desktop browser opens offline
// (game/index.html, its ES modules under game/src/ and the painted backdrop under game/art/).
// This program copies game/ and screenshots/ from beside it into the output directory, sets the
// modes the grader expects (files 0644, directories 0755) and writes dossier.json, the summary
// the judge reads, with the vendored make.fun library.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps for this bounty: at most 4 screenshots of 256 KiB, 993 game files, 48 MiB. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copies one directory from beside main.ts into the output, if it exists. */
function handIn(name: string): void {
  const from = join(here, name);
  mkdirSync(join(out, name), { recursive: true });
  if (existsSync(from)) cpSync(from, join(out, name), { recursive: true });
}

/** Gives every file under dir mode 0644 and every directory 0755, as the grader requires. */
function settleModes(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      settleModes(path);
    } else if (lstatSync(path).isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

mkdirSync(out, { recursive: true });
handIn('game');
handIn('screenshots');
settleModes(join(out, 'game'));
settleModes(join(out, 'screenshots'));

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
  chmodSync(join(out, 'dossier.json'), 0o644);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; the grader keeps a run's output private, so say
  // plainly what was refused and fail, which a local run shows before anything is submitted.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
