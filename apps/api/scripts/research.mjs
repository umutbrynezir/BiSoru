// Resmî bağlantılardan yerel arama dizinini günceller. Soru metinlerini saklamaz.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
const folder = path.resolve(import.meta.dirname, '../storage/research');
mkdirSync(folder, { recursive: true });
const load = (file) => JSON.parse(readFileSync(path.join(import.meta.dirname, file + '.json'), 'utf8'));
const curl = async (url, range) => {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !['www.osym.gov.tr', 'dokuman.osym.gov.tr', 'ttkb.meb.gov.tr'].includes(u.hostname))
    throw Error('host');
  return (
    await promisify(execFile)(
      process.platform === 'win32' ? 'curl.exe' : 'curl',
      ['-q', '-fsS', '--max-time', range ? '30' : '40', '--max-filesize', '65000000', ...(range ? ['--range', range] : []), u.href],
      { encoding: 'buffer', maxBuffer: 66000000, windowsHide: true },
    )
  ).stdout;
};
async function parallel(items, count, fn) {
  let i = 0;
  await Promise.all(
    Array.from({ length: count }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}
const flat = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i').replace(/\s+/g, ' ').trim();
let incomplete = false;
const urls = new Map();
async function discover({ year, type, url }) {
  if (url.endsWith('.pdf')) {
    urls.set(url, { year, type, url });
    return;
  }
  try {
    const html = (await curl(url)).toString();
    if (!html.match(/<title>(.*?)<\/title>/i)?.[1].includes(String(year))) throw Error('sayfa');
    for (const [, href, label] of html.matchAll(
      /<a\b[^>]*?href="\s*(https?:\/\/dokuman\.osym\.gov\.tr\/[^"]+?\.pdf)\s*"[^>]*>([\s\S]*?)<\/a>/gi,
    )) {
      const title = flat(label.replace(/<[^>]*>/g, ' '));
      if (
        /yasakli|izinli-belgeler/i.test(href) ||
        (/kapak|aciklama|kilavuz|cevap anahtari$/.test(title) && !/(soru|testi|kitapcik)/.test(title))
      )
        continue;
      if (
        type === 'ÖSS' &&
        year < 2006 &&
        !/soru \d|matematik|biyoloji|fizik|kimya|turkce|felsefe|tarih|cografya|sayisal bolum|sozel bolum|oss soru/.test(title)
      )
        continue;
      const link = href.replace(/^http:/, 'https:');
      const test = type === 'YKS' ? (/tyt/i.test(link + title) ? 'TYT' : /ayt/i.test(link + title) ? 'AYT' : 'YDT') : type;
      urls.set(link, { year, type: test, url: link });
    }
  } catch {
    incomplete = true;
    console.log('Sayfa okunamadı', year, type);
  }
}
const previous = process.argv.includes('--refresh')
  ? []
  : existsSync(path.join(folder, 'manifest.json'))
    ? JSON.parse(readFileSync(path.join(folder, 'manifest.json'), 'utf8'))
    : [];
for (const row of previous) urls.set(row.url, row);
if (!process.argv.includes('--meb')) await parallel(load('booklets'), 4, discover);
const programs = Object.entries(load('programs'))
  .reverse()
  .map(([y, url]) => ({ year: Number(y), type: 'MEB', url }));
const stamp = (url) => createHash('sha256').update(url).digest('hex').slice(0, 18);
const write = (name, bytes) => {
  writeFileSync(name + '.tmp', bytes);
  renameSync(name + '.tmp', name);
};
async function index(row) {
  const { year, type, url } = row;
  const file = path.join(folder, stamp(url) + '.json');
  if (existsSync(file) && !process.argv.includes('--refresh')) return;
  let pdf, task;
  try {
    const meb = type === 'MEB';
    let bytes;
    if (meb) {
      const { stdout } = await promisify(execFile)(
        process.platform === 'win32' ? 'curl.exe' : 'curl',
        ['-q', '-fsSI', '--max-time', '15', url],
        { windowsHide: true },
      );
      const size = Number(stdout.match(/content-length:\s*(\d+)/i)?.[1]);
      if (!size || size > 65e6) throw Error('size');
      const step = 2500000,
        parts = [];
      await parallel(
        Array.from({ length: Math.ceil(size / step) }, (_, i) => i),
        3,
        async (i) => {
          const end = Math.min((i + 1) * step, size) - 1;
          const chunk = await curl(url, i * step + '-' + end);
          if (chunk.length !== end - i * step + 1) throw Error('range');
          parts[i] = chunk;
        },
      );
      bytes = Buffer.concat(parts);
    } else bytes = await curl(url);
    if (!bytes.subarray(-2048).includes('%%EOF') || !bytes.subarray(0, 1024).includes('%PDF')) throw Error('pdf');
    task = getDocument({ data: new Uint8Array(bytes), verbosity: 0, isEvalSupported: false });
    pdf = await task.promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const text = (await page.getTextContent()).items
        .map((r) => r.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      const body = flat(text);
      if (body.length > 90) {
        if (meb) pages.push([i, text]);
        else {
          const words = [...new Set((body.match(/[a-z]{3,}/g) ?? []).map((w) => w.slice(0, 7)))].sort().join(' ');
          if (words.length > 35) pages.push([i, words, body.split('?').length - 1, body.length]);
        }
      }
      page.cleanup();
    }
    if (!pages.length) throw Error('metin');
    write(file, JSON.stringify({ ...row, total: pdf.numPages, pages, checked: new Date().toISOString() }));
  } catch (e) {
    incomplete = true;
    console.log('Atlandı', year, type, e.code || e.message.slice(0, 20));
  } finally {
    await task?.destroy();
  }
}
if (!process.argv.includes('--meb')) {
  const list = Array.from(urls.values());
  write(path.join(folder, 'manifest.json'), JSON.stringify(list, null, 2));
  console.log('Kitapçık bağlantıları', list.length);
  await parallel(list, 5, index);
}
if (!process.argv.includes('--osym')) await parallel(programs, 2, index);
if (incomplete) process.exitCode = 2;
console.log('Dizin hazır.');
