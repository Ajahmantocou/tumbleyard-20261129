// TUMBLEYARD — program penyerahan entry (Node 22, stdlib saja).
// Menyalin game/ dan screenshots/ dari repo ini ke direktori keluaran lalu
// menulis dossier.json memakai pustaka make.fun yang divendor. Dijalankan
// dua kali oleh grader dan kedua run harus menghasilkan byte yang sama,
// jadi program ini tidak memakai waktu, acak, atau keadaan luar apa pun.
//
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas yang dipakai dossier: teks 160 KiB, maksimal 4 screenshot @256 KiB,
// game/ maksimal 993 entri dan 48 MiB, tiap path maksimal 1000 byte.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function checkTreeIsPlain(dir: string, label: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (!entry.isFile() && !entry.isDirectory()) {
      fail(`${label}/${entry.name} bukan file biasa (tautan atau berkas khusus tidak diizinkan)`);
    }
    if (entry.isDirectory()) checkTreeIsPlain(path, `${label}/${entry.name}`);
  }
}

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) fail('game/ tidak ditemukan');
if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) fail('screenshots/ tidak ditemukan');
checkTreeIsPlain(gameDir, 'game');

mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    fail(`dossier ditolak: ${err.message}`);
  }
  throw err;
}

console.log(`dossier.json ditulis ke ${outDir}`);
