export const lessonNames = {
  flow: 'Paragraf akışı',
  author: 'Yazar ve eser ağı',
  venn: 'Venn şeması',
  coordinate: 'Koordinat düzlemi',
  sector: 'Daire dilimi',
  forces: 'Kuvvet diyagramı',
  atom: 'Elektron katmanları',
  solution: 'Çözelti kapları',
  pedigree: 'Kalıtım soyağacı',
  food: 'Enerji piramidi',
  timeline: 'Tarih şeridi',
  contour: 'İzohips haritası',
  longitude: 'Meridyen ve yerel saat',
  ideas: 'Felsefe kavram haritası',
  virtue: 'Değer ve davranış ağı',
  dialogue: 'İngilizce diyalog',
} as const;
export type LessonKind = keyof typeof lessonNames;
export interface LessonFigure {
  kind: LessonKind;
  values: number[];
  labels: string[];
}
export const lessonKinds = Object.keys(lessonNames) as LessonKind[];
export const isLesson = (k: string): k is LessonKind => Object.hasOwn(lessonNames, k);
export const bySubject: Record<string, LessonKind[]> = {
  Türkçe: ['flow'],
  Edebiyat: ['author'],
  Matematik: ['coordinate', 'venn'],
  Geometri: ['sector', 'coordinate'],
  Fizik: ['forces'],
  Kimya: ['atom', 'solution'],
  Biyoloji: ['pedigree', 'food'],
  Tarih: ['timeline'],
  Coğrafya: ['contour', 'longitude'],
  Felsefe: ['ideas'],
  'Din Kültürü': ['virtue'],
  'Yabancı Dil': ['dialogue'],
};
export const topics: Record<LessonKind, string> = {
  flow: 'Paragraf',
  author: 'Yazar ve eser',
  venn: 'Kümeler',
  coordinate: 'Doğrusal fonksiyonlar',
  sector: 'Çember ve daire',
  forces: 'Kuvvet ve ivme',
  atom: 'Atom',
  solution: 'Çözeltiler',
  pedigree: 'Kalıtım',
  food: 'Ekosistem',
  timeline: 'Tarih kronolojisi',
  contour: 'İzohips',
  longitude: 'Yerel saat',
  ideas: 'Felsefe akımları',
  virtue: 'Ahlak ve değerler',
  dialogue: 'Dialogue',
};
export function lessonFor(t: string, subject?: string): LessonKind | undefined {
  const rules: [RegExp, LessonKind][] = [
    [/izohips|eş yükselti|eşyükselti|topoğraf|topograf|harita( bilgisi)?$/, 'contour'],
    [/yerel saat|meridyen|boylam/, 'longitude'],
    [/soy ?ağacı|kalıtım|otozomal|genetik/, 'pedigree'],
    [/enerji piramidi|ekosistem|besin zincir|trofik/, 'food'],
    [/çözelti|derişim|karışım|kütlece yüzde/, 'solution'],
    [/atom|elektron dizili|periyodik|katman/, 'atom'],
    [/kuvvet|newton|ivme|dinamik/, 'forces'],
    [/çember|daire|yay uzunluğu/, 'sector'],
    [/venn|küme(ler|si|$)|kesişim/, 'venn'],
    [/doğrusal fonksiyon|koordinat|doğrunun eğimi|^fonksiyonlar$|analitik geometri/, 'coordinate'],
    [/diyalog|dialogue|conversation|ydt|karşılıklı konuşma/, 'dialogue'],
    [/paragraf|düşüncenin akışı|cümle tamamlama/, 'flow'],
    [/yazar|edebiyat|roman|şiir|tiyatro|eser eşleştirme/, 'author'],
    [/kronoloji|tarih şeridi|osmanlı|kurtuluş savaşı|mill[iî] mücadele|inkılap|cumhuriyet dönemi/, 'timeline'],
    [/felsefe|rasyonalizm|empirizm|akılcılık|bilgi kuramı/, 'ideas'],
    [/değerler|ahlak|erdem|din kültürü|kul hakkı/, 'virtue'],
  ];
  if (subject === 'Felsefe' && /bilgi|varlık|ahlak/.test(t)) return 'ideas';
  return rules.find(([r, k]) => r.test(t) && (!subject || bySubject[subject]?.includes(k)))?.[1];
}
type Range = [label: string, min: number, max: number, initial: number];
export const controls: Record<LessonKind, Range[]> = {
  venn: [
    ['Yalnız A', 1, 99, 12],
    ['Kesişim', 1, 99, 6],
    ['Yalnız B', 1, 99, 9],
    ['Dışarıda', 0, 99, 4],
  ],
  coordinate: [
    ['Eğim', 1, 3, 2],
    ['Y eksenini kesen değer', 1, 3, 1],
    ['A apsisi', -2, 1, -1],
  ],
  sector: [
    ['Yarıçap (cm)', 1, 60, 12],
    ['Merkez açı (°)', 20, 160, 60],
  ],
  forces: [
    ['Kütle (kg)', 1, 99, 4],
    ['Sola (N)', 1, 99, 8],
    ['Sağa (N)', 1, 199, 20],
  ],
  atom: [
    ['Elektron sayısı', 1, 18, 11],
    ['Nötron sayısı', 0, 30, 12],
  ],
  solution: [
    ['I. kütle (g)', 10, 999, 100],
    ['I. oran (%)', 1, 99, 10],
    ['II. kütle (g)', 10, 999, 200],
    ['II. oran (%)', 1, 99, 25],
  ],
  pedigree: [
    ['Etkilenen ebeveyn (0 yok, 1 baba, 2 anne)', 0, 2, 0],
    ['Etkilenen çocuk (1–3)', 1, 3, 2],
    ['İlk çocuk (0 kız, 1 erkek)', 0, 1, 1],
    ['Son çocuk (0 kız, 1 erkek)', 0, 1, 1],
  ],
  food: [
    ['Üreticilerin enerjisi (kJ)', 1000, 99999, 20000],
    ['Eksik basamak', 2, 4, 3],
  ],
  contour: [
    ['Dış eğri (m)', 0, 5000, 200],
    ['Aralık (m)', 5, 500, 50],
  ],
  longitude: [
    ['K boylamı (°D)', 1, 80, 15],
    ['L boylamı (°D)', 1, 90, 45],
    ['K saati', 1, 16, 10],
  ],
  flow: [],
  dialogue: [],
  author: [],
  timeline: [],
  ideas: [],
  virtue: [],
};
export const sampleLabels: Partial<Record<LessonKind, string[]>> = {
  flow: ['Yağmur dinmişti.', '?', 'Birazdan ilk yolcu perona çıktı.'],
  dialogue: ['Have you seen my notebook?', '— — —', 'Thanks! I will look there.'],
  timeline: ['1919', 'Samsun’a çıkış', '1920', '?', '1923', 'Cumhuriyet'],
  author: ['?', 'Çalıkuşu', 'Yaprak Dökümü', 'Dudaktan Kalbe'],
  ideas: ['?', 'Akıl', 'Doğuştan bilgi', 'Tümdengelim'],
  virtue: ['?', 'Hak gözetmek', 'Tarafsızlık', 'Eşit davranmak'],
};
export const exampleLesson = (kind: LessonKind): LessonFigure => ({
  kind,
  values: controls[kind].map((r) => r[3]),
  labels: sampleLabels[kind] ?? [],
});
export function atomShells(n: number) {
  return [Math.min(n, 2), Math.min(8, n - 2), n - 10].filter((v) => v > 0);
}
export function lessonAlt({ kind, values: v, labels }: LessonFigure) {
  const [a, b, c, d] = v;
  switch (kind) {
    case 'atom':
      return 'Katmanlardaki elektron sayıları içten dışa ' + atomShells(a).join(', ') + '. Nötron sayısı ' + b + '.';
    case 'pedigree':
      return (
        'Anne ve baba ile üç çocuk. ' +
        ['Ebeveynler boyasız.', 'Baba boyalı.', 'Anne boyalı.'][a] +
        ' Soldan ' +
        b +
        '. çocuk boyalı. İlk çocuk ' +
        (c ? 'erkek' : 'kız') +
        ', ikinci çocuk ' +
        (c ? 'kız' : 'erkek') +
        ', son çocuk ' +
        (d ? 'erkek' : 'kız') +
        '.'
      );
    case 'coordinate':
      return 'Doğru A(' + c + ', ' + (b + c * a) + ') ve B(2, ' + (2 * a + b) + ') noktalarından geçiyor.';
    case 'food':
      return (
        'Üreticilerden başlayarak dört enerji basamağı. ' +
        [0, 1, 2, 3].map((i) => (i === b - 1 ? '?' : a / 10 ** i + ' kJ')).join(', ')
      );
    case 'contour':
      return 'Tepede dört iç içe eğri. En dışta ' + a + ' m, ikinci eğride ' + (a + b) + ' m, üçüncüde K, en içte L işaretli.';
    case 'longitude':
      return 'K ' + a + '° doğu, saat ' + aTime(c) + '. L ' + b + '° doğu.';
    case 'solution':
      return 'I. kap ' + a + ' g, %' + b + ' tuz. II. kap ' + c + ' g, %' + d + ' tuz.';
    default:
      return (
        lessonNames[kind] +
        '. ' +
        (labels.length ? labels.join(' · ') : controls[kind].map(([name], i) => name + ' ' + v[i]).join(', '))
      );
  }
}
export const aTime = (h: number) => String(h).padStart(2, '0') + '.00';
