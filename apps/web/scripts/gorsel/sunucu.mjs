// Sayfa başlıklarındaki üç boyutlu görselleri üretir. Ekran kartı gerekir.
// 1) node apps/web/scripts/gorsel/sunucu.mjs   2) http://localhost:5599 adresini tarayıcıda aç, bitmesini bekle.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const out = path.resolve(import.meta.dirname, '../../public/gorsel');
createServer((q, r) => {
  const name = new URL(q.url, 'http://x').searchParams.get('ad');
  if (q.method === 'POST' && /^[a-z]+$/.test(name ?? '') && q.headers.origin === 'http://localhost:5599') {
    const parts = [];
    q.on('data', (d) => parts.push(d)).on('end', () => { writeFileSync(path.join(out, `${name}.webp`), Buffer.concat(parts)); r.end('ok'); });
  } else r.setHeader('content-type', 'text/html; charset=utf-8').end(readFileSync(path.join(import.meta.dirname, 'sahne.html')));
}).listen(5599, '127.0.0.1', () => console.log('http://localhost:5599'));
