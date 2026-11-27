// Gobble Dash: The Great Thanksgiving Escape — the entry program.
// Node 22, standard library only. It copies this directory's game/ and
// screenshots/ into /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library.
//
// The program never deletes the output directory itself: the grader's
// /output is a mount point, and removing it fails the run. It only creates
// the directory and copies files into it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Count the files and bytes under a directory, so the run can report them.
function countTree(dir) {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      const sub = countTree(path);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files += 1;
      bytes += stats.size;
    }
  }
  return { files, bytes };
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// Report what was handed in, so a run's log shows the entry is complete
// without opening the output directory: file counts, dossier size, and the
// dossier hash the two grader runs must agree on.
const gameCount = countTree(join(out, 'game'));
const shotCount = countTree(join(out, 'screenshots'));
const dossierHash = createHash('sha256').update(readFileSync(join(out, 'dossier.json'))).digest('hex');
console.log(
  `Gobble Dash handed in: game/ ${gameCount.files} files, ${gameCount.bytes} bytes; ` +
  `screenshots/ ${shotCount.files} files, ${shotCount.bytes} bytes; ` +
  `dossier.json ${dossier.length} bytes, sha256 ${dossierHash}`,
);
