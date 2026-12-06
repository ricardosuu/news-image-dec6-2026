// news-image-20261206 entry (Node 22, standard library only).
//
// The entry is a newspaper front page, entry.png beside this file, summing
// up the world news of Sunday 6 December 2026. This program copies it to
// the output directory. It runs with no network and writes the same bytes
// on every run.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const src = new URL('./entry.png', import.meta.url);
const dst = join(outDir, 'entry.png');

checkPicture(src);
mkdirSync(outDir, { recursive: true });
copyFileSync(src, dst);
verifyCopy(src, dst);

// After the copy, confirm the output is byte-for-byte the source: a
// partial or stale copy would silently break the "runs twice, same bytes"
// rule, so check it here and fail loudly instead of passing a bad file.
function verifyCopy(from: URL, to: string): void {
  const a = readFileSync(from);
  const b = readFileSync(to);
  if (a.length !== b.length || !a.equals(b)) {
    throw new Error(`main.ts: output ${to} does not match entry.png`);
  }
}

// ---- local gate preview: warn on stderr when entry.png breaks a limit ----
// The real gate runs on the server; this only mirrors its size rules so a
// bad picture is caught before submitting. A warning never stops the copy.

function checkPicture(file: URL): void {
  const path = file.pathname;
  const bytes = statSync(path).size;
  const head = readFileSync(path).subarray(0, 64);
  const problems: string[] = [];
  if (bytes > 1048576) {
    problems.push(`entry.png is ${bytes} bytes (max 1048576)`);
  }
  const size = pngSize(head);
  if (size === null) {
    problems.push('entry.png is not a PNG I can read (expected the PNG signature + IHDR)');
  } else if (size.width > 1024 || size.height > 1024) {
    problems.push(`entry.png is ${size.width}x${size.height} pixels (max 1024x1024)`);
  }
  for (const p of problems) console.error(`main.ts: warning: ${p}`);
  if (problems.length === 0 && existsSync(path)) {
    console.error(
      `main.ts: entry.png OK (${bytes} bytes, ${size!.width}x${size!.height} pixels)`,
    );
  }
}

// Width and height from a PNG's IHDR chunk, or null when the bytes are not
// a PNG (magic + IHDR type at the expected offsets).
function pngSize(b: Uint8Array): { width: number; height: number } | null {
  const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || !magic.every((v, i) => b[i] === v)) return null;
  if (String.fromCharCode(...b.subarray(12, 16)) !== 'IHDR') return null;
  const u32 = (at: number): number =>
    ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  return { width: u32(16), height: u32(20) };
}
