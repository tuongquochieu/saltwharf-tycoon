// Saltwharf hand-in (Node 22, standard library only).
//
// The game is the game/ folder beside this file: plain static files a
// desktop browser loads offline (index.html, ES modules under game/src/
// and the panel styles inline in the page; no library, no network).
// This program copies game/ and screenshots/ to /output and writes
// /output/dossier.json with the vendored make.fun library, exactly as
// the bounty asks.
//
// Play locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for
// /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps, mirrored so a local run fails exactly where the
// scorer would: dossier text size, screenshot count and size, game
// file count, total game bytes and path length.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

/** Every cap the handed-in tree breaks, one line each, then the library's own refusal. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const walk = (rel: string): { files: { path: string; bytes: number }[]; entries: number } => {
    const files: { path: string; bytes: number }[] = [];
    let entries = 0;
    const stack = [rel];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      let names: string[];
      try {
        names = readdirSync(join(dir, cur));
      } catch {
        found.push(`dossier: ${cur}/ cannot be read`);
        continue;
      }
      for (const name of names) {
        const path = cur === '' ? name : `${cur}/${name}`;
        entries += 1;
        const st = lstatSync(join(dir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${path} is a link or special file (plain files only)`);
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
          found.push(`dossier cap: ${path} is a path of ${Buffer.byteLength(path)} bytes (max ${caps.game_path_max_bytes})`);
        }
      }
    }
    return { files, entries };
  };

  const game = walk('game');
  if (game.entries > (caps.game_max_files ?? Infinity)) {
    found.push(`dossier cap: game/ has ${game.entries} files and directories (max ${caps.game_max_files})`);
  }
  const gameBytes = game.files.reduce((sum, f) => sum + f.bytes, 0);
  if (gameBytes > (caps.game_max_bytes ?? Infinity)) {
    found.push(`dossier cap: game/'s files come to ${gameBytes} bytes (max ${caps.game_max_bytes})`);
  }
  const index = game.files.find((f) => f.path === 'game/index.html');
  if (!index) found.push('dossier: game/index.html is missing');
  else if (index.bytes > 1048576) found.push(`dossier cap: game/index.html is ${index.bytes} bytes (max 1048576)`);

  const shots = walk('screenshots').files.filter((f) => !f.path.split('/').pop()!.startsWith('.'));
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > (caps.screenshots?.max ?? 4)) {
    found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots?.max})`);
  }
  for (const shot of shots) {
    if (shot.bytes > (caps.screenshots?.max_bytes ?? 262144)) {
      found.push(`dossier cap: ${shot.path} is ${shot.bytes} bytes (max ${caps.screenshots?.max_bytes})`);
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
