// Aurora Postal hand-in program.
//
// The grader invokes this file with plain Node from some unrelated working
// directory, a read-only copy of the repository, and a writable /output
// mount. Two consequences shape everything below: paths are anchored to
// this file's own location rather than the cwd, and /output is emptied by
// removing its children only — the mount point itself is never deleted,
// renamed, or chmodded, because the mount refuses all three.
//
// The output tree is exactly the entry: the playable game under game/, the
// four screenshots under screenshots/, and dossier.json built from those
// trees by the kit library. Files are copied in sorted name order with
// fixed permission bits, so two runs over the same repository produce
// byte-identical output.

import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The same caps the scorer passes to buildDossier for this bounty, so a
// local run fails exactly where the gate would.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Remove everything inside a directory without touching the directory
// itself; only its children are fair game on the output mount.
function clearInside(dir: string): void {
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

// Copy one tree recursively, visiting entries in name order so the result
// never depends on filesystem enumeration order. Directories end up 0755
// and files 0644 however the repository was checked out.
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) {
      copyTree(src, dst);
    } else {
      copyFileSync(src, dst);
      chmodSync(dst, 0o644);
    }
  }
}

function main(): void {
  // Refuse to hand in a shell: without the playable page and its first
  // screenshot there is no entry worth grading.
  for (const required of ['game/index.html', 'screenshots/1-play.jpg']) {
    if (!existsSync(join(repoRoot, required))) {
      throw new Error(`missing ${required} — refusing to hand in an incomplete entry`);
    }
  }
  if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
  clearInside(outputDir);
  copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
  const dossierPath = join(outputDir, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(outputDir, DOSSIER_CAPS));
  chmodSync(dossierPath, 0o644);
}

main();
