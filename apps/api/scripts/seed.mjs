import PDFDocument from 'pdfkit';
import { createRequire } from 'node:module';
import { createWriteStream, statSync, mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { finished } from 'node:stream/promises';
import { env } from '../dist/env.js';
import { PrismaService } from '../dist/prisma.service.js';
import { DAILY, TESTS } from './content.mjs';

const fonts = path.join(path.dirname(createRequire(import.meta.url).resolve('dejavu-fonts-ttf/package.json')), 'ttf');
const PER_PAGE = 2;

async function render(test, file) {
  const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: test.title, Author: 'BiSoru' } });
  const out = createWriteStream(file);
  doc.pipe(out);
  doc.registerFont('r', path.join(fonts, 'DejaVuSans.ttf')).registerFont('b', path.join(fonts, 'DejaVuSans-Bold.ttf'));
  const pages = Math.ceil(test.questions.length / PER_PAGE);
  test.questions.forEach(([body, options], i) => {
    const slot = i % PER_PAGE;
    if (!slot) {
      if (i) doc.addPage();
      for (let y = 60; y < 800; y += 24) doc.rect(18, y, 10, 4).fill('#0F172A');
      doc.font('b').fontSize(11).fillColor('#2563EB').text('BiSoru', 56, 36);
      doc.font('r').fontSize(9).fillColor('#475569').text(test.title, 56, 38, { width: 484, align: 'right' });
      doc.moveTo(56, 58).lineTo(540, 58).lineWidth(0.8).stroke('#CBD5E1');
      doc.fontSize(8).fillColor('#64748B').text(`Sayfa ${i / PER_PAGE + 1} / ${pages}`, 56, 806, { width: 484, align: 'right', lineBreak: false });
    }
    const top = 84 + slot * 360;
    doc.font('b').fontSize(12).fillColor('#0F172A').text(`${i + 1}.`, 56, top);
    doc.font('r').fontSize(11.5).text(body, 82, top, { width: 456, lineGap: 4 });
    doc.moveDown(0.8);
    options.forEach((o, k) => {
      const y = doc.y;
      doc.font('b').fontSize(11).text(`${'ABCDE'[k]})`, 82, y);
      doc.font('r').text(o, 106, y, { width: 430 });
      doc.moveDown(0.35);
    });
  });
  doc.end();
  await finished(out);
  return pages;
}

const db = new PrismaService();
mkdirSync(path.join(env.storageDir, 'pdf'), { recursive: true });
for (const t of TESTS) {
  if (await db.resource.findFirst({ where: { title: t.title, publisher: 'BiSoru' } })) continue;
  const fileKey = `pdf/${randomUUID()}.pdf`;
  const file = path.join(env.storageDir, fileKey);
  const pageCount = await render(t, file);
  await db.resource.create({
    data: {
      title: t.title, description: t.description, kind: t.kind, exam: 'TYT', subject: t.subject, difficulty: t.difficulty, publisher: 'BiSoru', year: 2026,
      visibility: 'PUBLIC', license: 'BiSoru tarafından üretilen özgün içerik', questionCount: t.questions.length, fileKey, fileSize: statSync(file).size, pageCount,
      questions: { create: t.questions.map(([, , answer, topic, subject], i) => ({ number: i + 1, answer, topic, subject: subject ?? t.subject, page: Math.floor(i / PER_PAGE) + 1 })) },
    },
  });
  console.log('Eklendi:', t.title);
}
await db.dailyQuestion.createMany({ data: DAILY.map(([subject, topic, body, options, answer, explanation]) => ({ subject, topic, body, options, answer, explanation })), skipDuplicates: true });
// BiSoru'nun açık tartışmaları. Sabit kimlikler sayesinde kaldırılan konular yeniden açılmaz.
const discussions = [
  ['deneme', 'yks', 'TYT denemesinde süreyi nasıl bölüşüyorsun?', 'İlk hangi testten başlıyorsun? Türkçeye, matematiğe ve diğer testlere kaç dakika ayırdığını paylaş.\n\nPlanın aksadığında hangi soruları ikinci tura bırakıyorsun?'],
  ['kisa-yol', 'matematik', '1’den 100’e kadar tek sayıların toplamını nasıl bulursun?', 'Tek tek toplamadan aynı sonuca kaç farklı yoldan ulaşabiliriz? Bir şekil çizerek ya da sayıları eşleştirerek başlayabilirsin.\n\nYöntemini ilk n tek sayının toplamına nasıl uyarlarsın?'],
  ['paragraf', 'turkce-edebiyat', 'Paragraf sorularında önce kökü mü okuyorsun, metni mi?', 'İki yöntemi de denediysen hangisinde daha az geri dönüş yaptığını anlat. Özellikle “çıkarılamaz” sorularında neye dikkat ediyorsun?'],
  ['kaynak', 'kaynak', 'Temelini güçlendirirken hangi kaynak işine yaradı?', 'Dersin adını, başlarken seviyeni ve sana en çok fayda sağlayan özelliği yaz. Benzer seviyedeki birine kitaba nereden başlamasını önerirsin?'],
  ['tekrar', 'sohbet', 'Yanlış yaptığın soruları ne zaman tekrar çözüyorsun?', 'Denemeden sonra yanlışlarına hemen mi dönüyorsun, birkaç gün bekliyor musun? Hatayı tekrarlamamak için tuttuğun kısa bir notu örnek verebilirsin.'],
];
await db.thread.createMany({
  data: discussions.map(([slug, category, title, body], index) => ({
    id: 'bisoru-' + (index + 1) + '-' + slug, category, title, body,
  })),
  skipDuplicates: true,
});
await db.$disconnect();
