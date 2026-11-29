// Ember Clash — a two-player fighting game handed in by this program.
// game/ is plain static files (an HTML page and ES modules, no library and no
// network request); this file copies game/ and screenshots/ beside it into the
// output directory and writes out/dossier.json with the kit's vendored
// buildDossier, which the judge reads as the game's summary. Node 22.18+ runs
// this TypeScript as it is; outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
console.log(`ember-clash: writing the entry to ${out}`);

// The scorer's caps: only text_max_bytes shapes the dossier's bytes, while the
// rest refuse an entry the gate would refuse (screenshot count and size, the
// game tree's files and bytes, the longest path).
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
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // The grader keeps a run's output from you, so print the refusal here: a
  // local run is where the entrant reads what the gate would have rejected.
  console.error(`main.ts: no dossier.json written: ${error.message}`);
  process.exitCode = 1;
}
