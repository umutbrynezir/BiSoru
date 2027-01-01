// Sayfa zeminindeki sınav kâğıdı desenini üretir: node apps/web/scripts/optik-desen.mjs
// Dosya maske olarak kullanılır, rengi CSS verir. Buradaki saydamlıklar çizgi ağırlığını belirler.
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const W = 920, H = 780, out = [];
const add = (s) => out.push(s);
const text = (x, y, t, size, { w = 600, o = 0.8, a = 'middle', extra = '' } = {}) => add(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill-opacity="${o}" text-anchor="${a}" ${extra}>${t}</text>`);
const line = (d, w = 1.1, o = 0.8) => add(`<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`);
const bubble = (x, y, r, t, on) => {
  add(`<circle cx="${x}" cy="${y}" r="${r}" fill="#000" fill-opacity="${on ? 0.5 : 0}" stroke="#000" stroke-width="1.1" stroke-opacity=".9"/>`);
  if (!on) text(x, y + r * 0.36, t, r * 0.95, { o: 0.7 });
};

function block(x, y, title, first, answers) {
  const step = 34, w = 236, h = 48 + answers.length * step;
  add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="#000" stroke-width="1.2" stroke-opacity=".75"/>`);
  line(`M${x} ${y + 34}h${w}`, 1, 0.6);
  text(x + 16, y + 22, title, 12.5, { a: 'start', w: 700 });
  answers.forEach((a, r) => {
    const cy = y + 58 + r * step;
    add(`<rect x="${x - 26}" y="${cy - 3}" width="14" height="6" fill-opacity=".75"/>`);
    text(x + 38, cy + 4.5, first + r, 12.5, { a: 'end', w: 700 });
    for (let k = 0; k < 5; k++) bubble(x + 66 + k * 36, cy, 11.5, 'ABCDE'[k], k === a);
  });
}
block(50, 30, 'TÜRKÇE', 1, [2, 0, 3, 1, 4, 2, 0, 3, 1, 2]);
block(650, 330, 'TEMEL MATEMATİK', 11, [1, 3, 0, 2, 4, 1, 3, 2, 0, 4]);

// Öğrenci numarası ve kitapçık türü
text(400, 48, 'ÖĞRENCİ NO', 12.5, { a: 'start', w: 700 });
[4, 1, 7, 2, 9, 0].forEach((d, c) => {
  add(`<rect x="${392 + c * 28}" y="60" width="24" height="26" rx="4" fill="none" stroke="#000" stroke-opacity=".75"/>`);
  text(404 + c * 28, 78, d, 13, { o: 0.6 });
  for (let r = 0; r < 10; r++) bubble(404 + c * 28, 104 + r * 23, 8.6, r, r === d);
});
text(650, 48, 'KİTAPÇIK TÜRÜ', 12.5, { a: 'start', w: 700 });
['A', 'B', 'C', 'D'].forEach((k, i) => bubble(664 + i * 36, 74, 12, k, i === 1));

// Kurşun kalem karalamaları
line('M668 268L668 140L852 268Z', 1.7, 0.75); line('M668 252h16v16', 1.2, 0.7); line('M826 268c-1-8 2-13 7-17', 1.2, 0.7);
const hand = 'font-family="Segoe Print,Bradley Hand,Comic Sans MS,cursive"';
text(652, 210, '6', 17, { w: 400, extra: hand }); text(756, 290, '8', 17, { w: 400, extra: hand }); text(778, 192, '10', 17, { w: 400, extra: hand });
text(742, 128, 'a² + b² = c²', 17, { w: 400, extra: hand });
line('M60 648h230M172 742V462', 1.4, 0.7); line('M284 643l7 5-7 5M167 468l5-7 5 7', 1.4, 0.7);
line('M92 480C120 760 224 760 252 480', 2, 0.75); line('M84 700L276 540', 1.3, 0.6);
for (const x of [92, 132, 212, 252]) line(`M${x} 644v8`, 1.2, 0.7);
text(276, 478, 'f(x)', 17, { w: 400, extra: hand }); text(160, 666, '0', 13, { w: 400, extra: hand });
text(372, 430, '3x + 5 = 26', 19, { w: 400, a: 'start', extra: hand }); text(390, 462, '3x = 21', 19, { w: 400, a: 'start', extra: hand }); text(396, 496, 'x = 7', 21, { w: 400, a: 'start', extra: hand });
line('M388 506c22 5 48 4 70-2', 2, 0.75); line('M474 484l8 9 18-24', 2.4, 0.75);
line('M452 640m-62 0a62 62 0 1 0 124 0a62 62 0 1 0-124 0', 1.7, 0.75); line('M452 640L452 578M452 640L508 666', 1.5, 0.7); line('M452 618a22 22 0 0 1 20 31', 1.2, 0.7);
text(484, 616, '115°', 14, { w: 400, extra: hand }); text(452, 734, 'S = πr²', 17, { w: 400, extra: hand });
// Baskı hizalama işaretleri
for (const [x, y] of [[590, 560], [330, 380], [600, 28]]) { line(`M${x - 11} ${y}h22M${x} ${y - 11}v22`, 1, 0.65); add(`<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#000" stroke-opacity=".65"/>`); }

writeFileSync(path.resolve(import.meta.dirname, '../public/optik.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial,Helvetica,sans-serif">${out.join('')}</svg>\n`);
