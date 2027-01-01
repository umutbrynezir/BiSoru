export const EXAMS = ['TYT', 'AYT', 'YDT'] as const;
export type Exam = (typeof EXAMS)[number];

export const SUBJECTS = [
  'Türkçe', 'Edebiyat', 'Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji',
  'Tarih', 'Coğrafya', 'Felsefe', 'Din Kültürü', 'Yabancı Dil', 'Karma',
] as const;

export const RESOURCE_KINDS = {
  SORU_BANKASI: 'Soru bankası',
  KONU_ANLATIMI: 'Konu anlatımı',
  BRANS_DENEMESI: 'Branş denemesi',
  GENEL_DENEME: 'Genel deneme',
  CIKMIS_SORU: 'Çıkmış sorular',
  DERS_NOTU: 'Ders notu',
} as const;
export type ResourceKind = keyof typeof RESOURCE_KINDS;

export const DIFFICULTIES = { KOLAY: 'Kolay', ORTA: 'Orta', ZOR: 'Zor' } as const;

export const FORUM_CATEGORIES = {
  'soru-cozum': 'Soru çözüm yardımı',
  matematik: 'Matematik',
  'turkce-edebiyat': 'Türkçe ve edebiyat',
  fen: 'Fen bilimleri',
  sosyal: 'Sosyal bilimler',
  'yabanci-dil': 'Yabancı dil',
  yks: 'YKS hazırlık',
  tercih: 'Üniversite tercihleri',
  kaynak: 'Kaynak önerileri',
  'calisma-arkadasi': 'Çalışma arkadaşları',
  sohbet: 'Motivasyon ve sohbet',
} as const;

export const ROLES = {
  STUDENT: 'Öğrenci',
  TEACHER: 'Doğrulanmış öğretmen',
  MODERATOR: 'Moderatör',
  ADMIN: 'Yönetici',
  SUPERADMIN: 'Süper yönetici',
} as const;
export type Role = keyof typeof ROLES;
const RANK: Record<Role, number> = { STUDENT: 0, TEACHER: 1, MODERATOR: 2, ADMIN: 3, SUPERADMIN: 4 };
export const hasRole = (role: string | undefined, min: Role) => (RANK[role as Role] ?? -1) >= RANK[min];
/** Bir yönetici yalnızca kendi altındaki rolleri değiştirebilir ve kendi altında bir rol verebilir. */
export const canAssignRole = (actor: Role, current: Role, next: Role) =>
  RANK[actor] >= RANK.ADMIN && RANK[actor] > RANK[current] && RANK[actor] > RANK[next];

/** ÖSYM 2027 takvimi. Takvim değişirse burası güncellenmelidir. */
export const EXAM_DATES = [
  { id: 'TYT', name: '2027 TYT', at: '2027-06-19T10:15:00+03:00' },
  { id: 'AYT', name: '2027 AYT', at: '2027-06-20T10:15:00+03:00' },
  { id: 'YDT', name: '2027 YDT', at: '2027-06-20T15:45:00+03:00' },
] as const;

/** Dosyalar kopyalanmaz. Kullanıcı kurumun kendi sayfasına gider. */
export const OFFICIAL_LINKS = [
  { title: '2026 YKS temel soru kitapçıkları ve cevap anahtarları', org: 'ÖSYM', url: 'https://osym.gov.tr/TR,34128/2026-yuksekogretim-kurumlari-sinavi-2026-yks-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi-21062026.html' },
  { title: '2025 YKS temel soru kitapçıkları ve cevap anahtarları', org: 'ÖSYM', url: 'https://www.osym.gov.tr/TR,33278/2025-yuksekogretim-kurumlari-sinavi-2025-yks-temel-soru-kitapciklari-ve-cevap-anahtarlari-yayimlandi-22062025.html' },
  { title: 'OGM Materyal: ders kitapları, testler ve denemeler', org: 'MEB', url: 'https://ogmmateryal.eba.gov.tr' },
  { title: 'YÖK Atlas: program sıralamaları ve kontenjanlar', org: 'YÖK', url: 'https://yokatlas.yok.gov.tr' },
] as const;
