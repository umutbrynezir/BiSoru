import { lessonNames, lessonAlt, lessonFor, isLesson, type LessonFigure } from './lessons.js';
import { drawTriangle, triangleAlt, hasTriangle, sceneIn, type Scene } from './triangle-scenes.js';
export * from './triangle-scenes.js';
import { drawLesson } from './lesson-drawing.js';
export * from './lessons.js';
export const figureNames = {
  ...lessonNames,
  bars: 'Sütun grafiği',
  line: 'Çizgi grafiği',
  table: 'Veri tablosu',
  triangle: 'Dik üçgen',
  balance: 'Denge terazisi',
  circuit: 'Elektrik devresi',
} as const;
export type FigureKind = keyof typeof figureNames;
export type FigureMode = FigureKind | 'text' | 'auto' | 'visual';
export * from './atlas.js';
import { paint, type Illustration } from './atlas.js';
export type Figure =
  | Illustration
  | LessonFigure
  | { kind: 'bars' | 'line'; title: string; labels: string[]; values: number[] }
  | { kind: 'table'; title: string; rows: [string, string][] }
  | { kind: 'triangle'; a: number; b: number; scene?: Scene }
  | { kind: 'balance'; count: number; extra: number; total: number }
  | { kind: 'circuit'; r1: number; r2: number; voltage: number };

export function chooseFigure(mode: FigureMode, topic: string, subject?: string): FigureKind | undefined {
  if (mode === 'text') return;
  if (
    (!subject || subject === 'Matematik' || subject === 'Geometri') &&
    (hasTriangle(topic) || sceneIn(topic)) &&
    ['auto', 'visual', 'table'].includes(mode)
  )
    return 'triangle';
  if (mode !== 'auto' && mode !== 'visual') return mode;
  const t = topic.toLocaleLowerCase('tr-TR');
  if (/sütun graf|çubuk graf|bar chart/.test(t)) return 'bars';
  if (/çizgi graf|line chart/.test(t)) return 'line';
  if (/tablo|table data/.test(t)) return 'table';
  const lesson = lessonFor(t, subject);
  if (lesson) return lesson;
  if (/dik üçgen|üçgen|pisagor|ucgen|geometri.*açı/.test(t)) return 'triangle';
  if (
    /terazi|birinci dereceden denklem|doğrusal denklem|\bdenklemler?\b|denklem(?!ler sistemi)/.test(t) &&
    !/ikinci|parabol|sistem|üstel/.test(t)
  )
    return 'balance';
  if (/direnç|ohm|elektrik devre|seri devre|elektrik$/.test(t)) return 'circuit';
  if (/hız.zaman|hareket|konum|sıcaklık|iklim|doğrusal fonksiyon|değişim graf/.test(t)) return 'line';
  if (/grafik|veri analizi|istatistik|nüfus|frekans|yüzde|olasılık/.test(t)) return 'bars';
  if (/hücre|organel|karışım|element|periyodik|başkent/.test(t)) return 'table';

  return undefined;
}

export type DrawingPart =
  | { op: 'path'; d: string; fill?: string; stroke?: string; width: number }
  | { op: 'circle'; x: number; y: number; r: number; fill: string }
  | { op: 'text'; x: number; y: number; text: string; size: number; color: string; bold: boolean };
export const figureWidth = 460,
  figureHeight = 208;
const ink = '#182C4E',
  blue = '#2457CC',
  pale = '#E6EFFF',
  teal = '#047A78',
  mint = '#D5F4EF',
  gray = '#64758D',
  line = '#CBD7EA';
const fmt = (v: number) => v.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
export function figureAlt(f: Figure): string {
  if (f.kind === 'illustration')
    return paint(f)
      .parts.map((p) => (p.op === 'text' ? p.text : ''))
      .filter(Boolean)
      .join(', ');
  if ('labels' in f && isLesson(f.kind)) return lessonAlt(f as LessonFigure);
  switch (f.kind) {
    case 'triangle':
      return triangleAlt(f);
    case 'balance':
      return 'Dengede terazi. Sol kefede ' + f.count + ' adet x gramlık kütle ve ' + f.extra + ' gram, sağda ' + f.total + ' gram.';
    case 'circuit':
      return f.voltage + ' voltluk ideal üretece seri bağlı ' + f.r1 + ' ve ' + f.r2 + ' ohm dirençler.';
    case 'table':
      return f.title + '. ' + f.rows.map((r) => r.join(' — ')).join(', ');
    default:
      if (!('title' in f)) return lessonAlt(f);
      return f.title + '. ' + f.labels.map((label, i) => label + ' ' + fmt(f.values[i])).join(', ');
  }
}

// Web ve PDF aynı çizim komutlarını kullanır. Metin, çizim yoluna veya HTML'e dönüştürülmez.
export function drawFigure(f: Figure) {
  if (f.kind === 'illustration') return paint(f).parts;
  const parts: DrawingPart[] = [];
  const path = (d: string, stroke?: string, fill?: string, width = 1.6) => parts.push({ op: 'path', d, stroke, fill, width });
  const rect = (x: number, y: number, w: number, h: number, fill: string, stroke?: string) =>
    path('M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'Z', stroke, fill, 1);
  const text = (x: number, y: number, t: string | number, size = 14, color = ink, bold = true, max = 420) => {
    const s = String(t);
    const units = Array.from(s).reduce((n, c) => n + (/[WMWĞÜÖA-Z]/.test(c) ? 0.86 : /[liı. !]/.test(c) ? 0.35 : 0.66), 0);
    parts.push({ op: 'text', x, y, text: s, size: Math.min(size, max / Math.max(1, units)), color, bold });
  };
  const dot = (x: number, y: number, r: number, fill = blue) => parts.push({ op: 'circle', x, y, r, fill });
  if (isLesson(f.kind)) {
    drawLesson(f as LessonFigure, { text, rect, dot, path });
    return parts;
  }
  if (f.kind === 'bars' || f.kind === 'line') {
    text(230, 17, f.title, 15);
    const max = Math.max(1, ...f.values),
      pow = Math.pow(10, Math.floor(Math.log10(max / 4)));
    const step = Math.ceil(max / 4 / pow) * pow;
    const gap = 382 / f.labels.length;
    const xs = f.labels.map((_, i) => 58 + gap * (i + 0.5)),
      ys = f.values.map((v) => 168 - (v * 120) / (step * 4));
    for (let i = 0; i <= 4; i++) {
      const y = 168 - i * 30;
      path('M54 ' + y + 'H444', i ? line : gray, undefined, 1);
      text(28, y, fmt(step * i), 12, gray, false, 43);
    }
    path('M54 40V168H444', gray);
    if (f.kind === 'line') path(xs.map((x, i) => (i ? 'L' : 'M') + x + ' ' + ys[i]).join(' '), blue, undefined, 3);
    xs.forEach((x, i) => {
      const y = ys[i];
      if (f.kind === 'bars') {
        const w = Math.min(46, gap * 0.53);
        rect(x - w / 2, y, w, 168 - y, blue);
      } else {
        dot(x, y, 6, blue);
        dot(x, y, 3, '#FFFFFF');
      }
      const left = ys[i - 1] ?? y,
        right = ys[i + 1] ?? y;
      const below = f.kind === 'line' && left + right < 2 * y;
      const middle = f.kind === 'line' && (left - y) * (right - y) < 0;
      const offset = middle ? Math.sign((right - left) * (below ? -1 : 1)) * Math.min(18, gap * 0.2) : 0;
      const labelY = y + (below ? 14 : -14);
      const value = fmt(f.values[i]);
      const pad = Math.min(gap / 2 - 3, value.length * 4.2 + 2);
      if (f.kind === 'line') rect(x + offset - pad, labelY - 7, pad * 2, 14, '#FFFFFF');
      text(x + offset, labelY, value, 13, blue, true, gap - 5);
      text(x, f.kind === 'line' ? 196 : 188, f.labels[i], 13, ink, true, gap - 3);
    });
  } else if (f.kind === 'table') {
    text(230, 17, f.title, 15);
    const h = 156 / f.rows.length;
    f.rows.forEach(([a, b], i) => {
      const y = 35 + h * i;
      rect(16, y, 428, h, i === 0 ? ink : i % 2 ? pale : '#F6F9FF', '#FFFFFF');
      text(115, y + h / 2, a, 14, i ? ink : '#FFFFFF', true, 184);
      text(329, y + h / 2, b, 14, i ? ink : '#FFFFFF', i === 0, 212);
    });
    path('M214 35V191', '#FFFFFF');
  } else if (f.kind === 'triangle') {
    drawTriangle(f, { text, rect, dot, path });
  } else if (f.kind === 'balance') {
    path('M230 36L205 179H255Z', ink, pale, 2);
    path('M34 46H426', ink, undefined, 6);
    rect(184, 178, 92, 8, ink);
    dot(230, 46, 10, ink);
    dot(230, 46, 5, '#FFFFFF');
    for (const x of [115, 345]) {
      path('M' + (x - 88) + ' 145L' + x + ' 46L' + (x + 88) + ' 145', gray);
      path('M' + (x - 92) + ' 145h184l-14 12h-156Z', ink, ink);
      dot(x, 46, 5, teal);
    }
    const start = 115 - (f.count * 25 + 47) / 2;
    for (let i = 0; i < f.count; i++) {
      rect(start + i * 25, 113, 22, 30, pale, blue);
      text(start + 11 + i * 25, 128, 'x', 16, blue);
    }
    rect(start + f.count * 25, 113, 47, 30, mint, teal);
    text(start + f.count * 25 + 23.5, 128, f.extra + ' g', 13, teal);
    rect(303, 103, 84, 40, mint, teal);
    text(345, 123, f.total + ' g', 16, teal);
  } else if (f.kind === 'circuit') {
    path('M217 155H64V61H396V155H243', ink, undefined, 2.6);
    path('M217 132V178M243 142V168', ink, undefined, 4);
    text(199, 136, '+', 16, teal);
    text(261, 136, '−', 16, teal);
    text(230, 190, f.voltage + ' V', 15);
    for (const [x, v] of [
      [152, f.r1],
      [308, f.r2],
    ]) {
      rect(x - 42, 48, 84, 26, pale, blue);
      text(x, 26, v + ' Ω', 16, blue);
      dot(x - 42, 61, 3);
      dot(x + 42, 61, 3);
    }
  }
  return parts;
}
