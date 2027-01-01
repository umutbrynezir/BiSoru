import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { env } from './env.js';

const ogm = 'https://ogmmateryal.eba.gov.tr/panel/upload/etkilesimli/kitap/';
const tdv = 'https://islamansiklopedisi.org.tr/';
const folder = path.join(env.storageDir, 'source-library-v1');
const lifetime = 24 * 60 * 60 * 1000;
export const fold = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ı', 'i')
    .replace(/[’'‘-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const clean = (s: string) =>
  s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/(\p{Ll})- (\p{Ll})/gu, '$1$2')
    .trim();
const books: Record<string, string> = {
  Tarih: 'tarih',
  Edebiyat: 'tde',
  Coğrafya: 'cografya',
  Felsefe: 'felsefe',
  Biyoloji: 'biyoloji',
  Kimya: 'kimya',
  Fizik: 'fizik',
  Türkçe: 'tde',
};
const articles: Record<string, string[]> = {
  Tarih: [
    'sivas-kongresi',
    'erzurum-kongresi',
    'milli-mucadele',
    'lozan-antlasmasi',
    'mudanya-mutarekesi',
    'mondros-mutarekesi',
    'amasya-tamimi',
    'turkiye-buyuk-millet-meclisi',
    'osmanlilar',
    'istanbul',
    'fatih-sultan-mehmed',
    'malazgirt-muharebesi',
    'tanzimat',
    'karlofca-antlasmasi',
    'pasarofca-antlasmasi',
    'mohac-muharebesi',
    'caldiran-savasi',
    'selcuklular',
    'gokturkler',
    'uygurlar',
    'hunlar',
  ],
  'Din Kültürü': [
    'ahlak',
    'adalet',
    'ihlas',
    'sabir',
    'tevekkul',
    'emanet',
    'sukur',
    'tevazu',
    'israf',
    'istisare',
    'iman',
    'islam',
    'tevhid',
    'ibadet',
    'namaz',
    'oruc',
    'zekat',
    'hac',
    'abdest',
    'kader',
    'sunnet',
    'hadis',
    'kuran-i-kerim',
    'peygamber',
    'vahiy',
    'ahiret',
    'melek',
    'din',
    'kelam',
    'fikih',
    'tasavvuf',
  ],
  Edebiyat: [
    'namik-kemal',
    'sinasi',
    'fuzuli',
    'baki',
    'yunus-emre',
    'mehmed-akif-ersoy',
    'gazel',
    'kaside',
    'mesnevi',
    'divan-edebiyati',
    'halk-edebiyati',
    'roman',
    'siir',
    'aruz',
  ],
  Felsefe: [
    'felsefe',
    'bilgi',
    'mantik',
    'ahlak',
    'varlik',
    'akil',
    'metafizik',
    'farabi',
    'ibn-sina',
    'aristo',
    'eflatun',
    'gazzali',
  ],
};
export interface Page {
  url: string;
  title: string;
  checked: string;
  text: string;
}
interface RecordFile {
  url: string;
  title: string;
  checked: string;
  pages: string[];
}
const pending = new Map<string, Promise<RecordFile>>();
const recent = new Map<string, RecordFile>();
const digest = (s: string) => createHash('sha256').update(s).digest('hex');
async function retrieve(url: string, title: string, book: boolean): Promise<RecordFile> {
  const file = path.join(folder, digest(url) + '.json');
  let old = recent.get(url);
  if (!old)
    try {
      const raw = JSON.parse(await readFile(file, 'utf8'));
      if (
        raw.url === url &&
        Array.isArray(raw.pages) &&
        raw.pages.every((s: unknown) => typeof s === 'string') &&
        raw.hash === digest(JSON.stringify(raw.pages))
      )
        old = raw;
    } catch {}
  if (old && Date.now() - Date.parse(old.checked) < lifetime) {
    recent.set(url, old);
    return old;
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(11000), redirect: 'error' });
  if (!response.ok || !response.body) throw Error('Kaynak okunamadı');
  let size = 0;
  const chunks: Uint8Array[] = [];
  for await (const part of response.body) {
    size += part.length;
    if (size > 6000000) throw Error('Kaynak çok büyük');
    chunks.push(part);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  let pages: string[];
  if (book) {
    if (!raw.trim().startsWith('var textForPages')) throw Error('Kitap dizini geçersiz');
    const data = JSON.parse(raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1).replaceAll('\\&', '&'));
    if (!Array.isArray(data) || data.length < 5 || data.length > 1000 || !data.every((v) => typeof v === 'string'))
      throw Error('Kitap sayfaları geçersiz');
    pages = data.map(clean);
  } else {
    const heading = clean(raw.match(/<h1[^>]*>([^<]+)<\/h1>/i)?.[1] ?? '');
    const desc = raw.match(/<meta name="description" content="([^"]+)"/i)?.[1];
    if (!heading || !desc || !fold(heading).includes(fold(url.slice(tdv.length).split('-')[0]))) throw Error('Madde doğrulanamadı');
    title = 'TDV İslâm Ansiklopedisi · ' + heading;
    pages = [[clean(desc), ...Array.from(raw.matchAll(/<p>(.*?)<\/p>/gs), (p) => clean(p[1]))].join(' ')];
  }
  const data = { url, title, checked: new Date().toISOString(), pages, hash: digest(JSON.stringify(pages)) };
  await mkdir(folder, { recursive: true });
  const tmp = file + randomUUID() + '.tmp';
  await writeFile(tmp, JSON.stringify(data));
  await rename(tmp, file);
  recent.set(url, data);
  return data;
}
function load(url: string, title: string, book: boolean) {
  let work = pending.get(url);
  if (!work) {
    work = retrieve(url, title, book).finally(() => pending.delete(url));
    pending.set(url, work);
  }
  return work;
}
export function terms(t: string) {
  return [
    ...new Set(
      fold(t)
        .split(/[^a-z0-9]+/)
        .filter(
          (x) =>
            x.length >= 3 &&
            !/^(tarih|cografya|edebiyat|biyoloji|felsefe|kimya|fizik|kulturu|din|tyt|ayt|bir|ile|icin|konu|soru|test|mini|olustur|hazirla|hakkinda|dersi|sinif|kac|sor|gorsel|yeni|zor|olsun|ilgili|bana|tane|sorusu|konusunda|sorular|tane|tarihi|testi)$/.test(
              x,
            ),
        )
        .map((x) => x.replace(/(lar|ler)(i|in)?$/, '').slice(0, 7)),
    ),
  ].slice(0, 10);
}
export async function sources(subject: string, query: string, more: string[] = []): Promise<Page[]> {
  const slug = books[subject],
    t = fold(query);
  const tasks: Promise<Page[]>[] = [];
  if (slug) {
    const grades = subject === 'Felsefe' ? [10, 11] : [9, 10, 11, 12];
    for (const grade of grades) {
      const code = grade >= 11 && slug === 'tde' ? 'turkdiliveedebiyati' : slug;
      const base = ogm + (grade <= 10 ? 'defterim/' : 'beceri_temelli/') + grade + '/' + code + '/';
      tasks.push(
        load(base + 'mobile/javascript/search_config.js', 'MEB OGM · ' + subject + ' ' + grade, true).then((d) =>
          d.pages.map((text, i) => ({
            url: base + 'files/basic-html/page' + (i + 1) + '.html',
            title: d.title + ' · s. ' + (i + 1),
            checked: d.checked,
            text,
          })),
        ),
      );
    }
  }
  const slugs = articles[subject] ?? [];
  const wanted = [...new Set([...slugs.filter((s) => t.includes(s.split('-')[0])), ...more.filter((s) => slugs.includes(s))])];
  if (subject === 'Din Kültürü') {
    if (/ahlak|deger|erdem/.test(t)) wanted.push(...slugs.slice(0, 6));
    else if (/ibadet/.test(t)) wanted.push('namaz', 'oruc', 'zekat', 'hac');
    else if (/inanc|iman/.test(t)) wanted.push('iman', 'tevhid', 'ahiret', 'melek');
    else if (!wanted.length) wanted.push('islam', 'din');
  }
  for (const s of [...new Set(wanted)].slice(0, 8)) {
    const url = tdv + s;
    tasks.push(load(url, '', false).then((d) => [{ url, title: d.title, checked: d.checked, text: d.pages[0] }]));
  }
  const results = await Promise.allSettled(tasks);
  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}
