import type { Figure } from './figures.js';
import type { PracticeItem } from './tutor.js';
export const scenes = ['classic', 'ladder', 'pitch', 'sail', 'roof', 'kite'] as const;
export type Scene = (typeof scenes)[number];
export const sceneNames: Record<Scene, string> = {
  classic: 'ABC üçgeni',
  ladder: 'Merdiven',
  pitch: 'Futbol sahası',
  sail: 'Yelken',
  roof: 'Çatı kesiti',
  kite: 'Uçurtma',
};
export const sceneHelp: Record<Scene, string> = {
  classic: 'Kenar, alan veya çevre',
  ladder: 'Duvardaki yüksekliği bul',
  pitch: 'Köşegen boyunca koş',
  sail: 'Kumaşın alanını hesapla',
  roof: 'İki kirişin toplamını bul',
  kite: 'İpin uzunluğunu hesapla',
};
export type Triangle = Extract<Figure, { kind: 'triangle' }>;
export function hasTriangle(s: string) {
  const t = s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
  return /uc\s*gen|pisagor|pythagor|hipotenus|dik kenar/.test(t);
}
export function sceneIn(s: string): Scene | undefined {
  const t = s.toLocaleLowerCase('tr');
  return /merdiven/.test(t)
    ? 'ladder'
    : /futbol sahası|futbol sahasi|saha köşegen/.test(t)
      ? 'pitch'
      : /yelken/.test(t)
        ? 'sail'
        : /çatı|cati|çatı kirişi/.test(t)
          ? 'roof'
          : /uçurtma|ucurtma/.test(t)
            ? 'kite'
            : undefined;
}
export const triples = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
];
export function triangleTask(scene: Scene, n: number, k: number, index: number, count = 5, target = 'Hipotenüs'): PracticeItem {
  const [a, b, c] = triples[(n - 1) % triples.length].map((v) => v * (1 + ((k - 1) % 6)));
  const figure: Triangle = scene === 'classic' ? { kind: 'triangle', a, b } : { kind: 'triangle', a, b, scene };
  const square = a * a + b * b;
  let result = c,
    solution = 'Pisagor bağıntısıyla |AC|² = ' + a + '² + ' + b + '² = ' + square + ' olduğundan |AC| = ' + c + ' cm bulunur.';
  let question = 'ABC dik üçgeninde AC kenarının uzunluğu kaç santimetredir?';
  let wrong = [a + b, b - a, c + a, c - a, a, b];
  if (scene === 'ladder') {
    question =
      'Dikey duvara dayanan merdivenin alt ucu, duvarın tabanından şekildeki kadar uzaktadır. Merdivenin üst ucu yerden kaç metre yüksektedir?';
    result = b;
    solution =
      'Merdiven hipotenüstür. Yükseklik h ise h² = ' + c + '² − ' + a + '² = ' + b * b + ' olur. Buradan h = ' + b + ' m bulunur.';
    wrong = [c - a, c + a, c, b + a, b - a, a];
  } else if (scene === 'roof') {
    question =
      'İkizkenar üçgen biçimindeki çatının tepe noktasından tabana dikme indirilmiştir. Eşit uzunluktaki iki eğik kiriş için toplam kaç metre malzeme gerekir?';
    result = 2 * c;
    solution =
      'Dikme tabanı ikiye böler. Yarım taban ' +
      2 * b +
      ' / 2 = ' +
      b +
      ' m olur. Her kirişin uzunluğu √(' +
      b +
      '² + ' +
      a +
      '²) = ' +
      c +
      ' m olduğundan toplam ' +
      2 * c +
      ' m gerekir.';
    wrong = [c, 2 * b, 2 * a, 2 * (a + b), a + 2 * b];
  } else if (scene === 'sail' || (target === 'Alan' && scene === 'classic')) {
    question =
      scene === 'sail'
        ? 'Dik üçgen biçimindeki renkli ana yelken tek kat kumaştan yapılacaktır. Dikiş payı hariç kaç metrekare kumaş gerekir?'
        : 'ABC dik üçgeninin alanı kaç santimetrekaredir?';
    result = (a * b) / 2;
    solution =
      'Birbirine dik kenarlar taban ve yüksekliktir. Alan = ' +
      a +
      ' × ' +
      b +
      ' / 2 = ' +
      result +
      (scene === 'sail' ? ' m².' : ' cm².');
    wrong = [a * b, result + a, result - a, result + b, result - b];
  } else if (scene === 'pitch' || scene === 'kite') {
    question =
      scene === 'pitch'
        ? 'Dikdörtgen antrenman sahasının A köşesinden çaprazındaki B köşesine düz bir yol boyunca koşan sporcu kaç metre yol alır?'
        : 'Yerdeki K noktasına bağlanan gergin bir ipin ucundaki uçurtmanın yerden yüksekliği ve yatay uzaklığı şekilde verilmiştir. İpin uzunluğu kaç metredir?';
    solution =
      (scene === 'pitch' ? 'Köşegen' : 'Gergin ip') +
      ' dik üçgenin hipotenüsüdür. Pisagor bağıntısıyla √(' +
      a +
      '² + ' +
      b +
      '²) = √' +
      square +
      ' = ' +
      c +
      ' m bulunur.';
  } else if (target === 'Çevre') {
    question = 'ABC dik üçgeninin çevresi kaç santimetredir?';
    result = a + b + c;
    solution += ' Çevre = ' + a + ' + ' + b + ' + ' + c + ' = ' + result + ' cm.';
  }
  const choices = [...new Set([...wrong, result + 1, result - 1, result + 2, result - 2])]
    .filter((v) => v > 0 && v !== result)
    .slice(0, count - 1);
  choices.splice(index, 0, result);
  return { figure, question, choices: choices.map(String), answer: 'ABCDE'[index], explanation: solution };
}
export function triangleAlt({ a, b, scene }: Triangle) {
  switch (scene) {
    case 'ladder':
      return 'Dik duvara dayalı ' + +Math.hypot(a, b).toFixed(2) + ' m merdivenin ayağı duvardan ' + a + ' m uzakta.';
    case 'sail':
      return 'Renkli yelkenin direk boyunca yüksekliği ' + b + ' m ve yatay tabanı ' + a + ' m.';
    case 'pitch':
      return 'Dikdörtgen saha ' + a + ' m × ' + b + ' m. A ve B karşı köşeler.';
    case 'roof':
      return 'İkizkenar çatı kesitinin tabanı ' + 2 * b + ' m, yüksekliği ' + a + ' m.';
    case 'kite':
      return 'Uçurtmanın yüksekliği ' + a + ' m, K noktasına yatay uzaklığı ' + b + ' m.';
    default:
      return 'ABC dik üçgeninde B dik açı, AB ' + a + ' cm ve BC ' + b + ' cm.';
  }
}
type Pen = {
  path: (d: string, stroke?: string, fill?: string, width?: number) => void;
  text: (x: number, y: number, t: string | number, size?: number, color?: string, bold?: boolean, max?: number) => void;
  dot: (x: number, y: number, r: number, fill?: string) => void;
  rect: (x: number, y: number, w: number, h: number, fill: string, stroke?: string) => void;
};
export function drawTriangle({ a, b, scene }: Triangle, { path: P, text: T, dot: D, rect: R }: Pen) {
  const ink = '#162F52',
    blue = '#2655CE',
    teal = '#00766D',
    gold = '#F29937',
    white = '#FFFFFF',
    thin = '#98ADC6',
    sky = '#EFF8FF';
  const line = (x: number, y: number, u: number, v: number, c = ink, w = 2) =>
    P('M' + x + ' ' + y + 'L' + u + ' ' + v, c, undefined, w);
  const label = (x: number, y: number, s: string, c = ink) => {
    const w = Math.max(36, s.length * 9 + 14);
    R(x - w / 2, y - 11, w, 22, white);
    T(x, y, s, 15, c);
  };
  function dim(x: number, y: number, x2: number, y2: number, s: string) {
    const h = y === y2;
    line(x, y, x2, y2, thin, 1.3);
    for (const [u, v] of [
      [x, y],
      [x2, y2],
    ])
      line(u - (h ? 0 : 4), v - (h ? 4 : 0), u + (h ? 0 : 4), v + (h ? 4 : 0), ink, 1.4);
    label((x + x2) / 2, (y + y2) / 2, s);
  }
  const square = (x: number, y: number, d = 1) => P('M' + x + ' ' + (y - 11) + 'h' + 11 * d + 'v11', ink, white, 1.5);
  const cloud = (x: number, y: number) => {
    D(x, y, 9, white);
    D(x + 12, y - 5, 13, white);
    D(x + 27, y, 9, white);
    R(x, y, 26, 9, white);
  };
  if (scene === 'ladder') {
    R(0, 0, 460, 208, sky);
    cloud(323, 46);
    D(392, 38, 17, '#FFE3A2');
    const x = 156,
      top = 26,
      y = 166,
      w = Math.round((140 * a) / b);
    P('M0 146Q74 122 186 146T460 138V168H0Z', undefined, '#CCE9DC');
    R(0, 166, 460, 42, '#E0E9F1');
    R(79, 10, 77, 156, '#F3CEB5');
    for (let i = 0; i < 9; i++) {
      const v = 11 + 17 * i;
      line(79, v, 156, v, '#FFF6ED', 2);
      for (let j = 90 + (i % 2) * 18; j < 156; j += 36) line(j, v, j, v + 16, '#FFF6ED', 2);
    }
    R(72, 5, 90, 8, '#AD6750');
    line(x, 13, x, y);
    line(38, y, 425, y);
    square(x, y);
    for (let i = 1; i <= 10; i++) {
      const u = x + (i * w) / 11,
        v = top + (i * 140) / 11;
      line(u - 6, v + (6 * w) / 140, u + 6, v - (6 * w) / 140, '#AA5D12', 3);
    }
    for (const offset of [-5, 5]) {
      line(x + offset, top, x + w + offset, y, '#864617', 5);
      line(x + offset, top, x + w + offset, y, gold, 3);
    }
    D(x, top, 4, ink);
    D(x + w, y, 4, ink);
    label(116, 94, 'h = ?', blue);
    dim(x, 188, x + w, 188, a + ' m');
    const mid = x + w / 2;
    line(mid + 9, 91, mid + 32, 76, thin, 1.3);
    label(mid + 52, 73, +Math.hypot(a, b).toFixed(2) + ' m');
    for (const i of [349, 385]) {
      R(i - 3, 124, 6, 41, '#977255');
      D(i, 120, 17, '#80C7A0');
      D(i - 6, 103, 13, '#53A987');
    }
  } else if (scene === 'pitch') {
    R(0, 0, 460, 208, '#F2FAF7');
    const w = Math.round(Math.min(312, (144 * b) / a)),
      h = Math.round((w * a) / b),
      x = 230 - w / 2,
      y = 99 - h / 2;
    for (let i = 0; i < 10; i++) R(x + (w * i) / 10, y, w / 10 + 0.2, h, i % 2 ? '#269375' : '#20886B');
    const field = '#D4FFED';
    line(230, y, 230, y + h, field, 1.4);
    D(230, 99, h * 0.18, field);
    D(230, 99, h * 0.18 - 1.5, '#269375');
    D(230, 99, 2, white);
    for (const [u, d] of [
      [x, 1],
      [x + w, -1],
    ]) {
      for (const j of [1, 2])
        P(
          'M' + u + ' ' + (99 - h * 0.135 * j) + 'h' + d * w * 0.066 * j + 'v' + h * 0.27 * j + 'h' + -d * w * 0.066 * j,
          field,
          undefined,
          1.5,
        );
      D(u + d * w * 0.095, 99, 1.8, field);
    }
    line(x, y + h, x + w, y, ink, 4);
    for (let i = 0; i < 20; i++)
      line(x + (w * i) / 20, y + h - (h * i) / 20, x + (w * (i + 0.6)) / 20, y + h - (h * (i + 0.6)) / 20, '#FFDD75', 2.5);
    for (const [u, v, t] of [
      [x, y + h, 'A'],
      [x + w, y, 'B'],
    ] as const) {
      D(u, v, 12, ink);
      T(u, v, t, 14, white);
    }
    dim(x, 188, x + w, 188, b + ' m');
    dim(x - 38, y, x - 38, y + h, a + ' m');
  } else if (scene === 'sail') {
    R(0, 0, 460, 208, sky);
    D(338, 46, 20, '#FFDB88');
    cloud(83, 57);
    cloud(362, 84);
    R(0, 181, 460, 27, '#9FDDED');
    for (let i = 0; i < 8; i++) line(8 + i * 60, 189 + (i % 2) * 8, 36 + i * 60, 189 + (i % 2) * 8, white, 2);
    const x = 190,
      w = Math.round((129 * a) / b);
    P('M94 159H374L344 182H125Z', ink, '#234575');
    P('M112 166H359L350 171H119Z', undefined, '#FD9663');
    for (let i = 0; i < 3; i++) D(157 + 18 * i, 175, 2.7, white);
    line(x, 9, x, 159, ink, 3);
    P('M190 14L' + (x + w) + ' 143H190Z', blue, '#B7D8FF', 2.2);
    P('M190 74L' + (x + (w * 60) / 129) + ' 74L' + (x + (w * 79) / 129) + ' 93H190Z', undefined, '#537EE5');
    P('M181 44V143H113Z', '#91ADBD', white, 1.5);
    square(x, 143);
    line(190, 10, 162, 14, '#FA6636', 3);
    P('M190 9L158 14L190 21Z', undefined, '#FE7347');
    label(158, 85, b + ' m');
    label(x + w / 2, 148, a + ' m', blue);
  } else if (scene === 'roof') {
    R(0, 0, 460, 208, '#F2F6FC');
    const w = Math.round(Math.min(158, (118 * b) / a)),
      h = Math.round((w * a) / b),
      y = 140,
      t = y - h;
    R(230 - w + 13, y, 2 * w - 26, 26, '#D9E4F3');
    for (let i = 0; i < 6; i++) R(230 - w + 20 + ((2 * w - 38) * i) / 6, y + 6, (2 * w - 38) / 10, 20, white);
    P('M' + (230 - w) + ' 140L230 ' + t + 'L' + (230 + w) + ' 140Z', ink, '#FFEDD3', 2);
    line(230, t, 230, y, teal, 2);
    square(230, y);
    for (const d of [-1, 1]) {
      line(230, t, 230 + d * w, y, '#9B4821', 7);
      line(230, t - 2, 230 + d * w, y - 2, '#E78744', 3);
      const u = 230 + (d * w) / 2;
      line(u - 4, (y + t) / 2 + 7 * d, u + 4, (y + t) / 2 - 7 * d, ink, 2.3);
      D(230 + d * w, y, 4, ink);
      T(u, (y + t) / 2 - 23, 'x', 17, ink);
    }
    D(230, t, 4, ink);
    label(259, (y + t) / 2 + 5, a + ' m', teal);
    dim(230 - w, 186, 230 + w, 186, 2 * b + ' m');
  } else if (scene === 'kite') {
    R(0, 0, 460, 208, sky);
    cloud(50, 48);
    cloud(198, 36);
    D(378, 40, 17, '#FFDA79');
    P('M0 146Q82 121 174 152Q342 118 460 148V208H0Z', undefined, '#D1EAD6');
    const w = Math.round(Math.min(265, (117 * b) / a)),
      h = Math.round((w * a) / b),
      x = 225 - w / 2,
      u = x + w,
      v = 163 - h;
    line(23, 163, 437, 163, teal);
    for (let i = 0; i < 10; i++) line(u, v + (i * h) / 10, u, v + ((i + 0.58) * h) / 10, ink, 1.6);
    square(u, 163, -1);
    line(x, 163, u, v, blue, 2.5);
    D(x, 163, 5, ink);
    T(x - 14, 150, 'K', 16);
    label(216, 163 - h / 2 - 15, '?', blue);
    P('M' + u + ' ' + (v - 18) + 'l21 15l-21 29l-21 -29Z', ink, '#FF9854', 1.4);
    P('M' + u + ' ' + (v - 18) + 'v44l21 -29Z', undefined, '#F05F49');
    line(u - 21, v - 3, u + 21, v - 3, ink, 1);
    P('M' + u + ' ' + (v + 26) + 'q26 8 8 17q-6 6 18 9', '#E3673B', undefined, 1.5);
    dim(x, 188, u, 188, b + ' m');
    dim(u + 44, v, u + 44, 163, a + ' m');
  } else {
    const scale = Math.min(129 / a, 268 / b),
      w = b * scale,
      h = a * scale,
      x = 229 - w / 2,
      y = 100 + h / 2;
    P('M' + x + ' ' + (y - h) + 'V' + y + 'H' + (x + w) + 'Z', blue, '#E3EDFF', 2.6);
    square(x, y);
    for (const [u, v] of [
      [x, y - h],
      [x, y],
      [x + w, y],
    ])
      D(u, v, 3.7, ink);
    T(x - 9, y - h - 13, 'A', 16);
    T(x - 14, y + 10, 'B', 16);
    T(x + w + 14, y + 6, 'C', 16);
    T(x - 36, y - h / 2, a + ' cm', 16, teal);
    T(229, y + 21, b + ' cm', 16, teal);
  }
}
