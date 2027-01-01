import type { DrawingPart } from './figures.js';
import type { PracticeItem } from './tutor.js';

export const studioSubjects: Record<string, string[]> = {
  Matematik: ['Denklemler', 'Dik üçgen', 'Fonksiyonlar', 'Olasılık', 'Problemler', 'Kümeler'],
  Geometri: ['Üçgenler', 'Çember', 'Çokgenler'],
  Türkçe: ['Paragraf', 'Yazım kuralları', 'Noktalama'],
  Edebiyat: ['Şiir', 'Roman', 'Tiyatro'],
  Fizik: ['Hareket', 'Kuvvet', 'Elektrik', 'Optik'],
  Kimya: ['Atom', 'Asitler', 'Karışımlar'],
  Biyoloji: ['Hücre', 'Kalıtım', 'Ekosistem'],
  Tarih: ['Osmanlı', 'Kurtuluş Savaşı', 'İlk Çağ'],
  Coğrafya: ['İklim', 'Nüfus', 'İzohips', 'Yerel saat'],
  Felsefe: ['Bilgi', 'Ahlak', 'Varlık'],
  'Din Kültürü': ['İnanç', 'İbadet', 'Ahlak'],
  'Yabancı Dil': ['Dialogue', 'Reading', 'Vocabulary', 'Grammar'],
};
const quantitative = {
  equation: 'Terazi|İşlem hattı|Sayı doğrusu|Alan modeli|Paketler|Sayı piramidi',
  func: 'Doğru grafiği|Eşleme|İşlem kutusu|Bileşke|Değer tablosu|Parabol',
  odds: 'Misketler|Çark|Oyun kartları|Izgara|Ödül kutuları|Olasılık ağacı',
  problems: 'Sinema bileti|İndirim|Yolculuk|Su deposu|Kitaplık|Koltuk planı',
  sets: 'Venn şeması|Alt küme|Eleman listesi|Küme matrisi|Ayrık kümeler|Tümleyen',
  circle: 'Daire dilimi|Saat kadranı|Pizza|İç içe çember|Tekerlek|Yarım daire',
  polygon: 'Düzgün beşgen|Bal peteği|Sekizgen levha|Köşegenler|Dış açı|Karo alanı',
  motion: 'Otomobil|Sürat grafiği|Tren|Bisiklet|Konum grafiği|Karşılaşma',
  force: 'Kutu|Halat çekme|Dikey yük|Sürtünme|Bileşke|Bağlı cisimler',
  electric: 'Seri hat|Paralel kol|Ampul|Ampermetre|Üç direnç|Voltaj bölücü',
  optics: 'Yansıma|Düzlem ayna|Gölge|Işın açısı|İğne deliği|Görüntü',
  atom: 'Elektron dizilimi|Çekirdek|İyon|Atom kartı|İzotop çifti|Enerji düzeyleri',
  acids: 'pH cetveli|Deney tüpleri|Gösterge|Karşılaştırma|Laboratuvar rafı|Damla testi',
  solution: 'İki beher|Su ekleme|Buharlaştırma|Katı ekleme|Ölçü silindiri|Parça modeli',
  genetics: 'Çaprazlama|Aile ağacı|Gametler|Olasılık ağacı|Genotip dağılımı|Kromozom çifti',
  energy: 'Enerji piramidi|Besin zinciri|Aktarım|Popülasyon|Biyokütle|Enerji kaybı',
  climate: 'Sıcaklık eğrisi|Yağış sütunları|Termometre|Yükselti|Mevsimler|İki istasyon',
  population: 'Yaş piramidi|Nüfus yoğunluğu|Göç akışı|Doğal artış|Kır ve kent|Sayım grafiği',
  contour: 'Tepe|İki yamaç|Arazi profili|Eş yükselti|Eğim|Zirve',
  time: 'Meridyenler|Dünya küresi|Saatler|Doğuya yolculuk|Batıya yolculuk|Başlangıç meridyeni',
};
const reading = {
  paragraph: 'Kitap sayfası|Dergi|Okuma notu|Metin şeridi|Konuşma|Gazete',
  spelling: 'Yazım kılavuzu|Duyuru|Redaksiyon|Kütüphane fişi|İleti|Manşet',
  punct: 'Cümle defteri|Afiş|Editör notu|Dizgi|Diyalog|Haber',
  poem: 'Şiir defteri|Edebiyat dergisi|Dize kartı|Şair dosyası|Dinleti|Edebiyat eki',
  novel: 'Roman sayfası|Kitap kapağı|Okur notu|Katalog fişi|Söyleşi|Kitap eleştirisi',
  theatre: 'Senaryo|Sahne afişi|Reji notu|Temsil bileti|Sahne diyaloğu|Sanat haberi',
  cell: 'Ders kitabı|Hücre posteri|Mikroskop notu|Numune kartı|Laboratuvar|Bilim dergisi',
  ottoman: 'Vakanüvis|Saray arşivi|Mühürlü belge|Müze etiketi|Divan|Tarih gazetesi',
  independence: 'Hatırat|Kongre afişi|Telgraf|Arşiv belgesi|Meclis|Millî basın',
  ancient: 'Yıllık|Antik kent|Kazı notu|Eser künyesi|Agora|Arkeoloji',
  knowledge: 'Felsefe kitabı|Düşünce panosu|Kavram notu|Tanım kartı|Tartışma|Felsefe dergisi',
  ethics: 'Etik kitabı|İlke panosu|Yargı notu|Davranış kartı|Sokratik diyalog|Görüş yazısı',
  existence: 'Varlık kitabı|Ontoloji|Düşünür notu|Kavram kartı|Sorgulama|Felsefe eki',
  faith: 'İnanç kitabı|İnanç ilkeleri|Ders notu|Terim kartı|Sohbet|Kültür dergisi',
  worship: 'İbadet rehberi|Cami panosu|Hatırlatma|Takvim|Söyleşi|Kültür eki',
  virtue: 'Değerler kitabı|Erdemler|Davranış notu|Kavram kartı|Sohbet|Deneme',
  dialogue: 'Script|Interview|Chat log|Transcript|Messages|Q & A',
  english: 'Book|Poster|Notebook|Postcard|Message|Newspaper',
  vocab: 'Dictionary|Word poster|Word bank|Flashcard|Chat|Magazine',
  grammar: 'Workbook|Class board|Study note|Sentence card|Conversation|Article',
  custom: 'Ders sayfası|Konu posteri|Çalışma notu|Bilgi kartı|Soru balonu|Dergi',
};
const catalog = { ...quantitative, ...reading };
export type Theme = keyof typeof catalog;
export const themes = Object.keys(catalog) as Theme[];
export const quantitativeTheme = (t: Theme) => Object.hasOwn(quantitative, t);
export const alternatives = (t: Theme) => catalog[t].split('|');
const samples: Partial<Record<Theme, string>> = {
  paragraph: 'Her sabah aynı duraktan geçerdi. Bir gün durup duvardaki eski yazıyı okudu. O günden sonra yolunu değiştirdi.',
  spelling: 'bir / çok   •   her / şey   •   hiç / bir   •   bir / kaç   •   pek / çok',
  punct: 'Öğretmen sınıfa döndü ve sordu (…) “Hangi yolu seçerdiniz?”',
  poem: 'Camın kıyısına kondu bir serçe, geceyi dürüp kanadına sakladı.',
  novel: 'Bavulumu açtığımda, yıllar önce kaybettiğimi sandığım o mektubu buldum.',
  theatre: '(Perde açılır. Ada kapıya yönelir.) Efe — Dur, sana bir şey söylemeliyim.',
  cell: 'Hücre zarından madde geçişi sırasında iki ortamın derişimi karşılaştırılıyor.',
  ottoman: 'Arşivde bir seferin tarihi okunabiliyor. Olayın adı ise silinmiş.',
  independence: 'Kongre tutanağının bir bölümünde alınan kararlar sıralanıyor.',
  ancient: 'Kazı alanında kil tabletler ve tahıl depolarına ait kalıntılar bulundu.',
  knowledge: 'Bir inancın doğru çıkması, onu bilgi saymak için yeterli midir?',
  ethics: 'Bir davranışı değerlendirirken niyeti mi, sonucu mu esas almalıyız?',
  existence: 'Değişen bir şey nasıl aynı kalabilir?',
  faith: 'İman ve inanç kavramları arasındaki bağı ele alan bir metin.',
  worship: 'Bireysel ve toplumsal yönleriyle ibadet üzerine bir okuma.',
  virtue: 'Kimsenin görmediği bir anda bulduğun bir eşyayı sahibine götürür müsün?',
  dialogue: 'Mia — Would you like to join us? Leo — _____ Mia — Great, see you at five!',
  english: 'The last bus had left. Instead of calling a taxi, Emma decided to walk home.',
  vocab: 'The bridge was closed, so we had to find an alternative _____.',
  grammar: 'If I had known about the concert, I _____ a ticket.',
};
export type Illustration = { kind: 'illustration'; theme: Theme; variant: number; seed: number; topic: string; copy: string };
const links: Record<string, Theme[]> = {
  Matematik: ['equation', 'custom', 'func', 'odds', 'problems', 'sets'],
  Geometri: ['custom', 'circle', 'polygon'],
  Türkçe: ['paragraph', 'spelling', 'punct'],
  Edebiyat: ['poem', 'novel', 'theatre'],
  Fizik: ['motion', 'force', 'electric', 'optics'],
  Kimya: ['atom', 'acids', 'solution'],
  Biyoloji: ['cell', 'genetics', 'energy'],
  Tarih: ['ottoman', 'independence', 'ancient'],
  Coğrafya: ['climate', 'population', 'contour', 'time'],
  Felsefe: ['knowledge', 'ethics', 'existence'],
  'Din Kültürü': ['faith', 'worship', 'virtue'],
  'Yabancı Dil': ['dialogue', 'english', 'vocab', 'grammar'],
};
const fold = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
export function themeFor(subject: string, topic: string): Theme {
  const key = fold(topic);
  if (!Object.hasOwn(studioSubjects, subject)) return 'custom';
  const ix = studioSubjects[subject]?.findIndex((t) => fold(t) === key);
  if (ix >= 0) return links[subject][ix];
  const alias: Record<string, Theme> = {
    'dogrusal fonksiyonlar': 'func',
    'cember ve daire': 'circle',
    'kuvvet ve ivme': 'force',
    cozeltiler: 'solution',
    genetik: 'genetics',
    'enerji piramidi': 'energy',
    'venn semasi': 'sets',
    'elektrik devreleri': 'electric',
    'izohips haritasi': 'contour',
    'asitler ve bazlar': 'acids',
    meridyenler: 'time',
    'noktalama isaretleri': 'punct',
    'milli mucadele': 'independence',
    'bilgi felsefesi': 'knowledge',
    'ahlak ve degerler': 'virtue',
    'yazar ve eser': 'novel',
    'felsefe akimlari': 'knowledge',
    'tarih kronolojisi': 'independence',
    'paragraf tamamlama': 'paragraph',
    diyalog: 'dialogue',
  };
  if (Object.hasOwn(alias, key) && links[subject]?.includes(alias[key])) return alias[key];
  return 'custom';
}
export function illustration(theme: Theme, variant: number, seed: number, topic: string, copy = ''): Illustration {
  return { kind: 'illustration', theme, variant, seed, topic, copy };
}
const blue = '#2454BB',
  navy = '#193451',
  teal = '#03796E',
  amber = '#BC511A',
  red = '#C23851',
  white = '#FFFFFF',
  gray = '#90A6BF',
  ice = '#E6F0FF',
  mint = '#D6F5EC',
  sand = '#FFEAC6',
  violet = '#6D51B5';
const palette = [blue, teal, amber, violet, red, '#176892'];
export function paint(f: Illustration) {
  const parts: DrawingPart[] = [];
  const P = (d: string, stroke?: string, fill?: string, width = 1.7) => parts.push({ op: 'path', d, stroke, fill, width });
  const D = (x: number, y: number, r: number, fill = blue) => parts.push({ op: 'circle', x, y, r, fill });
  const L = (x: number, y: number, u: number, v: number, color = navy, w = 2) =>
    P('M' + x + ' ' + y + 'L' + u + ' ' + v, color, undefined, w);
  const R = (x: number, y: number, w: number, h: number, fill = white, stroke?: string, r = 5) => {
    const k = Math.min(w / 2, h / 2, r);
    P(
      'M' +
        (x + k) +
        ' ' +
        y +
        'h' +
        (w - 2 * k) +
        'q' +
        k +
        ' 0 ' +
        k +
        ' ' +
        k +
        'v' +
        (h - k * 2) +
        'q0 ' +
        k +
        ' ' +
        -k +
        ' ' +
        k +
        'h' +
        (2 * k - w) +
        'q' +
        -k +
        ' 0 ' +
        -k +
        ' ' +
        -k +
        'v' +
        (2 * k - h) +
        'q0 ' +
        -k +
        ' ' +
        k +
        ' ' +
        -k +
        'Z',
      stroke,
      fill,
      1.3,
    );
  };
  const T = (x: number, y: number, value: string | number, size = 16, color = navy, max = 420, bold = true) => {
    const text = String(value);
    parts.push({
      op: 'text',
      x,
      y,
      text,
      color,
      bold,
      size: Math.min(
        size,
        max /
          Math.max(
            1,
            Array.from(text).reduce((n, c) => n + (/[MWĞÜÖA-Z]/.test(c) ? 0.87 : /[liı. !]/.test(c) ? 0.35 : 0.64), 0),
          ),
      ),
    });
  };
  const chip = (x: number, y: number, s: string | number, c = blue, bg = ice, w = 76) => {
    R(x - w / 2, y - 16, w, 32, bg, undefined, 9);
    T(x, y, s, 16, c, w - 7);
  };
  const arrow = (x: number, y: number, u: number, w = 3, c = blue) => {
    const d = Math.sign(u - x);
    L(x, y, u - d * 7, y, c, w);
    P('M' + u + ' ' + y + 'l' + -11 * d + ' -6v12Z', undefined, c);
  };
  const ring = (x: number, y: number, r: number, c = teal, bg = white) => {
    D(x, y, r, c);
    D(x, y, r - 2, bg);
  };
  const grid = (x: number, y: number, n: number, m: number, step: number, active: number) => {
    for (let j = 0; j < n * m; j++)
      R(x + (j % n) * step, y + Math.floor(j / n) * step, step - 4, step - 4, j < active ? blue : '#F8BC64', undefined, 3);
  };
  const pie = (x: number, y: number, r: number, n: number, k: number) => {
    for (let i = 0; i < n; i++) {
      const coord = (j: number) => [x + Math.sin((2 * Math.PI * j) / n) * r, y - Math.cos((2 * Math.PI * j) / n) * r].join(' ');
      P(
        'M' + x + ' ' + y + Array.from({ length: 13 }, (_, j) => 'L' + coord(i + j / 12)).join('') + 'Z',
        white,
        i < k ? blue : '#E9AD52',
        1.2,
      );
    }
    D(x, y, 4, white);
  };
  const { theme, variant: v, seed } = f;
  const a = 2 + (seed % 7),
    b = 2 + (Math.floor(seed / 7) % 6),
    c = 1 + (Math.floor(seed / 42) % 5);
  const col = palette[v];
  const name = alternatives(theme)[v];
  R(0, 0, 460, 208, '#F7FAFF', undefined, 12);
  let question = '',
    explanation = '',
    answer = 0,
    unit = '',
    other: number[] = [];
  function ask(q: string, value: number, why: string, wrong: number[] = [], suffix = '') {
    question = q;
    answer = value;
    explanation = why;
    other = wrong;
    unit = suffix;
  }
  const chart = (values: number[], labels: string[], title: string, bars: boolean) => {
    T(230, 20, title, 15);
    L(39, 163, 426, 163, gray);
    L(39, 47, 39, 163, gray);
    const step = 356 / values.length;
    let px = 0,
      py = 0;
    values.forEach((val, i) => {
      const x = 55 + step * (i + 0.5),
        y = 159 - (val * 99) / Math.max(...values);
      if (bars) R(x - step * 0.28, y, step * 0.56, 163 - y, palette[i % 6]);
      else {
        if (i) L(px, py, x, y, blue, 3);
        D(x, y, 5, blue);
        D(x, y, 2, white);
      }
      px = x;
      py = y;
      T(x, y - 14, val, 14);
      T(x, 181, labels[i], 13, navy, step - 3);
    });
  };
  const angle = (x: number, y: number, r: number, t: number) => [x + r * Math.cos(t), y + r * Math.sin(t)].join(' ');
  switch (theme) {
    case 'equation': {
      const n = 2 + (c % 3),
        total = n * a + b;
      if (v === 0) {
        L(55, 72, 405, 72, navy, 6);
        P('M230 73l-25 106h50Z', navy, ice);
        D(230, 72, 8, teal);
        for (const x of [129, 331]) {
          P('M' + x + ' 72l-72 76h144Z', gray);
          R(x - 74, 148, 148, 8, navy);
        }
        for (let i = 0; i < n; i++) {
          R(65 + i * 24, 120, 23, 27, blue);
          T(76 + i * 24, 134, 'x', 16, white);
        }
        D(178, 134, 13, '#FFC56B');
        T(178, 134, b);
        chip(331, 130, total + ' g', teal, mint);
      } else if (v === 1) {
        ['x', '× ' + n, '+ ' + b, String(total)].forEach((s, i) => {
          chip(55 + i * 116, 103, s, i === 3 ? teal : blue, i === 3 ? mint : ice);
          if (i < 3) arrow(95 + i * 116, 103, 129 + i * 116);
        });
      } else if (v === 2) {
        L(36, 126, 424, 126);
        const len = 360 / (n + 1);
        for (let i = 0; i <= n + 1; i++) {
          const x = 50 + i * len;
          L(x, 120, x, 132);
          if (i <= n) {
            P('M' + x + ' 117q' + len / 2 + ' -83 ' + len + ' 0', i ? blue : teal);
            T(x + len / 2, 60, i ? 'x' : b);
          }
        }
        T(50, 151, 0);
        T(410, 151, total);
      } else if (v === 3) {
        for (let i = 0; i < n; i++) {
          R(54 + (i * 260) / n, 50, 260 / n, 100, ice, blue);
          T(54 + ((i + 0.5) * 260) / n, 100, 'x', 22, blue);
        }
        R(314, 50, 85, 100, mint, teal);
        T(356, 100, b, 22, teal);
        T(230, 177, 'Toplam alan = ' + total + ' cm²');
      } else if (v === 4) {
        for (let i = 0; i < n; i++) {
          const x = 40 + i * 74;
          R(x, 76, 65, 62, '#EDBD7A', '#AF713D');
          R(x + 23, 76, 17, 19, sand);
          T(x + 32, 112, 'x', 21);
        }
        chip(375, 106, '+ ' + b, teal, mint);
        T(230, 164, 'Toplam ' + total + ' kitap');
      } else {
        const z = a + b;
        [
          [230, 47, String(2 * z)],
          [184, 104, '?'],
          [276, 104, String(z)],
          [138, 161, 'x'],
          [230, 161, String(b)],
          [322, 161, String(a)],
        ].forEach(([x, y, s]) => chip(+x, +y, s, blue, ice, 84));
        ask(
          'Her kutu altındaki iki komşu kutunun toplamına eşitse x kaçtır?',
          a,
          'Orta solda ' + 2 * z + ' − ' + z + ' = ' + z + ' bulunur. x = ' + z + ' − ' + b + ' = ' + a + '.',
        );
        break;
      }
      ask(
        [
          'Terazi dengededir. Sarı ağırlığın kütlesi gram olarak verildiğine göre bir mavi kutu kaç gramdır?',
          'İşlem hattına giren x sayısı kaçtır?',
          'Sayı doğrusundaki eşit x sıçramalarının her birinin uzunluğu kaç birimdir?',
          'Parçalara alanları cm² cinsinden yazılmıştır. Bir mavi parçanın alanı kaç cm²’dir?',
          'Her pakette x kitap ve paketlerin dışında gösterilen sayıda kitap var. Bir pakette kaç kitap vardır?',
        ][v],
        a,
        n + 'x + ' + b + ' = ' + total + ' olduğundan x = (' + total + ' − ' + b + ') / ' + n + ' = ' + a + '.',
        [total - b, total, a + b],
      );
      break;
    }
    case 'func': {
      const x = 2 + (c % 3);
      if (v === 0 || v === 5) {
        const parab = v === 5;
        T(351, 54, parab ? 'f(x) = x² + ' + b : 'f(x) = ' + a + 'x + ' + b, 16, blue, 180);
        L(45, 163, 283, 163);
        L(145, 185, 145, 20);
        T(293, 163, 'x');
        T(130, 20, 'y');
        const pts = Array.from({ length: 41 }, (_, i) => {
          const t = (i - 18) / 6;
          return 145 + 29 * t + ' ' + (163 - (parab ? t * t + b : a * t + b) * (parab ? 5 : 1.6));
        });
        P('M' + pts.join('L'), teal, undefined, 3);
        D(145, 163 - b * (parab ? 5 : 1.6), 4, teal);
        const ans = (parab ? x * x : a * x) + b;
        ask(
          'Grafikte verilen fonksiyon için f(' + x + ') kaçtır?',
          ans,
          'x yerine ' + x + ' yazılır. ' + (parab ? x + '²' : a + ' × ' + x) + ' + ' + b + ' = ' + ans + '.',
        );
      } else if (v === 1 || v === 4) {
        const nums = [a, a + 1, a + 2, a + 3],
          out = nums.map((i) => i * b + c);
        if (v === 1) {
          for (const u of [118, 342]) R(u - 45, 17, 90, 174, u === 118 ? ice : mint, u === 118 ? blue : teal, 40);
          nums.forEach((t, i) => {
            T(118, 46 + i * 38, t);
            T(342, 46 + i * 38, out[i]);
            arrow(150, 46 + i * 38, 309);
          });
        } else {
          ['x', 'f(x)'].forEach((s, i) => {
            chip(64, 76 + i * 54, s);
            (i ? out : nums).forEach((t, j) => chip(148 + j * 81, 76 + i * 54, t, teal, mint));
          });
        }
        ask(
          'Verilen fonksiyon için f(' + a + ') + f(' + (a + 2) + ') kaçtır?',
          out[0] + out[2],
          'İlgili görüntüler toplanır. ' + out[0] + ' + ' + out[2] + ' = ' + (out[0] + out[2]) + '.',
        );
      } else {
        const comp = v === 3;
        chip(76, 104, 'x = ' + x);
        arrow(120, 104, 163);
        R(166, 54, 125, 100, blue);
        T(229, 86, 'f', 22, white);
        T(229, 123, a + 'x + ' + b, 17, white);
        arrow(294, 104, 331);
        chip(391, 104, comp ? 'g(x) = 2x' : '?', teal, mint, 112);
        const ans = (a * x + b) * (comp ? 2 : 1);
        ask(
          comp ? 'g(f(' + x + ')) kaçtır?' : 'Çıkıştaki değer kaçtır?',
          ans,
          'f(' + x + ') = ' + (a * x + b) + (comp ? ' ve bunun iki katı ' + ans + ' olur.' : '.'),
        );
      }
      break;
    }
    case 'odds': {
      const total = [10, 8, 9, 16, 6, 10][v],
        k = 1 + ((a + b) % Math.floor(total * 0.65));
      if (v === 0) {
        R(65, 32, 330, 145, '#E3EFF9', gray, 36);
        for (let i = 0; i < 10; i++) {
          const x = 112 + (i % 5) * 59,
            y = 72 + 64 * Math.floor(i / 5);
          D(x, y, 22, i < k ? blue : '#E5A235');
          D(x - 7, y - 7, 5, white);
        }
      }
      if (v === 1) {
        pie(230, 104, 85, total, k);
        P('M219 7h22l-11 21Z', navy, navy);
      }
      if (v === 2)
        for (let i = 0; i < 9; i++) {
          R(31 + i * 45, 58, 39, 88, i < k ? blue : '#E5A235');
          T(51 + i * 45, 102, i + 1, 17, white);
        }
      if (v === 3) grid(146, 22, 4, 4, 43, k);
      if (v === 4)
        for (let i = 0; i < 6; i++) {
          const x = 30 + i * 69;
          R(x, 75, 57, 58, i < k ? blue : '#E5A235');
          R(x - 3, 65, 63, 17, i < k ? blue : '#E5A235', navy);
          R(x + 23, 65, 10, 68, white);
        }
      if (v === 5) {
        chip(82, 104, '10 top');
        for (let j = 0; j < 2; j++) {
          L(121, 104, 290, 50 + j * 108);
          D(309, 50 + j * 108, 18, j ? '#E5A235' : blue);
          T(365, 50 + j * 108, (j ? 10 - k : k) + ' top');
        }
      }
      const names = [
        'torbadan bir misket',
        'çarktaki eş büyüklükteki dilimlerden biri',
        'bir kart',
        'ızgaradan bir kare',
        'bir kutu',
        'torbadan bir top',
      ];
      ask(
        'Eş olasılıkla ' + names[v] + ' seçiliyor. Seçilenin mavi olma olasılığı yüzde kaçtır?',
        (100 * k) / total,
        'Mavi sayısı ' + k + ', toplam ' + total + '. Oran ' + k + '/' + total + ' olarak bulunur.',
      );
      // Express the probability with a common denominator.
      question = question.replace('yüzde kaçtır', 'kaçtır');
      answer = k;
      unit = '/' + total;
      other = Array.from({ length: total }, (_, i) => i + 1).filter((i) => i !== k);
      break;
    }
    case 'problems': {
      if (v === 0) {
        R(53, 43, 354, 122, white, blue, 14);
        R(56, 46, 101, 116, blue);
        T(105, 89, 'SİNEMA', 15, white);
        T(105, 121, 'G • ' + c, 19, white);
        for (let i = 0; i < 22; i++) L(298 + i * 4, 67, 298 + i * 4, 142, navy, (i % 3) + 1);
        T(224, 84, a + ' bilet');
        T(224, 122, 'Birim ' + b * 20 + ' TL', 15);
        ask('Biletlerin toplam ücreti kaç TL’dir?', a * b * 20, a + ' × ' + b * 20 + ' = ' + a * b * 20 + ' TL.');
      }
      if (v === 1) {
        const price = a * 100;
        P('M64 103l68 -65h249v131H132Z', teal, mint);
        D(114, 103, 10, white);
        T(239, 83, price + ' TL', 21);
        chip(243, 125, '%' + b * 5 + ' indirim', white, teal, 151);
        ask(
          'Etiketteki indirimden sonra fiyat kaç TL olur?',
          price - a * b * 5,
          'İndirim ' + a * b * 5 + ' TL’dir. ' + price + ' − ' + a * b * 5 + ' = ' + (price - a * b * 5) + '.',
        );
      }
      if (v === 2) {
        L(49, 120, 411, 120, navy, 28);
        for (let i = 0; i < 12; i++) L(58 + i * 30, 120, 76 + i * 30, 120, white);
        R(161, 65, 124, 40, blue);
        R(179, 45, 79, 30, blue);
        for (const x of [184, 260]) D(x, 103, 12, navy);
        T(344, 73, a * 10 + ' km/sa');
        T(228, 161, b + ' saat');
        ask(
          'Sabit süratle giden araç toplam kaç kilometre yol alır?',
          a * b * 10,
          'Yol = sürat × süre = ' + a * 10 + ' × ' + b + ' = ' + a * b * 10 + ' km.',
        );
      }
      if (v === 3) {
        R(112, 25, 121, 159, white, navy);
        R(115, 181 - a * 15, 115, a * 15, '#69BFF6');
        for (let i = 0; i < 10; i++) L(114, 181 - i * 15, 127, 181 - i * 15);
        T(317, 65, 'Kapasite');
        T(317, 96, b * 100 + ' L', 20, blue);
        T(317, 142, '%' + a * 10 + ' dolu', 16, teal);
        ask(
          'Depoyu doldurmak için kaç litre daha su gerekir?',
          b * 100 - b * a * 10,
          'Boş kısım %' + (100 - a * 10) + ' olduğundan ' + b * (100 - a * 10) + ' litre gerekir.',
        );
      }
      if (v === 4) {
        for (let i = 0; i < a; i++) {
          R(75 + i * 39, 64 - (i % 3) * 12, 35, 88 + (i % 3) * 12, palette[i % 6]);
          T(93 + i * 39, 120, b * 10, 14, white);
        }
        R(54, 153, 351, 10, '#B68056');
        ask(
          'Kitap sırtlarındaki sayılar sayfa sayılarını gösteriyor. Kitaplar toplam kaç sayfadır?',
          a * b * 10,
          a + ' × ' + b * 10 + ' = ' + a * b * 10 + ' sayfa.',
        );
      }
      if (v === 5) {
        grid(230 - a * 11, 104 - b * 11, a, b, 22, c);
        ask(
          'Mavi koltuklar doludur. Kaç koltuk boştur?',
          a * b - Math.min(c, a * b),
          a + ' × ' + b + ' koltuktan dolu olanlar çıkarılır.',
        );
      }
      break;
    }
    case 'sets': {
      const n = a + b + c;
      if (v === 0) {
        ring(174, 103, 82, blue, ice);
        ring(274, 103, 82, teal, mint);
        P('M224 39C266 68 266 138 224 167C182 138 182 68 224 39Z', violet, '#E0D7FF');
        T(148, 59, 'A');
        T(304, 59, 'B');
        [a, c, b].forEach((s, i) => T(145 + i * 79, 105, s, 19));
        ask(
          'Sayılar bölge eleman sayılarını gösteriyor. Yalnız bir kümede bulunan kaç eleman vardır?',
          a + b,
          'Kesişim hariç ' + a + ' + ' + b + ' = ' + (a + b) + '.',
        );
      }
      if (v === 1) {
        ring(230, 103, 92, blue, ice);
        ring(251, 116, 50, teal, mint);
        T(214, 43, 'A');
        T(171, 93, a);
        T(251, 96, 'B');
        T(251, 127, b);
        ask(
          'B, A’nın alt kümesidir. Sayılar ait oldukları bölgedeki eleman sayısı ise A kaç elemanlıdır?',
          a + b,
          a + ' + ' + b + ' = ' + (a + b) + '.',
        );
      }
      if (v === 2) {
        for (let i = 0; i < 2; i++) {
          chip(72, 66 + i * 78, i ? 'B' : 'A');
          for (let j = 0; j < 5; j++) chip(150 + j * 59, 66 + i * 78, a + j + i * c, teal, mint, 49);
        }
        ask(
          'A ve B kümelerinin kesişiminde kaç eleman bulunur?',
          5 - c,
          'Her iki listede yer alan ' + (5 - c) + ' ortak sayı vardır.',
        );
      }
      if (v === 3) {
        ['', 'B', 'B dışı', 'A', c, a, 'A dışı', b, a + c].forEach((s, i) =>
          chip(130 + (i % 3) * 100, 53 + Math.floor(i / 3) * 51, s, i % 3 && i > 2 ? teal : blue, i % 3 && i > 2 ? mint : ice, 94),
        );
        ask('Bölgelerin eleman sayısına göre A ∪ B kümesinde kaç eleman vardır?', n, a + ' + ' + b + ' + ' + c + ' = ' + n + '.');
      }
      if (v === 4) {
        ring(133, 104, 76, teal, mint);
        ring(325, 104, 76, blue, ice);
        T(133, 104, 's(A) = ' + a);
        T(325, 104, 's(B) = ' + b);
        ask('Ayrık kümelerin birleşimi kaç elemanlıdır?', a + b, 'Kesişim boş olduğundan ' + a + ' + ' + b + ' = ' + (a + b) + '.');
      }
      if (v === 5) {
        R(48, 24, 364, 160, ice, blue);
        T(129, 53, 's(E) = ' + n);
        ring(277, 106, 62, teal, white);
        T(277, 105, 's(A) = ' + a);
        ask('E evrensel kümesine göre A’nın tümleyeninde kaç eleman vardır?', n - a, n + ' − ' + a + ' = ' + (n - a) + '.');
      }
      break;
    }
    case 'circle': {
      const r = 6 * a;
      if (v === 0 || v === 2) {
        const n = v === 2 ? 8 : 6,
          k = 1 + (c % 3);
        pie(217, 103, 87, n, k);
        T(368, 85, 'r = ' + r + ' cm');
        T(368, 121, n + ' eş dilim', 14);
        ask(
          'Mavi ' + (v === 2 ? 'pizza dilimlerinin' : 'bölgenin') + ' toplam alanı kaç cm²’dir?',
          (r * r * k) / n,
          'Alan ' + k + '/' + n + ' × π × ' + r + '² = ' + (r * r * k) / n + 'π.',
          [],
          'π',
        );
        if (v === 2) {
          for (let i = 0; i < 8; i++)
            D(217 + 61 * Math.sin(((i + 0.5) * Math.PI) / 4), 103 - 61 * Math.cos(((i + 0.5) * Math.PI) / 4), 7, red);
        }
      }
      if (v === 1) {
        ring(230, 104, 94, navy, white);
        for (let i = 1; i <= 12; i++) T(230 + 75 * Math.sin((i * Math.PI) / 6), 104 - 75 * Math.cos((i * Math.PI) / 6), i, 13);
        L(230, 104, 230, 41, navy, 4);
        L(230, 104, 230 + 49 * Math.sin((c * Math.PI) / 6), 104 - 49 * Math.cos((c * Math.PI) / 6), red, 5);
        D(230, 104, 6);
        ask(
          'Tam saat gösteren kadranda akrep ve yelkovan arasındaki küçük açı kaç derecedir?',
          30 * c,
          'Her saat aralığı 30° olduğundan ' + c + ' × 30° = ' + 30 * c + '°.',
        );
      }
      if (v === 3) {
        ring(194, 104, 89, teal, mint);
        ring(194, 104, (89 * a) / (a + b), blue);
        D(194, 104, 3);
        T(359, 84, 'R = ' + (a + b) + ' cm');
        T(359, 123, 'r = ' + a + ' cm');
        ask(
          'Yeşil halkanın alanı kaç cm²’dir?',
          (a + b) ** 2 - a * a,
          'Daire alanlarının farkı π × (' + (a + b) + '² − ' + a + '²) olur.',
          [],
          'π',
        );
      }
      if (v === 4) {
        ring(192, 99, 85, navy, ice);
        for (let i = 0; i < 12; i++) L(192, 99, 192 + 79 * Math.cos((i * Math.PI) / 6), 99 + 79 * Math.sin((i * Math.PI) / 6), gray);
        L(192, 99, 275, 99, red, 3);
        D(192, 99, 7, navy);
        T(235, 80, r + ' cm', 13);
        arrow(80, 187, 391);
        T(352, 98, b + ' tur');
        ask('Kaymadan dönen tekerlek kaç cm ilerler?', 2 * r * b, 'Bir tur 2πr olduğundan toplam ' + 2 * r * b + 'π cm.', [], 'π');
      }
      if (v === 5) {
        P('M92 146C92 -24 368 -24 368 146Z', blue, ice, 3);
        L(92, 146, 368, 146, teal, 3);
        T(230, 167, 2 * r + ' cm');
        ask('Yarım çemberin yay uzunluğu kaç cm’dir?', r, 'Çapın yarısı ' + r + ' cm, yarım yay uzunluğu πr olur.', [], 'π');
      }
      break;
    }
    case 'polygon': {
      const n = [5, 6, 8, 5 + c, 10, 4][v],
        base = (v === 5 ? 0.25 : -0.5) * Math.PI;
      const point = (i: number) => angle(216, 101, 86, base + (i * 2 * Math.PI) / n);
      P('M' + Array.from({ length: n }, (_, i) => point(i)).join('L') + 'Z', col, [ice, mint, sand, '#EEE6FF', '#FFE9ED', ice][v], 3);
      if (v === 0 || v === 2) {
        T(216, 103, v === 2 ? 'DUR' : a + ' cm', 22, col);
        if (v === 2) T(360, 100, a + ' cm');
        ask(
          'Bir kenar uzunluğu verilen düzgün çokgenin çevresi kaç cm’dir?',
          n * a,
          n + ' eşit kenar vardır. ' + n + ' × ' + a + ' = ' + n * a + ' cm.',
        );
      }
      if (v === 1 || v === 3) {
        for (let i = 0; i < n; i++)
          if (v === 1 || (i > 1 && i < n - 1)) P('M' + (v === 1 ? '216 101' : point(0)) + 'L' + point(i), col);
        if (v === 1) {
          T(236, 60, 'x', 17);
          ask('Düzgün altıgenin merkezinde oluşan eş açılardan biri kaç derecedir?', 60, '360° / 6 = 60°.');
        } else
          ask(
            'Çizilen köşegenlerle kaç üçgen oluştu?',
            n - 2,
            'Bir köşeden üçgenlere ayrılırsa ' + n + ' − 2 = ' + (n - 2) + ' üçgen oluşur.',
          );
      }
      if (v === 4) {
        P('M' + point(1) + 'l96 31', red, undefined, 2);
        T(302, 60, 'x');
        ask('Düzgün ongenin bir dış açısı kaç derecedir?', 36, 'Dış açılar toplamı 360° olduğundan 360 / 10 = 36.');
      }
      if (v === 5) {
        grid(163, 48, 4, 4, 27, 16);
        T(338, 104, a + ' cm');
        ask('Büyük karenin kenar uzunluğu şekilde verilmiştir. Alanı kaç cm²’dir?', a * a, a + '² = ' + a * a + ' cm².');
      }
      break;
    }

    case 'motion': {
      const s = a * 10,
        t = b;
      if (v === 1 || v === 4)
        chart(
          [0, 1, 2, 3].map((j) => (v === 1 ? s : j * s)),
          ['0', '1', '2', '3'],
          (v === 1 ? 'Sürat (km/sa)' : 'Konum (km)') + '   •   Zaman (sa)',
          false,
        );
      else {
        L(35, 141, 426, 141, gray, 5);
        const car = (x: number) => {
          P('M' + x + ' 125v-22h18l17 -22h38l22 22h15v22Z', navy, col);
          R(x + 37, 86, 33, 15, ice);
          for (const j of [22, 86]) ring(x + j, 126, 13, navy, gray);
        };
        if (v === 2) {
          for (let j = 0; j < 3; j++) {
            R(50 + j * 92, 84, 87, 42, col);
            R(60 + j * 92, 90, 66, 18, ice);
            for (const k of [20, 68]) D(50 + j * 92 + k, 132, 8, navy);
          }
        } else if (v === 3) {
          for (const x of [92, 176]) ring(x, 109, 31);
          P('M92 109L126 69L145 109H92M145 109L165 69H126L120 60M176 109L161 54H175', navy);
        } else car(52);
        arrow(170, 68, 220);
        chip(105, 40, s + ' km/sa', blue, ice, 109);
        if (v === 5) {
          car(300);
          arrow(293, 68, 243);
          chip(350, 40, '30 km/sa', red, sand, 107);
        }
        T(230, 175, t + ' saat');
      }
      const speed = v === 5 ? s + 30 : s,
        duration = v === 1 || v === 4 ? 3 : t;
      ask(
        v === 5
          ? 'Birbirlerine doğru sabit süratlerle ilerleyen araçlar belirtilen sürede karşılaşıyor. Başlangıçta aralarında kaç km vardı?'
          : v === 4
            ? 'Grafikteki hareketlinin ortalama hızı kaç km/sa olur?'
            : 'Sabit süratle gösterilen sürede kaç km yol alınır?',
        v === 4 ? s : speed * duration,
        v === 4
          ? 3 * s + ' / 3 = ' + s + ' km/sa.'
          : (v === 5 ? 'Yaklaşma sürati ' + s + ' + 30 = ' + speed + ' km/sa. ' : '') +
              speed +
              ' × ' +
              duration +
              ' = ' +
              speed * duration +
              ' km.',
      );
      break;
    }
    case 'force': {
      const m = a + b;
      L(40, 149, 420, 149, gray, 4);
      if (v === 2) {
        R(187, 71, 86, 69, ice, blue);
        T(230, 106, 'Yük');
        L(230, 71, 230, 34);
        P('M224 34l6 -12l6 12Z', blue, blue);
        L(230, 140, 230, 177, red);
        P('M224 177l6 12l6 -12Z', red, red);
        T(286, 39, m + ' N');
        T(282, 175, b + ' N');
      } else {
        if (v === 1) {
          L(85, 111, 375, 111, amber, 7);
          P('M227 111v-43l37 16l-37 15Z', red, red);
        } else if (v === 5) {
          L(155, 112, 308, 112);
          for (const x of [120, 270]) {
            R(x, 86, 70, 61, ice, col);
            T(x + 35, 116, x === 120 ? 'K' : 'L');
          }
        } else {
          R(181, 72, 98, 74, sand, amber);
          T(230, 109, 'K');
          if (v === 3) for (let j = 0; j < 32; j++) L(46 + j * 12, 153, 39 + j * 12, 162, gray);
        }
        arrow(v === 5 ? 340 : 280, 103, 410, 4, teal);
        T(360, 77, m + ' N');
        if (v === 4) arrow(44, 103, 178, 4, teal);
        else arrow(v === 5 ? 120 : 178, v === 3 ? 138 : 103, 45, 4, red);
        T(99, 76, b + ' N');
        if (v === 3) T(98, 117, 'Sürtünme', 13, red);
      }
      ask(
        'Gösterilen kuvvetlerin sisteme uyguladığı bileşke kuvvetin büyüklüğü kaç N olur?',
        v === 4 ? m + b : a,
        m + (v === 4 ? ' + ' : ' − ') + b + ' = ' + (v === 4 ? m + b : a) + ' N.',
      );
      break;
    }
    case 'electric': {
      const r = v === 1 ? 2 * a : a,
        total = v === 1 ? a : v === 4 ? a + b + c : v === 2 ? a : a + b;
      P('M211 164H56V71H405V164H242', navy);
      L(211, 143, 211, 185);
      L(242, 151, 242, 177);
      T(227, 188, total * 2 + ' V', 14);
      const resistor = (x: number, y: number, z: number) => {
        R(x - 42, y - 18, 84, 36, ice, col);
        T(x, y, z + ' Ω');
      };
      if (v === 1) {
        P('M134 71V123H331V71', navy);
        resistor(230, 123, r);
        resistor(230, 71, r);
      } else if (v === 2) {
        ring(230, 71, 34, amber, sand);
        P('M208 49l44 44M208 93l44 -44', amber);
        T(230, 124, a + ' Ω');
      } else {
        resistor(132, 71, a);
        resistor(330, 71, b);
        if (v === 4) resistor(231, 71, c);
        if (v === 3) {
          ring(56, 128, 22);
          T(56, 128, 'A');
        }
      }
      if (v === 5) {
        P('M82 71V24H181V71', red);
        ring(132, 24, 19, red);
        T(132, 24, 'V');
      }
      ask(
        v === 5 ? 'İdeal voltmetre kaç volt gösterir?' : 'İdeal üreteçten geçen toplam akım kaç amperdir?',
        v === 5 ? 2 * a : 2,
        'Eşdeğer direnç ' +
          (v === 1 ? r + ' / 2' : total) +
          ' Ω. Akım ' +
          2 * total +
          ' / ' +
          total +
          ' = 2 A.' +
          (v === 5 ? ' İlk dirençte 2 × ' + a + ' = ' + 2 * a + ' V.' : ''),
        [total, total * 2, 1, 3, 4, 5],
      );
      break;
    }
    case 'optics': {
      if (v === 0 || v === 3) {
        const deg = 20 + a * 5,
          x = Math.sin((deg * Math.PI) / 180) * 145,
          y = 170 - Math.cos((deg * Math.PI) / 180) * 145;
        L(37, 170, 423, 170, navy, 6);
        L(230, 18, 230, 170, gray);
        L(230 - x, y, 230, 170, amber, 3);
        L(230, 170, 230 + x, y, blue, 3);
        T(230 - x * 0.28, 170 - (170 - y) * 0.62, deg + '°', 14);
        if (v === 3) {
          P(
            'M' +
              (230 - x * 0.32) +
              ' ' +
              (170 - (170 - y) * 0.32) +
              'Q230 ' +
              (170 - 64) +
              ' ' +
              (230 + x * 0.32) +
              ' ' +
              (170 - (170 - y) * 0.32),
            red,
            undefined,
            3,
          );
          chip(230, 20, 'Işın açısı ?', red, sand, 125);
        } else T(369, 146, '?', 20, red);
        T(230, 187, 'Düzlem ayna', 13);
        ask(
          v === 0
            ? 'Verilen açı ışının normalle yaptığı açıdır. Yansıyan ışın ayna yüzeyiyle kaç derece açı yapar?'
            : 'Gelen ışının normalle yaptığı açı verilmiştir. Gelen ve yansıyan ışınlar arasındaki 180° veya daha küçük açı kaç derecedir?',
          v === 0 ? 90 - deg : deg * 2,
          'Yansıma açısı ' +
            deg +
            '° olduğundan ' +
            (v === 0 ? '90 − ' + deg : '2 × ' + deg) +
            ' = ' +
            (v === 0 ? 90 - deg : 2 * deg) +
            '°.',
        );
      } else if (v === 1 || v === 5) {
        L(227, 22, 227, 184, blue, 6);
        for (let j = 0; j < 14; j++) L(230, 23 + 11 * j, 242, 34 + 11 * j, gray);
        D(81, 92, 15, amber);
        if (v === 5) {
          ring(373, 92, 15);
          T(373, 57, 'Görüntü');
        }
        L(81, 136, 224, 136);
        T(150, 156, a + ' cm');
        T(81, 57, 'Cisim');
        ask(
          v === 1
            ? 'Cisimle düzlem aynadaki görüntüsü arası kaç cm’dir?'
            : 'Cisim aynadan ' + b + ' cm uzaklaştırılırsa görüntünün aynaya uzaklığı kaç cm olur?',
          v === 1 ? a * 2 : a + b,
          'Görüntü ve cisim aynaya eşit uzaklıktadır. ' + a + ' + ' + (v === 1 ? a : b) + ' = ' + (v === 1 ? a * 2 : a + b) + ' cm.',
        );
      } else {
        const pin = v === 4;
        L(48, 104, 417, 104, gray);
        L(100, 104, 100, pin ? 49 : 77, teal, 8);
        D(pin ? 200 : 50, 104, 6, amber);
        if (pin) {
          L(200, 20, 200, 95);
          L(200, 113, 200, 191);
          L(100, 49, 350, 186, amber);
          L(350, 104, 350, 186, col, 7);
        } else {
          L(50, 104, 200, 22, amber);
          L(200, 22, 200, 186, col, 7);
          L(50, 104, 200, 186, amber);
          L(100, 104, 100, 131, teal, 8);
        }
        T(66, 53, 2 * a + ' cm', 13);
        T(pin ? 150 : 71, 151, b + ' cm', 13);
        T(pin ? 275 : 147, 151, (pin ? 1.5 : 2) * b + ' cm', 13);
        ask(
          pin
            ? 'İğne deliği kamerasında cismin görüntü boyu kaç cm olur?'
            : 'Noktasal ışık kaynağının oluşturduğu tam gölgenin boyu kaç cm olur?',
          pin ? 3 * a : 6 * a,
          'Benzerlik oranı ' + (pin ? '1,5' : '3') + ' olduğundan sonuç ' + (pin ? 3 * a : 6 * a) + ' cm.',
        );
      }
      break;
    }

    case 'atom': {
      const z = a + 2,
        n = z + c;
      if (v === 0 || v === 2) {
        ring(228, 103, 84, gray);
        ring(228, 103, 45, gray);
        D(228, 103, 27, col);
        T(228, 103, v === 2 ? 'X⁺' : 'X', 19, white);
        for (const r of [45, 84]) {
          const k = r === 45 ? 2 : a - (v === 2 ? 1 : 0);
          for (let i = 0; i < k; i++) D(228 + Math.cos((i * 6.283) / k) * r, 103 + Math.sin((i * 6.283) / k) * r, 8, blue);
        }
        T(79, 102, v === 2 ? 'Yük +1' : 'Nötr');
        ask(
          'Şekildeki taneciğin proton sayısı kaçtır?',
          z,
          'Elektron sayısı ' + (v === 2 ? z - 1 : z) + '. Proton sayısı elektron sayısı ile net yükün toplamıdır.',
        );
      } else if (v === 1) {
        for (let j = 0; j < z + n; j++) D(153 + (j % 6) * 30, 48 + Math.floor(j / 6) * 30, 14, j < z ? red : blue);
        chip(66, 73, 'Proton', red, sand);
        chip(383, 130, 'Nötron');
        ask('Çekirdeğin kütle numarası kaçtır?', z + n, z + ' proton ve ' + n + ' nötron bulunur. Toplam ' + (z + n) + '.');
      } else if (v === 5) {
        [2, a].forEach((k, i) => {
          L(86, 145 - i * 83, 380, 145 - i * 83);
          T(55, 145 - i * 83, i ? 'L' : 'K');
          for (let j = 0; j < k; j++) D(109 + j * 35, 132 - i * 83, 10, i ? col : teal);
        });
        ask('Temel hâldeki nötr atomun son katmanında kaç elektron bulunur?', a, 'En dıştaki L düzeyinde ' + a + ' elektron görülür.');
      } else {
        for (const x of v === 3 ? [230] : [145, 315]) {
          R(x - 69, 33, 138, 142, ice, col);
          T(x, 104, 'X', 52, col);
          T(x - 37, 65, z + n + (x === 315 ? c : 0));
          T(x - 37, 140, z);
        }
        ask(
          v === 3 ? 'Nötron sayısı kaçtır?' : 'İki izotopun nötron sayıları arasındaki fark kaçtır?',
          v === 3 ? n : c,
          'Proton sayısı ' +
            z +
            '. ' +
            (v === 3 ? n + z + ' − ' + z + ' = ' + n : 'Kütle numaraları farkı nötron sayıları farkına eşittir. Fark ' + c + '.'),
        );
      }
      break;
    }
    case 'acids': {
      const values = [c, 7, 7 + b],
        colors = [red, teal, violet];
      T(230, 19, '25 °C   •   pH', 14);
      if (!v) {
        for (let i = 0; i <= 14; i++) {
          R(34 + i * 26, 79, 25, 47, i < 7 ? red : i === 7 ? teal : violet);
          T(46 + i * 26, 103, i, 14, white);
        }
        values.forEach((x, i) => T(46 + x * 26, 60, 'ABC'[i]));
      } else
        values.forEach((x, i) => {
          const u = 96 + 134 * i,
            k = colors[i];
          if (v === 1 || v === 4) {
            const w = v === 1 ? 34 : 71;
            R(u - w / 2, 46, w, 89, white, gray, 16);
            R(u - w / 2 + 3, 74, w - 6, 58, k, undefined, 12);
            L(u - w / 2 - 4, 46, u + w / 2 + 4, 46);
            if (v === 4) L(38, 136, 422, 136, amber, 6);
          }
          if (v === 2) {
            R(u - 12, 38, 24, 96, sand);
            R(u - 12, 88, 24, 46, k);
          }
          if (v === 3) {
            ring(u, 91, 46, k);
            T(u, 90, x, 27, k);
          }
          if (v === 5) {
            P('M' + u + ' 45q-59 87 0 87q59 0 0 -87Z', undefined, k);
          }
          T(u, 162, 'ABC'[i] + (v === 3 ? '' : '    pH ' + x));
        });
      const i = [0, 1, 0, 1, 0, 0][v],
        j = [2, 2, 1, 2, 2, 1][v];
      ask(
        'Çözeltilerden ' + 'ABC'[i] + ' ile ' + 'ABC'[j] + ' arasındaki pH farkı kaçtır?',
        values[j] - values[i],
        values[j] + ' − ' + values[i] + ' = ' + (values[j] - values[i]),
      );
      break;
    }
    case 'solution': {
      const amounts = [
        [100, b, 100, b + 2 * a],
        [100, 2 * a, 100, 0],
        [200, b, -100, 0],
        [80, 5 * a, 20, 100],
        [50, a, 50, a + 2 * b],
        [100, 2 * b, 100, 0],
      ][v];
      const [m, k, h, j] = amounts,
        result = (m * k + h * j) / (m + h);
      if (v === 5) {
        grid(104, 44, 10, 5, 25, b);
        T(230, 181, 'Her kare 4 g • Mavi tuz, sarı su', 14);
      } else {
        [119, 341].forEach((x, i) => {
          const w = v === 4 ? 45 : 96;
          R(x - w / 2, 25, w, 106, white, gray);
          R(x - w / 2 + 3, 65, w - 6, 63, i ? (v === 3 ? sand : ice) : mint);
          for (let n = 0; n < 5; n++) L(x - w / 2, 45 + 15 * n, x - w / 2 + 12, 45 + 15 * n, gray);
          if (i && v === 3) grid(x - 32, 77, 4, 3, 16, 0);
          if (i && v === 1) P('M341 27q-25 31 0 31q25 0 0 -31Z', undefined, blue);
          T(x, 154, Math.abs(i ? h : m) + ' g');
          T(x, 177, i ? (j === 0 ? 'Saf su' : v === 3 ? 'Saf tuz' : '%' + j + ' tuz') : '%' + k + ' tuz', 14);
        });
        T(230, 91, h < 0 ? '−' : '+', 30, col);
        if (v === 2) for (let n = 0; n < 3; n++) P('M' + (313 + 26 * n) + ' 58q-15 -9 0 -17t0 -19', teal);
      }
      ask(
        (v === 2
          ? 'Belirtilen miktarda su buharlaştırılıyor. '
          : v === 5
            ? ''
            : 'Gösterilen maddeler karıştırılıyor ve tuz tamamen çözünüyor. ') + 'Son karışımın kütlece yüzde kaçı tuzdur?',
        result,
        (m * k + h * j) / 100 + ' g tuz, ' + (m + h) + ' g karışım içinde %' + result + ' oranındadır.',
      );
      break;
    }
    case 'genetics': {
      const crosses = ['AaAa', 'Aaaa', 'AAAa', 'AAaa', 'aaaa', 'AAAA', 'AaAA', 'aaAa', 'aaAA'];
      const pair = crosses[([0, 1, 2, 0, 0, 4][v] + (seed % 9)) % 9];
      const p = pair.slice(0, 2),
        q = pair.slice(2);
      const children = Array.from(p).flatMap((x) => Array.from(q, (y) => [x, y].sort().join('')));
      const ratios = ['AA', 'Aa', 'aa'].map((g) => children.filter((x) => x === g).length);
      if (v === 0) {
        for (let j = 0; j < 2; j++) {
          T(195 + j * 77, 27, p[j]);
          T(133, 76 + j * 72, q[j]);
          for (let i = 0; i < 2; i++) {
            R(160 + i * 77, 44 + j * 72, 70, 65, ice);
            T(195 + i * 77, 76 + j * 72, '?');
          }
        }
      }
      if (v === 1) {
        L(132, 71, 330, 71);
        R(104, 43, 56, 56, mint, teal);
        ring(330, 71, 30, blue, ice);
        T(132, 71, p);
        T(330, 71, q);
        L(230, 71, 230, 140);
        chip(230, 154, '?');
      }
      if (v === 3) {
        chip(66, 104, p + ' × ' + q, blue, ice, 105);
        for (let i = 0; i < 2; i++) {
          let y = 56 + 96 * i;
          L(119, 104, 191, y, gray);
          ring(209, y, 19);
          T(209, y, p[i]);
          for (let j = 0; j < 2; j++) {
            let yy = y - 23 + 46 * j;
            L(228, y, 324, yy, gray);
            chip(362, yy, p[i] + q[j], col, ice);
          }
        }
      }
      if (v === 2) {
        [p, q].forEach((g, j) => {
          const x = 124 + j * 210;
          chip(x, 47, g);
          for (let i = 0; i < 2; i++) {
            const xx = x - 44 + 88 * i;
            L(x, 63, xx, 135, gray);
            ring(xx, 147, 24, col);
            T(xx, 147, g[i]);
          }
        });
        T(230, 102, '×', 28);
      }
      if (v === 4) chart(ratios, ['AA', 'Aa', 'aa'], 'Beklenen genotip oranları', true);
      if (v === 5) {
        for (const x of [95, 150, 310, 365]) {
          R(x - 10, 42, 20, 127, ice, col, 10);
          R(x - 10, 77, 20, 15, col);
          T(x, 186, pair[[95, 150, 310, 365].indexOf(x)]);
        }
        T(230, 105, '×', 32);
      }
      const value = 25 * (v === 3 ? 4 - ratios[2] : v === 4 ? ratios[1] : ratios[2]);
      ask(
        'Tam baskınlıkta (A baskın) yavrunun ' +
          (v === 3 ? 'baskın fenotipli' : v === 4 ? 'heterozigot' : 'çekinik fenotipli') +
          ' olma olasılığı yüzde kaçtır?',
        value,
        (v === 4 ? ratios.join(' : ') : p + ' × ' + q) + ' dağılımında 4 eş olası durumdan ' + value / 25 + ' tanesi uygundur.',
        [0, 25, 50, 75, 100],
      );
      break;
    }
    case 'energy': {
      const start = (a * 10 + b) * 100;
      if (v === 2) {
        R(42, 57, 142, 96, mint, teal);
        T(113, 105, start + ' kJ');
        P('M186 57L290 83V127L186 153Z', undefined, ice);
        R(291, 83, 69, 44, ice, blue);
        T(325, 105, '?');
        arrow(361, 105, 400);
        D(413, 105, 12, red);
        T(231, 36, 'Üretici   →   I. tüketici   →   II. tüketici', 16);
        T(230, 176, 'Her adımda %10 aktarım', 14);
      } else if (v === 4) {
        for (let i = 0; i < 3; i++) {
          R(82, 38 + 54 * i, 300 - 100 * i, 39, palette[i]);
          T(133, 57 + 54 * i, i ? '?' : start + ' kg', 14, white);
          T(407 - i * 100, 57 + i * 54, ['Ot', 'Tavşan', 'Tilki'][i], 13);
        }
      } else if (v === 0) {
        for (let i = 0; i < 3; i++) {
          P(
            'M' + (46 + 60 * i) + ' ' + (185 - 55 * i) + 'h' + (368 - i * 120) + 'l-57 -52h' + (120 * i - 254) + 'Z',
            white,
            palette[i],
          );
          T(230, 160 - 55 * i, i === 0 ? start + (v ? ' kg' : ' kJ') : i === 1 ? 'I. tüketici' : '?', 14, white);
        }
      } else if (v === 3) chart([start, start / 10, start / 100], ['Ot', 'Tavşan', 'Tilki'], 'Birey sayısı', true);
      else {
        ['Ot', 'Tavşan', 'Tilki'].forEach((s, i) => {
          const x = 81 + 149 * i;
          ring(x, 97, 50, palette[i], i ? ice : mint);
          T(x, 86, s);
          T(x, 112, i ? '?' : start + ' kJ', 14);
          if (i < 2) {
            arrow(x + 52, 97, x + 96);
            T(x + 74, 68, v === 5 ? '−%90' : '%10', 13);
          }
        });
        T(230, 180, name);
      }
      ask(
        v === 3
          ? 'Tavşan sayısı tilki sayısının kaç katıdır?'
          : v === 5
            ? 'İlk aktarım sırasında kaç kJ enerji kaybolur?'
            : 'Her basamakta bir önceki miktarın %10’u bulunuyorsa ikinci tüketicide kaç ' +
              (v === 4 ? 'kg biyokütle' : 'kJ enerji') +
              ' bulunur?',
        v === 3 ? 10 : v === 5 ? start * 0.9 : start / 100,
        v === 3
          ? start / 10 + ' / ' + start / 100 + ' = 10.'
          : v === 5
            ? start + ' × 0,9 = ' + start * 0.9 + '.'
            : start + ' × 0,1 × 0,1 = ' + start / 100 + '.',
      );
      break;
    }

    case 'climate':
    case 'population': {
      const pop = theme === 'population',
        x = pop ? 10 * a : a + 7,
        y = x + (pop ? 5 : 3) * b;
      if (!pop) {
        if (v === 5) {
          P('M20 159L106 64L199 153L291 127L375 26L440 159Z', teal, mint);
          [x, y].forEach((val, i) => {
            const u = i ? 126 : 361;
            D(u, 83, 7, col);
            L(u, 90, u, 147, col);
            chip(u, 165, (i ? 'B' : 'A') + '  ' + val + ' °C', blue, ice, 112);
          });
        } else if (v === 2) {
          [x, y].forEach((n, i) => {
            const u = 130 + i * 200;
            R(u - 13, 24, 26, 113, white, gray, 13);
            R(u - 7, 139 - n * 3, 14, n * 3, col);
            D(u, 143, 20, col);
            T(u + 55, 100, n + ' °C');
            T(u, 184, i ? 'B' : 'A');
          });
        } else if (v === 3) {
          P('M31 169L241 31L431 169Z', teal, mint);
          P('M181 71L241 31L296 71L250 59L209 81Z', gray, white);
          chip(335, 41, b * 200 + ' m');
          chip(78, 175, '0 m');
          T(225, 132, x + ' °C deniz seviyesinde');
        } else
          chart(
            [x, x + a, y, x + b],
            v === 4 ? ['Kış', 'İlkbahar', 'Yaz', 'Sonbahar'] : ['Ocak', 'Şubat', 'Mart', 'Nisan'],
            v === 1 ? 'Yağış (mm)' : 'Sıcaklık (°C)',
            v === 1 || v === 4,
          );
        ask(
          v === 3
            ? 'Her 200 m yükseldikçe sıcaklık 1 °C azalırsa zirve sıcaklığı kaç °C olur?'
            : 'En yüksek ve en düşük ' +
                (v === 1 ? 'yağış miktarı arasındaki fark kaç mm’dir?' : 'sıcaklık arasındaki fark kaç °C olur?'),
          v === 3 ? x - b : y - x,
          v === 3 ? x + ' − ' + b + ' = ' + (x - b) + ' °C.' : y + ' − ' + x + ' = ' + (y - x) + '.',
        );
      } else if (v === 0) {
        [b, x, y].forEach((n, i) => {
          R(227 - n, 30 + i * 53, n, 46, blue);
          R(233, 30 + i * 53, n, 46, teal);
          T(64, 53 + i * 53, ['65+', '15–64', '0–14'][i]);
          T(393, 53 + i * 53, n + ' bin');
        });
        T(230, 15, 'Yaş gruplarına göre toplam nüfus', 13);
        ask('15 yaş altı nüfus, 65 yaş ve üstü nüfustan kaç bin kişi fazladır?', y - b, y + ' − ' + b + ' = ' + (y - b) + '.');
      } else if (v === 1) {
        P('M56 154L90 49L145 62L224 20L375 61L410 117L333 164L245 182L150 154Z', teal, mint);
        T(233, 89, b + ' km²');
        chip(233, 130, x * b + ' kişi', blue, ice, 142);
        ask('Yerleşimin km² başına düşen kişi sayısı kaçtır?', x, x * b + ' / ' + b + ' = ' + x + '.');
      } else {
        if (v === 2) {
          ring(230, 103, 59, teal, mint);
          T(230, 103, 'Kent');
          arrow(24, 103, 165);
          arrow(295, 103, 435, 4, red);
          T(93, 78, y + ' kişi');
          T(369, 78, x + ' kişi');
        } else if (v === 4) {
          pie(142, 104, 76, 10, a);
          chip(337, 71, 'Kent %' + a * 10);
          chip(337, 126, 'Kır ?', amber, sand);
        } else chart([x, y], v === 3 ? ['Ölüm', 'Doğum'] : ['2020', '2025'], 'Kişi sayısı', v === 3);
        ask(
          v === 4
            ? 'Kır nüfusunun payı yüzde kaçtır?'
            : (v === 2 ? 'Net göç' : v === 3 ? 'Doğal nüfus artışı' : 'İki sayım arasındaki nüfus artışı') + ' kaç kişidir?',
          v === 4 ? 100 - x : y - x,
          (v === 4 ? 100 : y) + ' − ' + x + ' = ' + (v === 4 ? 100 - x : y - x) + '.',
        );
      }
      break;
    }
    case 'contour': {
      const step = 10 * b,
        base = 100 * a;
      if (v === 2 || v === 4) {
        const run = v === 4 ? 1000 : 500;
        P('M50 154L144 127L216 65L349 30V154Z', teal, mint);
        T(63, 133, base + ' m', 14);
        T(389, 32, base + step * 2 + ' m', 14);
        L(50, 165, 349, 165);
        T(205, 184, run + ' m');
        ask(
          v === 4 ? 'İki uç arasındaki ortalama eğim yüzde kaçtır?' : 'Profilin iki ucu arasındaki yükselti farkı kaç metredir?',
          v === 4 ? step / 5 : step * 2,
          'Yükselti farkı ' + 2 * step + ' m.' + (v === 4 ? ' Eğim = ' + step * 2 + ' / 1000 × 100 = ' + step / 5 + '.' : ''),
        );
      } else {
        for (let i = 0; i < 4; i++) {
          const x = 205 + (v === 1 ? 22 : 0) * i,
            r = 174 - i * 38,
            h = 90 - i * 20;
          P(
            'M' +
              (x - r) +
              ' 105c0 ' +
              -1.3 * h +
              ' ' +
              2 * r +
              ' ' +
              -1.3 * h +
              ' ' +
              2 * r +
              ' 0c0 ' +
              1.3 * h +
              ' ' +
              -2 * r +
              ' ' +
              1.3 * h +
              ' ' +
              -2 * r +
              ' 0Z',
            teal,
            ['#E0F5EB', '#B8E3CD', '#FFE2AD', '#FBCB8E'][i],
          );
          if (i === (v === 3 ? 2 : 3)) {
            D(x - r, 105, 5, red);
            T(x - r - 12, 104, 'K', 13);
          }
        }
        chip(393, 22, 'Δ ' + step + ' m', blue, ice, 100);
        T(388, 180, 'Dış ' + base + ' m', 13);
        if (v === 5) P('M196 111l10 -15l10 15Z', navy, navy);
        const n = v === 3 ? 2 : 3;
        ask(
          'Merkeze doğru yükselen arazide eş yükselti aralığı ' + step + ' m’dir. K noktasının yükseltisi kaç metredir?',
          base + n * step,
          base + ' + ' + n + ' × ' + step + ' = ' + (base + n * step) + ' m.',
        );
      }
      break;
    }
    case 'time': {
      const left = v === 5 ? 0 : a,
        right = left + b * 3;
      if (v === 1) {
        ring(230, 103, 94, blue, ice);
        for (const d of [-120, -65, 0, 65, 120]) P('M230 10q' + d + ' 93 0 186', blue);
        L(137, 103, 324, 103, teal);
        D(181, 103, 6, red);
        D(279, 103, 6, red);
      } else if (v === 2) {
        for (let i = 0; i < 2; i++) {
          const u = 124 + i * 212;
          ring(u, 96, 57, navy);
          for (let j = 0; j < 12; j++) D(u + 47 * Math.cos(j * 0.524), 96 + 47 * Math.sin(j * 0.524), 2, gray);
          if (i) T(u, 96, '?', 25);
          else P('M124 56V96H90', red);
        }
      } else {
        for (let j = 0; j < 7; j++) {
          const x = 62 + 56 * j;
          L(x, 48, x, 149, j === 1 || j === 5 ? col : gray, j === 1 || j === 5 ? 4 : 1);
        }
        if (v === 3 || v === 4) arrow(v === 3 ? 124 : 336, 94, v === 3 ? 336 : 124, 4, col);
        T(230, 23, v === 5 ? 'Greenwich' : 'Batı                       Doğu', 14);
      }
      chip(104, 176, left ? left + '° D' : '0°');
      chip(356, 176, right + '° D');
      ask(
        'İki meridyen arasındaki yerel saat farkı kaç dakikadır?',
        12 * b,
        'Her derece 4 dakika. (' + right + ' − ' + left + ') × 4 = ' + 12 * b + ' dakika.',
      );
      break;
    }
    default: {
      const bg = [ice, mint, sand, '#F2E9FF', '#FCE8EA', '#DBEDF7'][v];
      const heading = f.topic.slice(0, 36);
      R(8, 7, 444, 194, bg, undefined, 14);
      if (v === 0) {
        R(22, 21, 416, 167, col);
        R(27, 15, 406, 166, white, gray);
        L(98, 16, 98, 181, gray);
      }
      if (v === 1) {
        R(8, 7, 91, 194, col);
        R(15, 16, 79, 176, bg);
        L(117, 50, 423, 50, col);
      }
      if (v === 2) {
        R(25, 24, 409, 163, white);
        R(153, 12, 143, 21, '#F4CE89');
        for (let j = 0; j < 6; j++) D(40, 43 + j * 25, 5, gray);
      }
      if (v === 3) {
        R(20, 24, 420, 160, white, col, 14);
        for (let j = 0; j < 17; j++) L(99, 28 + 9 * j, 99, 32 + 9 * j, gray);
        for (const x of [20, 440]) D(x, 104, 13, bg);
      }
      if (v === 4) {
        R(94, 18, 344, 165, white, undefined, 22);
        P('M98 131l-22 23l34 -5Z', undefined, white);
        D(53, 89, 37, white);
      }
      if (v === 5) {
        R(17, 15, 425, 178, white);
        L(23, 50, 434, 50, navy, 3);
        L(23, 55, 434, 55, navy, 1);
        for (let i = 0; i < 5; i++) L(31, 138 + i * 9, 88, 138 + i * 9, gray);
      }
      const u = v === 2 ? 74 : 58;
      const y = v === 4 ? 89 : v === 5 ? 96 : 104;
      ring(u, y, 29, col, bg);
      const glyph: Partial<Record<Theme, string>> = {
        paragraph: '¶',
        spelling: 'Aa',
        punct: '?!',
        poem: '♪',
        novel: 'I.',
        theatre: 'I / II',
        knowledge: '?',
        existence: '∞',
        ethics: 'A / B',
        dialogue: 'Hi!',
        english: 'EN',
        vocab: 'Ab',
        grammar: 'V₂',
        independence: '1920',
        virtue: '♡',
      };
      if (theme === 'cell') {
        D(u - 4, y, 13, col);
        D(u - 8, y, 5, white);
        for (let j = 0; j < 6; j++) D(u + 21 * Math.cos(j), y + 21 * Math.sin(j), 3, teal);
      } else if (theme === 'ancient') {
        P('M' + (u - 20) + ' ' + (y - 6) + 'l20 -14l20 14Z', col, col);
        for (let j = 0; j < 4; j++) L(u - 15 + j * 10, y - 3, u - 15 + j * 10, y + 14, col, 4);
        L(u - 19, y + 17, u + 19, y + 17, col, 4);
      } else if (['ottoman', 'worship', 'faith'].includes(theme)) {
        D(u - 3, y, 18, col);
        D(u + 5, y - 4, 16, bg);
      } else T(u, y, glyph[theme] ?? heading.slice(0, 2), 20, col, 45);
      T(v === 5 ? 230 : 266, v === 2 ? 45 : v === 3 ? 43 : 35, heading, 17, col, 299);
      if (v === 0) {
        R(41, 15, 16, 31, col);
        P('M41 46l8 -8l8 8Z', undefined, white);
        T(59, 158, '01', 13, col);
      }
      if (v === 1) {
        for (let i = 0; i < 3; i++) {
          L(27, 35 + 8 * i, 80 - i * 8, 35 + 8 * i, col);
          L(27, 166 - 8 * i, 80 - i * 8, 166 - 8 * i, col);
        }
      }
      if (v === 3) {
        for (let i = 0; i < 20; i++) L(32 + 2.7 * i, 147, 32 + 2.7 * i, 166, col, (i % 3) * 0.8 + 0.6);
      }
      if (v === 4) {
        for (let i = 0; i < 3; i++) D(40 + 14 * i, 167, 4, col);
      }
      if (v === 5) T(58, 33, 'Nº 06', 14, col);
      const content = f.copy || samples[theme] || '';
      const rows: string[] = [];
      for (const word of content.replace(/\s+/g, ' ').trim().split(' ')) {
        const i = rows.length - 1;
        if (i < 0 || rows[i].length + word.length > 39) rows.push(word);
        else rows[i] += ' ' + word;
      }
      if (!content) {
        for (let i = 0; i < 5; i++) R(124, 72 + 19 * i, [263, 287, 218, 273, 158][i], 7, i === 2 ? col : '#BBCDE0');
      } else
        rows.forEach((line, i) =>
          T(
            267,
            111 + (i - (rows.length - 1) / 2) * Math.min(18, 110 / rows.length),
            line,
            Math.min(14, 110 / rows.length),
            navy,
            308,
            false,
          ),
        );
    }
  }
  return { parts, question, answer, other, unit, explanation };
}
export function illustratedTask(f: Illustration, pos = 0, count = 5): PracticeItem {
  const { question, answer, other, unit, explanation } = paint(f);
  if (!question) throw Error('Metin gereklidir.');
  const pool = new Set(other);
  for (let k = 1; pool.size < count + 1; k++) {
    pool.add(answer + k);
    if (answer >= k) pool.add(answer - k);
  }
  pool.delete(answer);
  const choices = [...pool].slice(0, count - 1);
  choices.splice(pos % count, 0, answer);
  return { question, choices: choices.map((x) => String(x) + unit), answer: 'ABCDE'[pos % count], explanation, figure: f };
}
