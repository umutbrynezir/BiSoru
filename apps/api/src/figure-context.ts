// Küçük modellerde ölçü birimlerini ve ders terimlerini tutarlı tutan konuya özel veri kümeleri.
type ChartContext = { title: string; labels: string[] };
const categories = [
  { title: 'Okul kulüplerine katılan öğrenci sayısı', labels: ['Müzik', 'Tiyatro', 'Resim', 'Satranç'] },
  { title: 'Kütüphaneden ödünç alınan kitap sayısı', labels: ['Roman', 'Öykü', 'Şiir', 'Deneme'] },
  { title: 'Dört takımın turnuva puanları', labels: ['Mavi', 'Kırmızı', 'Yeşil', 'Sarı'] },
  { title: 'Bir mağazadaki ürünlerin satış adedi', labels: ['Kalem', 'Defter', 'Silgi', 'Dosya'] },
];
const trends = [
  { title: 'Bir aracın sürati (m/s)', labels: ['0 sn', '2 sn', '4 sn', '6 sn'] },
  { title: 'Bir bisikletlinin sürati (m/s)', labels: ['0 sn', '5 sn', '10 sn', '15 sn'] },
  { title: 'Bir trenin sürati (m/s)', labels: ['0 sn', '4 sn', '8 sn', '12 sn'] },
];
export function chartContext(topic: string, kind: string): ChartContext[] {
  if (/hareket|sürat|hız|konum/.test(topic)) return trends;
  if (/iklim|sıcaklık/.test(topic)) return [{ title: 'Ölçülen hava sıcaklığı (°C)', labels: ['09.00', '12.00', '15.00', '18.00'] }];
  if (/nüfus/.test(topic)) return [{ title: 'Bir ilçenin nüfusu (bin kişi)', labels: ['2020', '2021', '2022', '2023'] }];
  if (/istatistik|grafik|veri|matematik|ortalama/.test(topic))
    return kind === 'bars' ? categories : categories.map((c) => ({ ...c, labels: ['Ocak', 'Şubat', 'Mart', 'Nisan'] }));
  return [];
}
const banks: [RegExp, string, string, string, [string, string][]][] = [
  [
    /hücre|organel/,
    'Hücre yapıları ve görevleri',
    'Yapı',
    'Görev',
    [
      ['Ribozom', 'Protein sentezi'],
      ['Mitokondri', 'Oksijenli solunum'],
      ['Kloroplast', 'Fotosentez'],
      ['Lizozom', 'Hücre içi sindirim'],
      ['Golgi aygıtı', 'Salgıların paketlenmesi'],
      ['Koful', 'Madde depolama'],
    ],
  ],
  [
    /periyodik|element|atom/,
    'Elementlerin sembolleri',
    'Element',
    'Sembol',
    [
      ['Sodyum', 'Na'],
      ['Kalsiyum', 'Ca'],
      ['Altın', 'Au'],
      ['Demir', 'Fe'],
      ['Bakır', 'Cu'],
      ['Potasyum', 'K'],
      ['Gümüş', 'Ag'],
      ['Karbon', 'C'],
    ],
  ],
  [
    /enerji|birim|fiziksel büyüklük/,
    'Fiziksel büyüklükler ve SI birimleri',
    'Büyüklük',
    'Birim',
    [
      ['Enerji', 'Joule'],
      ['Güç', 'Watt'],
      ['Elektrik akımı', 'Amper'],
      ['Kuvvet', 'Newton'],
      ['Basınç', 'Pascal'],
      ['Frekans', 'Hertz'],
    ],
  ],
  [
    /başkent|ülke/,
    'Ülkeler ve başkentleri',
    'Ülke',
    'Başkent',
    [
      ['Türkiye', 'Ankara'],
      ['İtalya', 'Roma'],
      ['Japonya', 'Tokyo'],
      ['Fransa', 'Paris'],
      ['Almanya', 'Berlin'],
      ['Portekiz', 'Lizbon'],
      ['Yunanistan', 'Atina'],
    ],
  ],
  [
    /karışım/,
    'Karışım örnekleri ve ayırma yöntemleri',
    'Karışım',
    'Yöntem',
    [
      ['Su ve zeytinyağı', 'Ayırma hunisi'],
      ['Su ve kum', 'Süzme'],
      ['Demir tozu ve kum', 'Mıknatıs'],
      ['Alkol ve su', 'Ayrımsal damıtma'],
      ['Çakıl ve kum', 'Eleme'],
      ['Tuzlu su', 'Buharlaştırma'],
    ],
  ],
];
export function tableBank(topic: string) {
  const entry = banks.find(([pat]) => pat.test(topic));
  if (!entry) return;
  const [, title, first, second, rows] = entry;
  return { title, first, second, rows };
}
