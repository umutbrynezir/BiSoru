import type { PracticeItem } from '@bisoru/core';

const letters = 'ABCDE';
const coeff = (s: string) => (s === '-' ? -1 : s === '' || s === '+' ? 1 : Number(s));
const int = (s?: string) => Number(s ?? 0);
function ratio(a: number, b: number) {
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
  const scale = gcd(Math.abs(a), Math.abs(b)) * Math.sign(b);
  return b === scale ? String(a / scale) : a / scale + '/' + b / scale;
}
// Yalnız tanınan eşitlik biçimlerini değerlendirir. Serbest metin çalıştırılmaz.
export function checkLinear(item: PracticeItem): { item: PracticeItem; valid: boolean } | null {
  const text = item.question.toLocaleLowerCase('tr').replace(/[−–]/g, '-').replace(/[$*]/g, '').trim();
  if (/değil|olamaz|yanlış|toplam|çarpım|farkı|oranı/.test(text)) return null;
  const compact = text.replace(/\s/g, '');
  const system = [...compact.matchAll(/(?<![\d.,+*/^=()-])([+-]?\d{0,4})x([+-]\d{0,4})y=(-?\d{1,6})(?![\d.,+\-*/^])/g)];
  if (system.length === 2 && /(?:çift|ikil|çözüm|bulun|xvey|\(x,y\))/.test(compact) && compact.split('=').length === 3) {
    const [[, aa, bb, cc], [, dd, ee, ff]] = system;
    const a = coeff(aa),
      b = coeff(bb),
      c = int(cc),
      d = coeff(dd),
      e = coeff(ee),
      f = int(ff);
    const det = a * e - b * d;
    if (!det) return null;
    const x = ratio(c * e - b * f, det),
      y = ratio(a * f - c * d, det);
    const correct = '(' + x + ', ' + y + ')';
    const choices = item.choices.map((v) => {
      const s = v.replace(/\s/g, '').replace(/−/g, '-');
      const m = s.match(/^y=(-?\d+),x=(-?\d+)$/i);
      if (m) return '(' + m[2] + ', ' + m[1] + ')';
      const n = s.match(/^(?:x=|\()(-?\d+),(y=)?(-?\d+)\)?$/i);
      return n ? '(' + n[1] + ', ' + n[3] + ')' : v;
    });
    return repair(
      item,
      choices,
      correct,
      'İlk eşitliği ' +
        e +
        ', ikincisini ' +
        b +
        ' ile çarpıp çıkarınca ' +
        det +
        'x = ' +
        (c * e - b * f) +
        ' olur. Benzer şekilde y için ' +
        det +
        'y = ' +
        (a * f - c * d) +
        ' bulunur. Sonuç (x, y) = ' +
        correct +
        '.',
    );
  }
  const eq = text.match(
    /^([+-]?\d{0,4})\s*x\s*([+-]\s*\d{1,5})?\s*=\s*(-?\d{1,6})\s*([,;.]?\s*(?:ise|eşitli|denklemi|olduğuna|oldugu|için|şeklinde|x kaç|x değ).*)$/iu,
  );
  if (!eq || /[\d=+\-*/^²]/.test(eq[4])) return null;
  const a = coeff(eq[1]),
    b = int(eq[2]?.replace(/\s/g, '')),
    c = int(eq[3]);
  if (!a) return null;
  const x = ratio(c - b, a);
  const choices = item.choices.map((v) => v.replace(/\s/g, '').replace(/−/g, '-').replace(/^x=/i, '').replace(/[{}]/g, ''));
  return repair(
    item,
    choices,
    x,
    'Sabit terimi diğer tarafa geçirince ' +
      a +
      'x = ' +
      (c - b) +
      ' olur. İki tarafı ' +
      a +
      ' ile böldüğümüzde x = ' +
      x +
      ' bulunur.',
  );
}
function repair(q: PracticeItem, choices: string[], correct: string, explanation: string) {
  let i = choices.indexOf(correct);
  const valid = i >= 0 && letters[i] === q.answer;
  if (i < 0) {
    i = letters.indexOf(q.answer);
    if (i < 0) return null;
    choices[i] = correct;
  }
  if (new Set(choices).size !== 5) return null;
  return { valid, item: { ...q, choices, answer: letters[i], explanation } };
}
