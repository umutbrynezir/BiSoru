// PDF.js işçisi ve yazı tipi dosyaları kendi alan adımızdan sunulur.
import { cpSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const from = path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
const to = path.resolve(import.meta.dirname, '../public/pdfjs');
mkdirSync(to, { recursive: true });
cpSync(path.join(from, 'build/pdf.worker.min.mjs'), path.join(to, 'pdf.worker.min.mjs'));
for (const d of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) cpSync(path.join(from, d), path.join(to, d), { recursive: true });
