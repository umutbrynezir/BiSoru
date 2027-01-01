import { atomShells, aTime, type LessonFigure } from './lessons.js';

type Pen = {
  path: (d: string, stroke?: string, fill?: string, width?: number) => void;
  text: (x: number, y: number, t: string | number, size?: number, color?: string, bold?: boolean, max?: number) => void;
  dot: (x: number, y: number, r: number, fill?: string) => void;
  rect: (x: number, y: number, w: number, h: number, fill: string, stroke?: string) => void;
};
const navy = '#172E51',
  ink = '#314A69',
  blue = '#235BD0',
  pale = '#E8F0FF',
  teal = '#007868',
  mint = '#DDF7EF',
  amber = '#B6530D',
  sand = '#FFF0D5',
  gray = '#ADC1D9';
const round = (v: number) => Number(v.toFixed(2));
export function drawLesson(f: LessonFigure, { path, text, dot, rect }: Pen) {
  const [a, b, c, d] = f.values,
    l = f.labels;
  const ring = (x: number, y: number, r: number, color: string, fill = '#fff') => {
    dot(x, y, r, color);
    dot(x, y, r - 2, fill);
  };
  const chip = (x: number, y: number, w: number, h: number, fill: string, border?: string) => {
    const left = x - w / 2,
      top = y - h / 2,
      right = x + w / 2,
      base = y + h / 2;
    path(
      'M' +
        (left + 9) +
        ' ' +
        top +
        'H' +
        (right - 9) +
        'q9 0 9 9V' +
        (base - 9) +
        'q0 9 -9 9H' +
        (left + 9) +
        'q-9 0 -9 -9V' +
        (top + 9) +
        'q0 -9 9 -9Z',
      border,
      fill,
      1,
    );
  };
  const arrow = (x: number, y: number, end: number, color: string) => {
    const sign = x < end ? 1 : -1;
    path('M' + x + ' ' + y + 'H' + (end - sign * 9), color, undefined, 3);
    path('M' + end + ' ' + y + 'l' + -sign * 12 + ' -6v12Z', undefined, color);
  };
  switch (f.kind) {
    case 'venn': {
      rect(30, 12, 400, 182, '#FAFCFF', gray);
      text(47, 30, 'E', 14, ink);
      ring(180, 104, 78, blue, pale);
      ring(280, 104, 78, teal, mint);
      path('M230 45 C267 76 267 132 230 163 C193 132 193 76 230 45Z', navy, '#CABDF7', 1.4);
      path('M230 45 C193 75 193 133 230 163', teal, undefined, 2);
      text(156, 60, 'A', 18, blue);
      text(305, 60, 'B', 18, teal);
      [a, b, c].forEach((n, i) => text(151 + i * 79, 108, n, 20));
      text(400, 167, d, 18);
      break;
    }
    case 'coordinate': {
      for (let i = -4; i <= 4; i++) path('M' + (165 + 28 * i) + ' 13V181', '#DFE7F4', undefined, 0.9);
      for (let i = 0; i <= 15; i++) path('M53 ' + (14 + 11 * i) + 'H277', '#DFE7F4', undefined, 0.9);
      path('M42 113H293l-8 -4m8 4l-8 4M165 188V7l-4 8m4 -8l4 8', ink);
      text(304, 114, 'x', 13);
      text(180, 11, 'y', 13);
      text(154, 126, 'O', 12, ink);
      const x = (n: number) => 165 + 28 * n,
        y = (n: number) => 113 - 11 * (a * n + b),
        left = Math.max(-4, (-6 - b) / a),
        right = Math.min(4, (9 - b) / a);
      path('M' + x(left) + ' ' + y(left) + 'L' + x(right) + ' ' + y(right), blue, undefined, 2.6);
      [c, 2].forEach((n, i) => {
        const col = i ? teal : blue;
        dot(x(n), y(n), 5, col);
        text(x(n) - 13, y(n) + (!i && y(n) > 35 ? -13 : 13), i ? 'B' : 'A', 14, col);
        chip(379, 76 + 49 * i, 112, 36, i ? mint : pale);
        text(379, 76 + 49 * i, (i ? 'B' : 'A') + ' (' + n + ', ' + (a * n + b) + ')', 14, col);
      });
      break;
    }
    case 'sector': {
      const angle = (b * Math.PI) / 180,
        r = 79,
        cx = 225,
        cy = 106;
      ring(cx, cy, r + 2, blue, pale);
      const arc = (radius: number) =>
        Array.from({ length: 33 }, (_, i) => {
          const t = (angle * i) / 32;
          return 'L' + round(cx + radius * Math.cos(t)) + ' ' + round(cy - radius * Math.sin(t));
        }).join(' ');
      path('M225 106' + arc(r) + 'Z', teal, '#92DECB', 2);
      path('M225 106' + arc(21) + 'Z', teal, mint, 1);
      text(225 + 44 * Math.cos(angle / 2), 106 - 44 * Math.sin(angle / 2), b + '°', 13, navy);
      text(263, 122, a + ' cm', 14, blue);
      text(214, 119, 'O', 13);
      text(318, 106, 'A', 14);
      text(cx + 94 * Math.cos(angle), cy - 94 * Math.sin(angle), 'B', 14);
      dot(cx, cy, 3, navy);
      break;
    }
    case 'forces': {
      rect(30, 143, 400, 12, '#E4ECF6');
      path('M30 143H430', ink, undefined, 2);
      for (let i = 40; i < 430; i += 14) path('M' + i + ' 144l-8 10', gray, undefined, 1);
      path('M185 81l15 -13h89l-14 13Z', blue, '#D5E3FF');
      path('M275 81l14 -13v62l-14 13Z', blue, '#A5BFF8');
      rect(185, 81, 90, 61, pale, blue);
      text(230, 112, a + ' kg', 18);
      arrow(185, 111, 185 - (132 * b) / Math.max(b, c), amber);
      arrow(289, 111, 289 + (132 * c) / Math.max(b, c), teal);
      text(124, 86, b + ' N', 16, amber);
      text(352, 86, c + ' N', 16, teal);
      text(230, 177, 'Sürtünmesiz yatay düzlem', 13, ink, false);
      break;
    }
    case 'atom': {
      const shells = atomShells(a);
      for (let j = shells.length - 1; j >= 0; j--) {
        const r = 36 + j * 25;
        ring(230, 104, r + 1, gray);
        for (let i = 0; i < shells[j]; i++) {
          const t = (2 * Math.PI * i) / shells[j] + j * 0.23;
          const x = 230 + r * Math.cos(t),
            y = 104 + r * Math.sin(t);
          dot(x, y, 7, blue);
          path('M' + (x - 3) + ' ' + y + 'h6', '#FFFFFF');
        }
      }
      dot(230, 104, 19, teal);
      text(230, 104, '+', 20, '#FFFFFF');
      chip(378, 130, 113, 34, mint);
      text(378, 130, b + ' nötron', 14, teal);
      text(376, 52, 'Elektron', 13, ink);
      dot(333, 52, 6, blue);
      text(333, 51, '−', 12, '#fff');
      break;
    }
    case 'solution': {
      for (const [i, grams, pct] of [
        [0, a, b],
        [1, c, d],
      ]) {
        const x = 140 + 180 * i,
          y = 152 - (85 * grams) / Math.max(a, c),
          col = i ? teal : blue;
        path('M' + (x - 49) + ' ' + y + 'h98V146q0 10 -10 10h-78q-10 0 -10 -10Z', undefined, i ? '#98E0D5' : '#B1CBFF');
        path('M' + (x - 61) + ' 37l10 9V146q0 12 12 12h78q12 0 12 -12V46l8 -9', ink, undefined, 2.4);
        for (let j = 0; j < 7; j++) path('M' + (x - 50) + ' ' + (56 + j * 13) + 'h' + (j % 2 ? 9 : 16), ink);
        text(x, 20, (i ? 'II' : 'I') + '. kap', 15);
        chip(x + 8, 107, 67, 31, '#FFFFFF');
        text(x + 8, 107, '%' + pct, 16, col);
        text(x, 179, grams + ' g', 16, col);
      }
      text(230, 101, '+', 24);
      break;
    }
    case 'pedigree': {
      path('M143 40H317M230 40V87M95 87H365M95 87V123M230 87V123M365 87V123', ink, undefined, 2);
      const person = (x: number, y: number, male: boolean, affected: boolean) => {
        const fill = affected ? navy : '#fff';
        if (male) rect(x - 16, y - 16, 32, 32, fill, navy);
        else ring(x, y, 17, navy, fill);
      };
      person(143, 40, true, a === 1);
      person(317, 40, false, a === 2);
      for (let i = 0; i < 3; i++) {
        person(95 + 135 * i, 124, i === 2 ? !!d : i % 2 !== c, b === i + 1);
        text(95 + 135 * i, 154, i + 1, 12);
      }
      text(230, 185, 'Boyalı bireyler özelliği gösterir.', 13, ink, false);
      break;
    }
    case 'food': {
      const levels = ['Üretici', 'Birincil tüketici', 'İkincil tüketici', 'Üçüncül tüketici'];
      levels.forEach((name, i) => {
        const y = 177 - i * 44,
          w = 148 - i * 34;
        path(
          'M' + (176 - w) + ' ' + (y + 17) + 'h' + 2 * w + 'l-29 -37H' + (176 - w + 29) + 'Z',
          undefined,
          [teal, blue, '#7156BF', '#B45A26'][i],
        );
        const unknown = i + 1 === b;
        text(176, y, unknown ? '?' : (a / 10 ** i).toLocaleString('tr-TR') + ' kJ', 14, '#fff', true, 2 * w - 32);
        path('M' + (176 + w - 4) + ' ' + y + 'H329', gray);
        text(389, y, name, 13, ink, true, 112);
      });
      break;
    }

    case 'contour': {
      rect(14, 10, 432, 188, '#F9FCF6', '#D4E4CC');
      for (let i = 0; i < 4; i++) {
        const x = 183 + 9 * i,
          rx = 151 - i * 33,
          ry = 84 - i * 18;
        const side = (dx: number, dy: number) => round(x + dx * rx) + ' ' + round(103 + dy * ry);
        path(
          'M' +
            side(0, -1) +
            'C' +
            side(0.51, -0.95) +
            ' ' +
            side(0.56, -0.52) +
            ' ' +
            side(0.85, -0.28) +
            'C' +
            side(1.18, 0.03) +
            ' ' +
            side(0.91, 0.87) +
            ' ' +
            side(0.26, 0.92) +
            'C' +
            side(-0.45, 1.12) +
            ' ' +
            side(-1.1, 0.77) +
            ' ' +
            side(-1, 0.02) +
            'C' +
            side(-0.91, -0.76) +
            ' ' +
            side(-0.58, -0.99) +
            ' ' +
            side(0, -1) +
            'Z',
          '#866539',
          ['#F4F1CF', '#EEDBAD', '#E7C48B', '#DCA971'][i],
          1.3,
        );
        dot(x - rx, 104, 3.4, i < 2 ? ink : blue);
        text(x - rx + 9, i === 1 ? 119 : 91, i < 2 ? a + b * i + ' m' : i === 2 ? 'K' : 'L', 13, i < 2 ? ink : blue, true, 43);
      }
      path('M232 93l-8 16h16Z', ink, ink);
      text(388, 38, 'Kuzey', 12);
      path('M388 90V51l-6 13m6 -13l6 13', ink, undefined, 2);
      text(386, 152, 'Eğri aralığı', 12, ink);
      text(386, 171, b + ' m', 15, teal);
      break;
    }
    case 'longitude': {
      rect(34, 32, 392, 143, '#F2F8FF', gray);
      for (let i = 1; i < 4; i++) path('M34 ' + (32 + 35 * i) + 'H426', '#D4DEEB', undefined, 1);
      path('M136 32V175M324 32V175', blue, undefined, 2);
      text(136, 17, a + '° D', 15);
      text(324, 17, b + '° D', 15);
      for (const [x, n, time] of [
        [136, 'K', aTime(c)],
        [324, 'L', '?'],
      ] as const) {
        ring(x, 101, 29, blue, '#FFFFFF');
        text(x, 101, n, 20, blue);
        chip(x, 149, 77, 24, mint);
        text(x, 149, time, 14, teal);
      }
      arrow(184, 64, 276, ink);
      text(230, 45, 'Doğu', 12);
      text(230, 190, 'Yerel saat', 12, ink);
      break;
    }
    case 'timeline': {
      path('M23 106H437', blue, undefined, 3);
      path('M441 106l-12 -6v12Z', undefined, blue);
      for (let i = 0; i < 3; i++) {
        const x = 86 + i * 144,
          t = l[i * 2 + 1];
        text(x, 70, l[i * 2], 17, ink);
        ring(x, 106, 10, blue, pale);
        dot(x, 106, 4);
        chip(x, 148, 138, 43, t === '?' ? sand : pale);
        text(x, 148, t, t === '?' ? 20 : 13, t === '?' ? amber : blue, true, 128);
      }
      break;
    }
    case 'dialogue':
    case 'flow': {
      const dialog = f.kind === 'dialogue';
      l.forEach((str, i) => {
        const y = 40 + i * 64,
          flip = dialog && i === 1,
          blank = str === '?' || str.includes('— —');
        const x = flip ? 208 : 249;
        if (!dialog && i < 2) path('M31 ' + (y + 13) + 'v39', gray);
        dot(flip ? 429 : 31, y, 16, flip ? teal : blue);
        text(flip ? 429 : 31, y, dialog ? (flip ? 'B' : 'A') : i + 1, 14, '#fff');
        chip(x, y, 373, 46, blank ? sand : flip ? mint : pale);
        if (str.length > 43 && str.includes(' ')) {
          const mid = str.length / 2;
          const split = Array.from(str.matchAll(/ /g), (m) => m.index!).reduce((a, b) =>
            Math.abs(b - mid) < Math.abs(a - mid) ? b : a,
          );
          text(x, y - 8, str.slice(0, split), 13, ink, true, 355);
          text(x, y + 8, str.slice(split + 1), 13, ink, true, 355);
        } else text(x, y, str, blank ? 18 : 14, blank ? amber : ink, true, 355);
      });
      break;
    }
    case 'author':
    case 'ideas':
    case 'virtue': {
      const col = f.kind === 'author' ? blue : f.kind === 'ideas' ? '#6648B6' : teal;
      path('M230 61V98M82 119V98H378V119M230 98V119', col, undefined, 2);
      chip(230, 39, 177, 48, col);
      text(230, 39, l[0], 18, '#fff', true, 156);
      for (let i = 0; i < 3; i++) {
        const x = 82 + i * 148;
        chip(x, 151, 140, 59, '#F5F8FF', gray);
        dot(x, 120, 5, col);
        const words = l[i + 1].split(' ');
        if (l[i + 1].length > 14 && words.length > 1) {
          const cut = Math.ceil(words.length / 2);
          text(x, 143, words.slice(0, cut).join(' '), 13, ink, true, 126);
          text(x, 161, words.slice(cut).join(' '), 13, ink, true, 126);
        } else text(x, 152, l[i + 1], 14, ink, true, 125);
      }
      break;
    }
  }
}
