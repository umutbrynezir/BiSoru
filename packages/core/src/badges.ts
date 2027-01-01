import { shiftDay } from './review.js';

export const BADGE_GROUPS = {
  questions: 'Sorular',
  exams: 'Testler',
  streaks: 'Düzen',
  daily: 'Günlük çalışma',
  review: 'Tekrar',
  library: 'Kütüphane',
  community: 'Topluluk',
} as const;
export type BadgeGroup = keyof typeof BADGE_GROUPS;

export interface BadgeInput {
  answered: number;
  finished: number;
  streak: number;
  accepted: number;
  learned: number;
  bestDay?: number;
  days?: number;
  different?: number;
  perfect?: number;
  daily?: number;
  minutes?: number;
  notes?: number;
  mastered?: number;
  saved?: number;
  published?: number;
  created?: number;
  threads?: number;
  replies?: number;
}
export type BadgeMetric = keyof BadgeInput;
type Milestone = readonly [goal: number, id: string, name: string];
const number = (n: number) => n.toLocaleString('tr-TR');
// Her satır aynı ölçütün artan hedeflerine karşılık gelir.
const rewards: Record<BadgeMetric, number[]> = {
  answered: [50, 100, 150, 250, 400, 600, 1000],
  bestDay: [200],
  finished: [50, 100, 200, 300, 500],
  different: [100, 250],
  perfect: [150],
  days: [300, 600, 1200],
  streak: [100, 200, 350, 500, 1000],
  daily: [50, 150, 300, 600],
  minutes: [100, 200, 400, 600],
  learned: [50, 150, 300, 500],
  notes: [50, 100, 200],
  mastered: [250],
  saved: [50, 100, 150],
  published: [150, 400],
  created: [100, 200, 400],
  threads: [50, 150],
  replies: [50, 150, 300],
  accepted: [150, 300, 600],
};
export function levelFor(xp: number) {
  // Seviye 2 için 100, sonraki her seviye için 50 XP daha fazla gerekir.
  let level = 1,
    start = 0,
    needed = 100;
  while (xp >= start + needed) {
    start += needed;
    level++;
    needed += 50;
  }
  return { xp, level, progress: xp - start, needed, remaining: start + needed - xp };
}
function series(group: BadgeGroup, metric: BadgeMetric, unit: string, describe: (n: string) => string, steps: Milestone[]) {
  return steps.map(([goal, id, name], i) => ({
    id,
    name,
    group,
    metric,
    goal,
    unit,
    tier: i + 1,
    xp: rewards[metric][i],
    rule: describe(number(goal)),
  }));
}

export const badgeCatalog = [
  ...series('questions', 'answered', 'soru', (n) => n + ' soru cevapla.', [
    [1, 'ilk-soru', 'İlk işaret'],
    [25, 'yirmi-bes', 'Isınma turu'],
    [100, 'yuz-soru', '100 soru'],
    [500, 'bes-yuz', '500 soru'],
    [1000, 'bin-soru', '1000 soru'],
    [5000, 'bes-bin', 'Soru maratonu'],
    [10000, 'on-bin', 'On binler kulübü'],
  ]),
  ...series('questions', 'bestDay', 'soru', (n) => 'Bir günde ' + n + ' soru cevapla.', [[100, 'gunluk-yuz', 'Günün yıldızı']]),
  ...series('exams', 'finished', 'test', (n) => n + ' test bitir.', [
    [1, 'ilk-test', 'İlk test'],
    [5, 'bes-test', 'Beşli seri'],
    [20, 'yirmi-test', 'Test tutkunu'],
    [50, 'elli-test', 'Deneme ustası'],
    [100, 'yuz-test', 'Yüzüncü final'],
  ]),
  ...series('exams', 'different', 'kaynak', (n) => n + ' farklı kaynaktan test bitir.', [
    [3, 'uc-kaynak', 'Keşif turu'],
    [10, 'on-kaynak', 'Çok yönlü'],
  ]),
  ...series('exams', 'perfect', 'test', () => 'En az 5 soruluk bir testi eksiksiz ve hatasız bitir.', [
    [1, 'tam-isabet', 'Tam isabet'],
  ]),
  ...series('streaks', 'streak', 'gün', (n) => n + ' gün üst üste çalış.', [
    [3, 'uc-gun', 'Ritmi yakala'],
    [7, 'yedi-gun', '7 gün seri'],
    [14, 'iki-hafta', 'İki hafta'],
    [30, 'otuz-gun', 'Kesintisiz 30'],
    [100, 'yuz-gun', 'Çelik irade'],
  ]),
  ...series('streaks', 'days', 'gün', (n) => 'Toplam ' + n + ' farklı gün çalış.', [
    [30, 'aktif-otuz', 'Adım adım'],
    [100, 'aktif-yuz', 'İstikrar'],
    [365, 'aktif-yil', 'Bir yıl emek'],
  ]),
  ...series('daily', 'daily', 'gün', (n) => (n === '1' ? 'Günün sorusunu yanıtla.' : n + ' farklı günde günün sorusunu yanıtla.'), [
    [1, 'gunun-ilki', 'Günün sorusu'],
    [7, 'gunun-yedi', 'Günlük alışkanlık'],
    [30, 'gunun-otuz', 'Sabah rutini'],
    [100, 'gunun-yuz', 'Takvim ustası'],
  ]),
  ...series('daily', 'minutes', 'dk', (n) => 'Toplam ' + n + ' dakika çalış.', [
    [60, 'bir-saat', 'İlk saat'],
    [600, 'on-saat', 'Derin odak'],
    [3000, 'elli-saat', '50 saat'],
    [6000, 'yuz-saat', 'Zaman ustası'],
  ]),
  ...series('review', 'learned', 'soru', (n) => n + ' yanlışını öğrenilenlere taşı.', [
    [1, 'ilk-telafi', 'İkinci şans'],
    [10, 'telafi', 'Telafi'],
    [50, 'elli-telafi', 'Geri dönüş'],
    [100, 'yuz-telafi', 'Yanlıştan öğren'],
  ]),
  ...series(
    'review',
    'notes',
    'not',
    (n) => (n === '1' ? 'Yanlış defterinde bir soruya not ekle.' : 'Yanlış defterinde ' + n + ' farklı soruya not ekle.'),
    [
      [1, 'ilk-not', 'Kenar notu'],
      [10, 'on-not', 'Not defteri'],
      [25, 'yirmi-bes-not', 'Dikkatli göz'],
    ],
  ),
  ...series('review', 'mastered', 'soru', () => 'Bir soruda 5 tekrar aşamasını da tamamla.', [[1, 'kalici', 'Kalıcı öğrenme']]),
  ...series('library', 'saved', 'kaynak', (n) => 'Kütüphanene ' + n + ' kaynak kaydet.', [
    [1, 'ilk-kayit', 'İlk yer imi'],
    [5, 'bes-kayit', 'Kitap rafı'],
    [20, 'yirmi-kayit', 'Koleksiyoncu'],
  ]),
  ...series('library', 'created', 'test', (n) => 'Soru Atölyesi’nde ' + n + ' çözümlü test oluştur.', [
    [1, 'ilk-atolye', 'Soru yazarı'],
    [5, 'bes-atolye', 'Test tasarımcısı'],
    [20, 'yirmi-atolye', 'Atölye ustası'],
  ]),
  ...series('library', 'published', 'kaynak', (n) => n + ' kaynağın toplulukta yayımlansın.', [
    [1, 'ilk-paylasim', 'Paylaşımcı'],
    [5, 'bes-paylasim', 'Kaynak elçisi'],
  ]),
  ...series('community', 'threads', 'konu', (n) => 'Forumda ' + n + ' konu aç.', [
    [1, 'ilk-konu', 'İlk söz'],
    [10, 'on-konu', 'Meraklı zihin'],
  ]),
  ...series('community', 'replies', 'yorum', (n) => 'Forumda ' + n + ' yorum yaz.', [
    [1, 'ilk-yanit', 'Sohbete katıl'],
    [25, 'yirmi-bes-yanit', 'Fikir ortağı'],
    [100, 'yuz-yanit', 'Topluluğun sesi'],
  ]),
  ...series('community', 'accepted', 'cevap', (n) => n + ' cevabın en iyi cevap seçilsin.', [
    [1, 'yardimci', 'Yardımsever'],
    [5, 'rehber', 'Rehber'],
    [25, 'usta', 'Yol gösteren'],
  ]),
];

export function badgesFor(input: BadgeInput, showProgress = true, awarded: ReadonlyMap<string, number> = new Map()) {
  return badgeCatalog.map((b) => {
    const value = Math.max(0, input[b.metric] ?? 0);
    const earned = awarded.has(b.id) || value >= b.goal;
    return { ...b, xp: awarded.get(b.id) ?? b.xp, earned, current: showProgress ? (earned ? b.goal : value) : null };
  });
}
export type Badge = ReturnType<typeof badgesFor>[number];

export function studyMilestones(days: { date: string; answered: number; seconds: number }[]) {
  let previous = '',
    run = 0,
    longest = 0,
    active = 0,
    total = 0,
    seconds = 0,
    bestDay = 0;
  for (const d of days.slice().sort((a, b) => a.date.localeCompare(b.date))) {
    total += d.answered;
    seconds += d.seconds;
    bestDay = Math.max(bestDay, d.answered);
    if (!d.answered && d.seconds < 60) continue;
    active++;
    run = previous && shiftDay(previous, 1) === d.date ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = d.date;
  }
  return { answered: total, minutes: Math.floor(seconds / 60), bestDay, days: active, streak: longest };
}
