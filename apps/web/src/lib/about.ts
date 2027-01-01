import { REVIEW_INTERVALS } from '@bisoru/core';

/** BiSoru'yu anlatan metinler. Ana sayfa, yapılandırılmış veri ve llms.txt aynı cümleleri kullanır. */
export const INTRO = 'BiSoru, YKS’ye hazırlanan öğrencilerin PDF test kitaplarını tarayıcıda çözdüğü ücretsiz bir çalışma sitesidir. PDF üzerine yazar, dijital optik formu doldurur, netini ve yanlışlarını takip edersin.';
export const FAQ = [
  ['BiSoru ücretli mi?', 'Hayır. PDF çözme, dijital optik form, net hesabı, yanlış defteri, forum ve istatistikler ücretsizdir. Kart bilgisi istenmez.'],
  ['Kendi test kitabımın PDF’ini yükleyebilir miyim?', 'Evet. Dosya başına en fazla 100 MB’lık PDF yükleyebilirsin. Yüklediğin PDF özeldir ve yalnızca sen görürsün. Paylaşmak istersen kaynak yönetici onayından sonra kütüphanede yayımlanır.'],
  ['TYT ve AYT neti nasıl hesaplanır?', 'Beş seçenekli sorularda dört yanlış bir doğruyu götürür. Net, doğru sayısından yanlış sayısının dörtte biri çıkarılarak bulunur. Örneğin 30 doğru ve 8 yanlış 28 net eder. Boşlar neti etkilemez.'],
  ['Yanlış defteri nasıl çalışır?', `Yanlış yaptığın sorular deftere kendiliğinden eklenir, boş bıraktıklarını eklemeyi de seçebilirsin. Doğru bildikçe soru ${REVIEW_INTERVALS.slice(1).join(', ')} gün arayla yeniden gelir. Son tekrarı da bilirsen öğrenildi sayılır.`],
  ['Çıkmış YKS soruları BiSoru’da var mı?', 'Çıkmış sorular telifli olduğu için kopyaları burada tutulmaz. Kütüphane seni ÖSYM ve MEB’in kendi sayfalarına götürür. İndirdiğin kitapçığı BiSoru’ya yükleyip çözebilirsin.'],
  ['Telefonda ve tablette kullanılabilir mi?', 'Evet. BiSoru tarayıcıda çalışır, uygulama indirmen gerekmez. Çizimlerin, cevapların ve kaldığın sayfa hesabında saklanır.'],
] as const;
