import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '../storage/research');
type Document = { type: string; year: number; url: string; checked: string; pages: [number, string, number?, number?][] };
const fold = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
let cache: Document[] = [];
let until = 0;
function catalog() {
  if (Date.now() < until) return cache;
  if (!existsSync(dir)) return [];
  cache = [];
  for (const file of readdirSync(dir).filter((f) => /^[0-9a-f]{18}\.json$/.test(f))) {
    try {
      const d = JSON.parse(readFileSync(path.join(dir, file), 'utf8')) as Document;
      if (!/^https:\/\/(ttkb\.meb\.gov\.tr|dokuman\.osym\.gov\.tr)\//.test(d.url) || !d.pages.length) continue;
      cache.push(d);
    } catch {
      continue;
    }
  }
  until = Date.now() + 60000;
  return cache;
}
// İlk sayfadaki içindekiler tablosundan alınan bölüm başlangıçları, fiziksel PDF sayfaları.
const bounds: Record<number, number[]> = {
  2027: [4, 51, 74, 104, 117, 148, 177, 202, 222, 245, 291],
  2026: [4, 51, 75, 112, 124, 155, 183, 207, 227, 271, 317],
  2025: [4, 51, 75, 112, 124, 155, 183, 207, 227, 271, 317],
  2024: [4, 51, 75, 105, 117, 148, 176, 200, 220, 264, 310],
  2023: [4, 47, 66, 94, 105, 133, 158, 180, 199, 230, 271],
  2022: [4, 51, 75, 105, 117, 148, 200, 223, 243, 287, 333],
};
const subjects = ['Edebiyat', 'Din Kültürü', 'Tarih', 'Coğrafya', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Felsefe', 'Yabancı Dil'];
const synonyms: Record<string, string[]> = {
  denklem: ['denklem', 'esitsiz'],
  paragraf: ['metin', 'parca', 'anlatim'],
  problem: ['problem', 'yuzde', 'oran'],
  yazim: ['yazim', 'imla'],
  noktalama: ['noktalama', 'virgul'],
  'sozcukte anlam': ['kelime', 'sozcuk'],
  'cumlede anlam': ['cumle'],
  turev: ['turev'],
  sayilar: ['sayi', 'tamsayi'],
  reading: ['reading', 'passage'],
  vocabulary: ['vocabulary', 'words'],
  grammar: ['grammar', 'tense'],
};
function terms(topic: string) {
  const t = fold(topic);
  const raw = (t.match(/[a-z]{3,}/g) ?? []).filter((s) => !['ile', 'bir', 'icin', 'giris', 'temel'].includes(s));
  return [
    ...new Set([
      ...raw.map((s) => s.replace(/(lar|ler)(i|in)?$/, '').slice(0, 6)),
      ...Object.entries(synonyms).flatMap(([k, v]) => (t.includes(k) ? v : [])),
    ]),
  ]
    .filter((s) => s.length >= 3)
    .slice(0, 8);
}
export type Selection = { topic: string; exam: string; subject: string; year: number; from: number; legacy: boolean };
export function summary(refresh = false) {
  if (refresh) until = 0;
  const docs = catalog(),
    books = docs.filter((d) => d.type !== 'MEB'),
    programs = docs.filter((d) => d.type === 'MEB' && bounds[d.year]);
  return {
    books: books.length,
    pages: books.reduce((n, b) => n + b.pages.length, 0),
    years: [...new Set(books.map((d) => d.year))].sort(),
    programs: programs.map((p) => p.year).sort(),
  };
}
export function research(d: Selection) {
  const docs = catalog(),
    keys = terms(d.topic);
  const program = docs.find((s) => s.type === 'MEB' && s.year === d.year);
  const index = subjects.indexOf(d.subject === 'Türkçe' ? 'Edebiyat' : d.subject === 'Geometri' ? 'Matematik' : d.subject);
  const r = bounds[d.year];
  const hits = (text: string) => keys.filter((k) => text.includes(k)).length;
  const chapters = program && r && index >= 0 ? program.pages.filter(([p]) => p >= r[index] && p < r[index + 1]) : [];
  const scored = chapters
    .map(([page, text]) => {
      const lines = text
        .split(/(?<=[.!?])\s+|(?=\b\d{1,2}\.\d\.\d+\.)/g)
        .map((s) => s.trim())
        .filter((s) => s.length > 20);
      const matches = lines
        .map((line) => ({ line, score: hits(fold(line)) }))
        .filter((m) => m.score > 0)
        .sort((a, b) => b.score - a.score);
      const line = (
        matches.find((m) => /çözer|yorumlar|kullanır|açıklar|belirler|kavrar|hesaplar|bulur|uygular|ilişkilendirir/i.test(m.line))
          ?.line ??
        matches[0]?.line ??
        ''
      ).replace(/^\d{1,3}\s+/, '');
      const at = keys.map((k) => fold(line).indexOf(k)).find((i) => i >= 0) ?? 0;
      return {
        page,
        score: matches.reduce((a, m) => a + m.score, 0),
        excerpt: line
          .slice(Math.max(0, at - 45), at + 115)
          .split(/\s+/)
          .slice(0, 20)
          .join(' '),
      };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score);
  const books = docs
    .filter(
      (b) =>
        b.year >= d.from &&
        b.year <= d.year &&
        (b.type === d.exam || (d.legacy && (b.type === 'ÖSS' || b.type === (d.exam === 'TYT' ? 'YGS' : 'LYS')))),
    )
    .filter((b) => b.type !== 'YDT' || /ing/i.test(b.url));
  const patterns = [
    ['hangi', 'Seçenekleri karşılaştırma'],
    ['kact', 'Sayısal sonuç'],
    ['yargi', 'Yargı değerlendirme'],
    ['ulas', 'Çıkarım'],
    ['grafik', 'Grafik okuma'],
    ['tablo', 'Tablo okuma'],
    ['passage', 'Metin yorumlama'],
  ] as const;
  const counts = new Map<string, number>();
  const found = books
    .map((b) => {
      const matches = b.pages
        .map(([page, text]) => ({ page, n: hits(text) }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n);
      for (const [, text] of b.pages)
        if (hits(text)) for (const [stem, label] of patterns) if (text.includes(stem)) counts.set(label, (counts.get(label) ?? 0) + 1);
      return { year: b.year, type: b.type, url: b.url, page: matches[0]?.page ?? 1, count: matches.length, pages: b.pages.length };
    })
    .sort((a, b) => b.year - a.year || b.count - a.count);
  return {
    program:
      program && chapters.length
        ? {
            url: program.url,
            page: scored[0]?.page ?? chapters[0][0],
            matches: scored.length,
            excerpt: scored[0]?.excerpt ?? '',
            pages: chapters.length,
          }
        : null,
    patterns: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 4),
    books: found,
    terms: keys,
    years: [...new Set(found.map((b) => b.year))],
    total: found.reduce((n, b) => n + b.pages, 0),
    matched: found.reduce((n, b) => n + b.count, 0),
    checked: program?.checked ?? books[0]?.checked ?? null,
  };
}
