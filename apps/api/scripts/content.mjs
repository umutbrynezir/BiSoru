// BiSoru tarafından üretilen özgün içerik. [soru, seçenekler, cevap, konu, ders]
export const TESTS = [
  {
    title: 'TYT Matematik Mini Deneme 1', subject: 'Matematik', difficulty: 'ORTA', kind: 'BRANS_DENEMESI',
    description: 'Temel kavramlardan olasılığa on soru. Önerilen süre 15 dakika.',
    questions: [
      ['3 · (8 − 5)² − 14 ÷ 2 işleminin sonucu kaçtır?', ['14', '17', '20', '23', '27'], 'C', 'Temel Kavramlar'],
      ['Ardışık üç tek sayının toplamı 81’dir. Buna göre bu sayıların en büyüğü kaçtır?', ['23', '25', '27', '29', '31'], 'D', 'Temel Kavramlar'],
      ['2ˣ⁺¹ = 32 olduğuna göre 3ˣ⁻² ifadesinin değeri kaçtır?', ['3', '9', '27', '81', '243'], 'B', 'Üslü Sayılar'],
      ['√75 − √12 + √27 işleminin sonucu kaçtır?', ['6√3', '7√3', '8√3', '9√3', '10√3'], 'A', 'Köklü Sayılar'],
      ['|2x − 5| = 9 denkleminin çözüm kümesindeki sayıların toplamı kaçtır?', ['2', '3', '4', '5', '6'], 'D', 'Mutlak Değer'],
      ['Bir ürün %20 kârla 360 TL’ye satılıyor. Aynı ürün %10 zararla satılsaydı satış fiyatı kaç TL olurdu?', ['260', '270', '280', '290', '300'], 'B', 'Yüzde Problemleri'],
      ['Boş bir havuzu birinci musluk tek başına 6 saatte, ikinci musluk tek başına 12 saatte dolduruyor. İkisi birlikte açılırsa boş havuz kaç saatte dolar?', ['2', '3', '4', '5', '6'], 'C', 'İşçi ve Havuz Problemleri'],
      ['f(x) = 3x − 4 olduğuna göre f(f(3)) kaçtır?', ['7', '8', '9', '10', '11'], 'E', 'Fonksiyonlar'],
      ['Hilesiz iki zar birlikte atılıyor. Üst yüze gelen sayıların toplamının 9 olma olasılığı kaçtır?', ['1/9', '1/8', '1/6', '1/4', '1/3'], 'A', 'Olasılık'],
      ['Aralarında Ece ve Mert’in de bulunduğu 5 kişi bir sıraya yan yana oturacaktır. Ece ile Mert yan yana olmak koşuluyla kaç farklı şekilde oturabilirler?', ['12', '24', '36', '48', '60'], 'D', 'Permütasyon'],
    ],
  },
  {
    title: 'TYT Fen Bilimleri Mini Deneme 1', subject: 'Karma', difficulty: 'KOLAY', kind: 'BRANS_DENEMESI',
    description: 'Dört fizik, üç kimya, üç biyoloji sorusu. Önerilen süre 12 dakika.',
    questions: [
      ['20 m/s sabit hızla ilerleyen bir araç 3 dakikada kaç kilometre yol alır?', ['0,6', '1,2', '3,6', '6', '36'], 'C', 'Hareket', 'Fizik'],
      ['Sürtünmesiz yatay düzlemde duran 4 kg kütleli cisme 12 N büyüklüğünde yatay kuvvet uygulanıyor. Cismin ivmesi kaç m/s² olur?', ['2', '3', '4', '8', '48'], 'B', 'Kuvvet', 'Fizik'],
      ['Kütlesi 200 g, hacmi 80 cm³ olan bir cismin özkütlesi kaç g/cm³ tür?', ['0,4', '1,6', '2', '2,5', '4'], 'D', 'Madde ve Özkütle', 'Fizik'],
      ['4 Ω ve 2 Ω büyüklüğündeki iki direnç seri bağlanıp 12 V’luk ideal üretece takılıyor. Devreden geçen akım kaç amperdir?', ['2', '3', '4', '6', '9'], 'A', 'Elektrik', 'Fizik'],
      ['Atom numarası 17 olan nötr bir atomun son katmanında kaç elektron bulunur?', ['1', '2', '5', '7', '8'], 'D', 'Atom ve Periyodik Sistem', 'Kimya'],
      ['Aşağıdaki olaylardan hangisi kimyasal değişime örnektir?', ['Buzun erimesi', 'Şekerin suda çözünmesi', 'Camın kırılması', 'Suyun buharlaşması', 'Demirin paslanması'], 'E', 'Kimyasal Değişimler', 'Kimya'],
      ['25 °C’de pH değeri 3 olan bir sulu çözelti için aşağıdakilerden hangisi doğrudur?', ['Nötrdür.', 'Baziktir.', 'Asidiktir.', 'Kırmızı turnusolu maviye çevirir.', 'OH⁻ derişimi H⁺ derişiminden büyüktür.'], 'C', 'Asitler ve Bazlar', 'Kimya'],
      ['Ökaryot hücrelerde oksijenli solunumla ATP üretiminin büyük bölümü hangi organelde gerçekleşir?', ['Ribozom', 'Mitokondri', 'Golgi aygıtı', 'Lizozom', 'Koful'], 'B', 'Hücre', 'Biyoloji'],
      ['Bitkiler fotosentezde ham madde olarak aşağıdakilerden hangilerini kullanır?', ['Karbondioksit ve su', 'Glikoz ve oksijen', 'Oksijen ve su', 'Glikoz ve su', 'Karbondioksit ve oksijen'], 'A', 'Fotosentez', 'Biyoloji'],
      ['Tam baskınlık gösteren bir karakter bakımından Aa × Aa çaprazlamasında çekinik fenotipli yavru oluşma olasılığı kaçtır?', ['0', '1/4', '1/2', '3/4', '1'], 'B', 'Kalıtım', 'Biyoloji'],
    ],
  },
  {
    title: 'TYT Türkçe Dil Bilgisi Testi 1', subject: 'Türkçe', difficulty: 'KOLAY', kind: 'SORU_BANKASI',
    description: 'Yazım, noktalama, anlam ve ek bilgisi üzerine sekiz soru.',
    questions: [
      ['Aşağıdaki cümlelerin hangisinde “de” nin yazımı yanlıştır?', ['Bu kitabı ben de okudum.', 'Toplantıda herkes söz aldı.', 'Sende bizimle gelmelisin.', 'Evde kimse yoktu.', 'Kalem de defter de masanın üzerinde.'], 'C', 'Yazım Kuralları'],
      ['Aşağıdaki cümlelerin hangisinde “ki” nin yazımı yanlıştır?', ['Duydum ki sınavı kazanmışsın.', 'Bahçedeki ağaç çiçek açtı.', 'Öyle sevindi ki ağladı.', 'Seninki daha güzel olmuş.', 'Anladımki bu iş zormuş.'], 'E', 'Yazım Kuralları'],
      ['“Çantama kalem ( ) defter ( ) silgi koydum ( )” cümlesindeki ayraçlara sırasıyla hangi noktalama işaretleri gelmelidir?', ['(,) (,) (.)', '(;) (;) (.)', '(,) (;) (.)', '(:) (,) (.)', '(,) (,) (:)'], 'A', 'Noktalama'],
      ['“Ağır” sözcüğü aşağıdakilerin hangisinde mecaz anlamda kullanılmıştır?', ['Bu çanta çok ağır.', 'Ağır sözleri hepimizi üzdü.', 'Ağır kutuyu yere bıraktı.', 'Onun valizi benimkinden ağırdı.', 'Masa ağır olduğu için taşıyamadık.'], 'B', 'Sözcükte Anlam'],
      ['Aşağıdaki cümlelerin hangisinde amaç-sonuç ilişkisi vardır?', ['Hastalandığı için okula gelmedi.', 'Yollar buzlandığından seferler iptal edildi.', 'Geç kaldığı için özür diledi.', 'Sınavı kazanmak için düzenli çalışıyor.', 'Elektrikler kesildiğinden film yarım kaldı.'], 'D', 'Cümlede Anlam'],
      ['Aşağıdaki cümlelerin hangisi öznel bir yargı içerir?', ['Romanın en etkileyici bölümü son sayfalarıdır.', 'Roman 1998’de yayımlandı.', 'Kitap 240 sayfadan oluşuyor.', 'Yazar İzmir’de doğdu.', 'Eser üç dile çevrildi.'], 'A', 'Cümlede Anlam'],
      ['“Sorunu çözmek için yeni bir yöntem geliştirdi.” cümlesindeki “yöntem” sözcüğünün eş anlamlısı hangisidir?', ['Amaç', 'Metot', 'Sonuç', 'Gözlem', 'Örnek'], 'B', 'Sözcükte Anlam'],
      ['Aşağıdaki sözcüklerin hangisi yapım eki almıştır?', ['Evler', 'Okulda', 'Kitabım', 'Gözlük', 'Yolu'], 'D', 'Ek Bilgisi'],
    ],
  },
];

export const DAILY = [
  ['Matematik', 'Denklemler', 'Bir sayının 3 katının 5 fazlası 26’dır. Bu sayı kaçtır?', ['5', '6', '7', '8', '9'], 'C', '3x + 5 = 26 denkleminden 3x = 21 ve x = 7 bulunur.'],
  ['Fizik', 'Hareket', '72 km/sa kaç m/s’dir?', ['10', '15', '18', '20', '25'], 'D', 'km/sa değerini m/s’ye çevirmek için 3,6’ya böleriz: 72 ÷ 3,6 = 20.'],
  ['Kimya', 'Moleküller', 'Bir CO₂ molekülünde toplam kaç atom bulunur?', ['2', '3', '4', '5', '6'], 'B', 'Bir karbon ve iki oksijen atomu vardır, toplam 3 eder.'],
  ['Biyoloji', 'Hücre Bölünmesi', 'Sağlıklı bir insanın vücut hücresinde kaç kromozom bulunur?', ['23', '44', '46', '48', '92'], 'C', 'Vücut hücreleri diploittir (2n) ve 46 kromozom taşır. 23 kromozom üreme hücrelerinde bulunur.'],
  ['Coğrafya', 'Türkiye’nin Gölleri', 'Türkiye’nin yüz ölçümü en büyük gölü hangisidir?', ['Van Gölü', 'Tuz Gölü', 'Beyşehir Gölü', 'Eğirdir Gölü', 'İznik Gölü'], 'A', 'Van Gölü yaklaşık 3.700 km² ile Türkiye’nin en büyük gölüdür.'],
  ['Tarih', 'Atatürk İlke ve İnkılapları', 'Türkiye’de cumhuriyet hangi yıl ilan edilmiştir?', ['1919', '1920', '1922', '1923', '1924'], 'D', 'Cumhuriyet 29 Ekim 1923’te ilan edilmiştir.'],
  ['Geometri', 'Dik Üçgen', 'Dik kenarları 6 cm ve 8 cm olan dik üçgenin hipotenüsü kaç cm’dir?', ['9', '10', '12', '13', '14'], 'B', 'Pisagor bağıntısından 6² + 8² = 100 ve hipotenüs 10 cm bulunur.'],
  ['Türkçe', 'Ses Bilgisi', 'Hangi sözcük “-ı, -i, -u, -ü” ekini aldığında ünsüz yumuşamasına uğrar?', ['Sepet', 'Hukuk', 'Kitap', 'Top', 'Saç'], 'C', '“Kitap” sözcüğü ek alınca “kitabı” olur. Diğerlerinde son ünsüz değişmez: sepeti, hukuku, topu, saçı.'],
];
