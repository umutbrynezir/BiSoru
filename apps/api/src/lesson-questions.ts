import { randomInt } from 'node:crypto';
import { atomShells, lessonNames, type LessonKind, type LessonFigure, type PracticeItem } from '@bisoru/core';
import { z } from 'zod';

type Quiz = { figure: LessonFigure; question: string; answer: string; choices: string[]; explanation: string };
const letters = 'ABCDE';
function pick(figure: LessonFigure, question: string, explanation: string, correct: string, wrong: string[], count: number): Quiz {
  const pool = [...new Set(wrong)].filter((s) => s && s !== correct);
  if (!correct || pool.length < count - 1) throw Error('Seçenek sayısı yetersiz.');
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const choices = pool.slice(0, count - 1),
    ix = randomInt(count);
  choices.splice(ix, 0, correct);
  return { figure, question, explanation, choices, answer: letters[ix] };
}
const fmt = (n: number) => n.toLocaleString('tr-TR', { useGrouping: false, maximumFractionDigits: 3 });
const time = (m: number) => String(Math.floor(m / 60)).padStart(2, '0') + '.' + String(m % 60).padStart(2, '0');
export function lessonProblem(kind: LessonKind, n: number, k: number, t: number, count: number): Quiz {
  const number = (values: number[], question: string, why: string, answer: number, wrong: number[], suffix = '') => {
    const show = (v: number) => fmt(v) + suffix;
    const pool = wrong.concat([answer + 1, answer + 2, answer + 3, answer + 4, answer - 1, answer - 2]).filter((x) => x >= 0);
    return pick({ kind, values, labels: [] }, question, why, show(answer), pool.map(show), count);
  };
  switch (kind) {
    case 'venn': {
      const a = n + 3,
        b = k + 2,
        c = t + 4,
        d = n + k;
      const options = [
        ['yalnız bir kulübe katılan', a + c, a + ' + ' + c],
        ['en az bir kulübe katılan', a + b + c, a + ' + ' + b + ' + ' + c],
        ['B kulübüne katılmayan', a + d, a + ' + ' + d],
      ] as const;
      const [label, answer, eq] = options[t % 3];
      return number(
        [a, b, c, d],
        'Bir sınıftaki öğrencilerin A ve B kulüplerine katılımı gösterilmiştir. Sayılar ilgili bölgedeki öğrenci sayısını verdiğine göre ' +
          label +
          ' kaç öğrenci vardır?',
        'İstenen bölgelerdeki sayılar toplanır. ' + eq + ' = ' + answer + '.',
        answer,
        [a, b, c, d, a + b, b + c, a + b + c + d],
      );
    }
    case 'coordinate': {
      const m = 1 + (n % 3),
        b = 1 + (k % 3),
        x = t + 3,
        y = m * x + b,
        ax = 1 - (t % 4);
      return number(
        [m, b, ax],
        'Grafiği verilen doğrusal f fonksiyonuna göre f(' + x + ') kaçtır?',
        'Eğim (' +
          (2 * m + b) +
          ' − (' +
          (b + m * ax) +
          ')) / (2 − (' +
          ax +
          ')) = ' +
          m +
          '. Doğru y eksenini ' +
          b +
          ' noktasında keser. f(' +
          x +
          ') = ' +
          m +
          ' × ' +
          x +
          ' + ' +
          b +
          ' = ' +
          y +
          '.',
        y,
        [m * x, m * x - b, b * x + m, x + b, y + m],
      );
    }
    case 'sector': {
      const r = 6 * n,
        degrees = [30, 60, 90, 120, 150][k % 5],
        area = t % 2 === 0,
        answer = (degrees * (area ? r * r : 2 * r)) / 360;
      return number(
        [r, degrees],
        'O merkezli çemberde ' + (area ? 'yeşil daire diliminin alanı kaç cm²’dir?' : 'AB kısa yayının uzunluğu kaç cm’dir?'),
        'Dilim tam dairenin ' +
          degrees +
          '/360 kadarıdır. ' +
          (area ? 'Alan = π × ' + r + '²' : 'Yay uzunluğu = 2π × ' + r) +
          ' × ' +
          degrees +
          '/360 = ' +
          fmt(answer) +
          'π.',
        answer,
        [answer * 2, answer / 2, answer * 3, answer + r, answer + 2],
        'π',
      );
    }
    case 'forces': {
      const m = n + 1,
        left = k + 3,
        right = left + m * t;
      return number(
        [m, left, right],
        'Şekildeki cisme yatay doğrultuda yalnızca gösterilen iki kuvvet etki ediyor. Cismin ivmesinin büyüklüğü kaç m/s²’dir?',
        'Kuvvetler zıt yönlüdür. Net kuvvet ' +
          right +
          ' − ' +
          left +
          ' = ' +
          (right - left) +
          ' N. İvme ' +
          (right - left) +
          ' / ' +
          m +
          ' = ' +
          t +
          ' m/s² olur.',
        t,
        [m, right - left, left + m, t + m, t * 2],
      );
    }
    case 'atom': {
      const electrons = 1 + ((n + 2 * k) % 18);
      const neutrons =
        [0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22][electrons - 1] +
        (t % 3 === 0 && [8, 10, 12, 14, 16, 18].includes(electrons)
          ? 2
          : t % 3 === 1 && ![2, 4, 5, 9, 11, 13, 15, 17, 18].includes(electrons)
            ? 1
            : 0);
      const mass = electrons + neutrons;
      return number(
        [electrons, neutrons],
        'Şekilde bir nötr atomun elektron dağılımı ve nötron sayısı verilmiştir. Bu atomun kütle numarası kaçtır?',
        'Elektron sayısı ' +
          atomShells(electrons).join(' + ') +
          ' = ' +
          electrons +
          ' olur. Atom nötr olduğundan proton sayısı da ' +
          electrons +
          ' olur. Kütle numarası ' +
          electrons +
          ' + ' +
          neutrons +
          ' = ' +
          mass +
          '.',
        mass,
        [electrons, neutrons, 2 * electrons, mass + electrons, mass + neutrons],
      );
    }
    case 'solution': {
      const a = 50 * n,
        c = 50 * k,
        b = 2 + t,
        d = b + n + k,
        answer = b + k;
      return number(
        [a, b, c, d],
        'Kütlece tuz yüzdeleri verilen iki çözelti, kayıp ve çökelme olmadan karıştırılıyor. Son çözeltinin kütlece yüzde kaçı tuzdur?',
        'Toplam tuz kütlesi (' +
          a +
          ' × ' +
          b +
          ' + ' +
          c +
          ' × ' +
          d +
          ') / 100 = ' +
          fmt((a * b + c * d) / 100) +
          ' g olur. Bu değer ' +
          (a + c) +
          ' grama oranlanıp 100 ile çarpılınca %' +
          answer +
          ' bulunur.',
        answer,
        [b, d, (b + d) / 2, b + d, answer + 2],
      );
    }
    case 'food': {
      const e = 1000 * (n * 9 + k),
        level = 2 + (t % 3),
        answer = e / 10 ** (level - 1);
      return number(
        [e, level],
        'Bu ekosistemde bir basamaktaki enerjinin %10’u bir üst basamağa aktarılıyor. Soru işaretiyle gösterilen basamakta kaç kJ enerji bulunur?',
        'Üreticiden başlayarak enerji her geçişte 10’a bölünür. ' + e + ' / ' + 10 ** (level - 1) + ' = ' + answer + ' kJ.',
        answer,
        [answer * 10, answer / 10, answer * 2, answer * 5, answer * 100],
      );
    }
    case 'pedigree': {
      const parent = n % 3,
        child = 1 + (k % 3),
        sex = t % 2,
        values = [parent, child, sex, Number(t > 4)],
        affected = parent > 0;
      const ctx = 'Soyağacında otozomal çekinik bir özellik gösterilmiştir. Mutasyon olmadığına göre ';
      const why = affected
        ? 'Boyalı ebeveyn aa’dır. Özelliği gösteren bir çocukları olduğundan diğer ebeveyn Aa’dır.'
        : 'Boyasız iki ebeveynin aa genotipli çocuğu olduğundan ikisi de Aa’dır.';
      if (t > 6)
        return pick(
          { kind, values, labels: [] },
          ctx + 'baba ve annenin genotipleri sırasıyla hangisidir? (A baskın, a çekinik.)',
          why,
          ['Aa – Aa', 'aa – Aa', 'Aa – aa'][parent],
          ['Aa – Aa', 'aa – Aa', 'Aa – aa', 'AA – Aa', 'Aa – AA', 'aa – aa'],
          count,
        );
      const both = t > 3;
      return pick(
        { kind, values, labels: [] },
        ctx +
          'bu çiftin bir sonraki çocuğunun ' +
          (both ? 'erkek olması ve özelliği göstermesi' : 'özelliği göstermesi') +
          ' olasılığı kaçtır?',
        why +
          ' Çocuğun aa olma olasılığı ' +
          (affected ? '1/2' : '1/4') +
          ' olur.' +
          (both ? ' Erkek olma olasılığıyla çarpılır. Sonuç ' + (affected ? '1/4' : '1/8') + ' olur.' : ''),
        both ? (affected ? '1/4' : '1/8') : affected ? '1/2' : '1/4',
        ['0', '1/8', '1/4', '1/2', '3/4', '1'],
        count,
      );
    }
    case 'contour': {
      const a = n * 100,
        b = k * 10,
        high = t % 2 === 0,
        answer = a + b * (high ? 3 : 2);
      return number(
        [a, b],
        'Bir tepeyi gösteren izohips haritasında ' + (high ? 'L' : 'K') + ' noktasının deniz seviyesinden yüksekliği kaç metredir?',
        'Tepeye doğru yükselti artar. Dıştaki ' +
          a +
          ' m eğrisinden itibaren ' +
          (high ? 3 : 2) +
          ' aralık vardır. ' +
          a +
          ' + ' +
          (high ? 3 : 2) +
          ' × ' +
          b +
          ' = ' +
          answer +
          ' m.',
        answer,
        [a - b, a, a + b, a + 2 * b, a + 3 * b, a + 4 * b, a + 5 * b],
      );
    }
    case 'longitude': {
      const a = n * 4,
        b = a + 5 * k,
        h = t + 5,
        m = h * 60,
        delta = (b - a) * 4;
      return pick(
        { kind, values: [a, b, h], labels: [] },
        'Şemada doğu boylamları verilen K ve L merkezlerinden K’de yerel saat gösterilmiştir. Aynı anda L’de yerel saat kaçtır?',
        'L doğudadır ve yerel saati ileridir. Boylam farkı ' +
          (b - a) +
          '° olduğundan ' +
          delta +
          ' dakika eklenir. Saat ' +
          time(m + delta) +
          ' olur.',
        time(m + delta),
        [m - delta, m, m + delta / 2, m + delta + 20, m + delta - 10].map(time),
        count,
      );
    }
    default:
      throw new Error('Bu şekil metin gerektiriyor.');
  }
}
// Each entry links a context, three consecutive lines and a rationale.
// Mask any one line. Distractors occupy the same position in other passages.
const passages = {
  flow: [
    [
      'Sanat ve gözlem',
      'Ressam her sabah aynı pencerenin önünde çalıştı.',
      'Değişen ışıkla evlerin renkleri de değişiyordu.',
      'Böylece tek bir manzaradan onlarca farklı tablo çıktı.',
      'Işıktaki değişim, aynı manzaradan farklı tablolar çıkmasını açıklar.',
    ],
    [
      'Kitap ve hafıza',
      'Yıllar önce okuduğum romanı yeniden açtım.',
      'Kenarlarında çocukken aldığım notları buldum.',
      'Bu satırlar bana o günlerde neler düşündüğümü hatırlattı.',
      'Kitabın kenarındaki notlar geçmişteki düşüncelere ulaşmayı sağlar.',
    ],
    [
      'Doğa ve araştırma',
      'Adadaki kuşları ürkütmeden saymak istiyorduk.',
      'Bu yüzden yuvaları uzaktan gören kameralar kurduk.',
      'Kayıtları inceleyince adada kırk çift yaşadığını gördük.',
      'Uzaktan kayıt almak kuşları rahatsız etmeden sayma amacına hizmet eder.',
    ],
    [
      'Mimari ve iklim',
      'Kasabanın eski sokakları çok dardı.',
      'Karşılıklı evlerin gölgeleri öğle vakti bile birleşirdi.',
      'Bu sayede yazın en sıcak günlerinde bile serin yürürdük.',
      'Evlerin birbirine yakınlığı gölgeyi, gölge de serinliği açıklar.',
    ],
    [
      'Dil ve çeviri',
      'Çevirmen, deyimleri sözcük sözcük aktarmıştı.',
      'Oysa bu sözler yeni dilde bambaşka anlamlar kazanıyordu.',
      'Bu nedenle ikinci baskıda deyimlerin yerel karşılıklarını kullandı.',
      'Deyimlerin anlam kaybı, çevirmenin yöntem değiştirmesine yol açar.',
    ],
    [
      'Müzik ve öğrenme',
      'Piyanoda bu parçayı bir türlü bitiremiyordum.',
      'Öğretmenim zor bölümleri yavaşça tekrarlamamı önerdi.',
      'Bu alıştırmayla bir haftada eserin tamamını çalabildim.',
      'Öğretmenin önerdiği tekrar, son cümledeki alıştırmadır.',
    ],
    [
      'Arşiv ve tarih',
      'Sergideki fotoğrafın hangi yıl çekildiği bilinmiyordu.',
      'Bir köşede, tarihi okunan bir gazete fark ettik.',
      'Bu ipucu sayesinde fotoğrafın en erken ne zaman çekilmiş olabileceğini saptadık.',
      'Gazetenin tarihi fotoğrafın çekilebileceği en erken zamanı sınırlar.',
    ],
    [
      'Su ve tasarım',
      'Okul bahçesinde sulama için çok su harcanıyordu.',
      'Çatıdan akan yağmuru bir depoda toplamaya başladık.',
      'Artık çiçekleri çoğunlukla bu birikmiş suyla suluyoruz.',
      'Son cümledeki birikmiş su, depoda toplanan yağmurdur.',
    ],
    [
      'Edebiyat ve anlatıcı',
      'Öyküyü önce çocuğun gözünden yazmıştım.',
      'Sonra aynı olayları annesinin ağzından anlattım.',
      'Anlatıcıdaki bu değişiklik, okurun olaylara bakışını da değiştirdi.',
      'Bakış açısındaki değişim, anlatıcının çocuktan anneye geçişine dayanır.',
    ],
    [
      'Bilim ve deney',
      'İki saksıya aynı türden tohumlar ektik.',
      'Biri güneş alırken diğeri gölgede kaldı. Su miktarları eşitti.',
      'Amacımız ışığın büyüme üzerindeki etkisini karşılaştırmaktı.',
      'Deneyde su miktarı aynı tutulup ışık koşulları karşılaştırılır.',
    ],
  ],
  dialogue: [
    [
      'Travel',
      'Has the last train to Oxford left yet?',
      'No, it leaves in ten minutes from platform four.',
      'Great! I still have time to catch it.',
      'Trenin henüz kalkmamış olması yolcunun yetişebileceğini açıklar.',
    ],
    [
      'Library',
      'Can I keep these books for another week?',
      'Yes, just renew them online before Friday.',
      'Thanks. I will log in and extend the loan tonight.',
      'Kitapların ödünç süresini internetten uzatma önerisi son yanıtla eşleşir.',
    ],
    [
      'Art',
      'Why is the portrait gallery closed today?',
      'They are installing a new exhibition. It opens on Monday.',
      'Then let us come back on Monday to see the new paintings.',
      'Sergi hazırlığı kapanma nedenini ve pazartesi gününün önemini açıklar.',
    ],
    [
      'Shopping',
      'Can I exchange this jacket for a larger size?',
      'Sure. Could I see your receipt first?',
      'Here it is. I kept it in the bag.',
      'Satış görevlisinin istediği fiş, müşterinin çantada sakladığı belgedir.',
    ],
    [
      'Weather',
      'Should we still go hiking tomorrow?',
      'A storm is expected. How about an indoor activity instead?',
      'Good point. We could try the climbing gym.',
      'Fırtına beklentisi, doğa yürüyüşünden kapalı alanda tırmanışa geçişi açıklar.',
    ],
    [
      'Food',
      'Does this soup contain any dairy products?',
      'Yes, there is cream in it. The salad is dairy-free.',
      'I will have the salad then, as I cannot eat dairy.',
      'Çorba krema içerdiğinden süt ürünü tüketemeyen kişi salatayı seçer.',
    ],
    [
      'Education',
      'Did you manage to submit your essay on time?',
      'My laptop failed, but the teacher gave me an extension.',
      'What a relief! When is your new deadline?',
      'Ek süre verilmesi, yeni teslim tarihinin sorulmasını açıklar.',
    ],
    [
      'Technology',
      'Why does the screen go dark so quickly?',
      'The battery saver is on. You can disable it in settings.',
      'I just turned it off and the screen stays bright now.',
      'Ekranın kararması, pil tasarrufu ayarı kapatılınca düzelir.',
    ],
    [
      'Environment',
      'How can we cut down on plastic at the festival?',
      'We could lend visitors reusable cups for a small deposit.',
      'Good idea. We can refund it when they return the cups.',
      'İade edilecek tutar, tekrar kullanılabilir bardaklar için alınan depozitodur.',
    ],
    [
      'Work',
      'Could we move our team meeting to the afternoon?',
      'I am free after two. Would three work for you?',
      'Three is perfect. I will update the calendar.',
      'Toplantı için önerilen saat üç, son konuşmada kabul edilir.',
    ],
  ],
};
function passage(kind: 'flow' | 'dialogue', focus: string, mask: number, count: number) {
  const bank = passages[kind],
    entry = bank.find((r) => r[0] === focus)!;
  const labels = entry.slice(1, 4),
    correct = labels[mask];
  labels[mask] = kind === 'dialogue' ? '— — —' : '?';
  return pick(
    { kind, values: [], labels },
    kind === 'flow'
      ? 'Paragrafta düşüncenin akışına göre ' + (mask + 1) + '. kutuya hangi cümle getirilmelidir?'
      : 'Which sentence best completes the conversation?',
    entry[4],
    correct,
    bank.filter((r) => r !== entry).map((r) => r[mask + 1]),
    count,
  );
}

const clusters = {
  author: [
    ['Reşat Nuri Güntekin', 'Çalıkuşu', 'Yaprak Dökümü', 'Dudaktan Kalbe'],
    ['Halit Ziya Uşaklıgil', 'Mai ve Siyah', 'Aşk-ı Memnu', 'Kırık Hayatlar'],
    ['Yakup Kadri Karaosmanoğlu', 'Yaban', 'Kiralık Konak', 'Ankara'],
    ['Halide Edip Adıvar', 'Ateşten Gömlek', 'Sinekli Bakkal', 'Vurun Kahpeye'],
    ['Namık Kemal', 'İntibah', 'Cezmi', 'Vatan Yahut Silistre'],
    ['Ahmet Hamdi Tanpınar', 'Huzur', 'Beş Şehir', 'Saatleri Ayarlama Enstitüsü'],
    ['Cahit Sıtkı Tarancı', 'Otuz Beş Yaş', 'Düşten Güzel', 'Ömrümde Sükût'],
    ['Yahya Kemal Beyatlı', 'Kendi Gök Kubbemiz', 'Eski Şiirin Rüzgârıyle', 'Rubailer'],
    ['Necip Fazıl Kısakürek', 'Çile', 'Kaldırımlar', 'Bir Adam Yaratmak'],
    ['Orhan Veli Kanık', 'Vazgeçemediğim', 'Destan Gibi', 'Yenisi'],
    ['Haldun Taner', 'Keşanlı Ali Destanı', 'Gözlerimi Kaparım Vazifemi Yaparım', 'Sersem Kocanın Kurnaz Karısı'],
    ['Şinasi', 'Şair Evlenmesi', 'Durûb-ı Emsâl-i Osmaniye', 'Müntehabat-ı Eşar'],
  ],
  ideas: [
    ['Rasyonalizm', 'Akıl', 'Doğuştan ilkeler', 'Tümdengelim'],
    ['Empirizm', 'Duyu verileri', 'Deneyim', 'Boş levha'],
    ['Kritisizm', 'Kant', 'Deneyimin içeriği', 'Zihnin düzenleyici rolü'],
    ['Septisizm', 'Kuşku', 'Yargıyı askıya alma', 'Kesinliği sorgulama'],
    ['Pragmatizm', 'Eylem', 'Pratik sonuçlar', 'İşe yararlık'],
    ['Materyalizm', 'Maddi gerçeklik', 'Maddenin önceliği', 'Maddi süreçler'],
    ['Düalizm', 'İki töz', 'Düşünen zihin', 'Yer kaplayan madde'],
    ['Varoluşçuluk', 'Özgür seçim', 'Sorumluluk', 'Varoluş özden önce gelir'],
    ['Hedonizm', 'Haz', 'Acıdan kaçınma', 'En yüksek iyi olarak haz'],
    ['Faydacılık', 'Toplumsal yarar', 'En çok kişi', 'En yüksek mutluluk'],
    ['Ödev etiği', 'İyi isteme', 'Kategorik buyruk', 'Evrensel ahlak yasası'],
  ],
  virtue: [
    ['Adalet', 'Hakkı gözetme', 'Tarafsız olma', 'Haksızlığı giderme'],
    ['Emanet', 'Güveni koruma', 'Görevi özenle yapma', 'Aldığını geri verme'],
    ['İstişare', 'Fikir alışverişi', 'Uzmanlara danışma', 'Birlikte değerlendirme'],
    ['Sabır', 'Güçlüğe dayanma', 'Yılmadan sürdürme', 'Acele etmeden bekleme'],
    ['Tevekkül', 'Çaba gösterme', 'Tedbir alma', 'Sonucu Allah’a bırakma'],
    ['İhlas', 'Samimiyet', 'Gösterişten kaçınma', 'Allah rızasını gözetme'],
    ['Tevazu', 'Alçak gönüllülük', 'Kibirden uzak durma', 'Üstünlük taslamama'],
    ['İsraf', 'Savurganlık', 'Ölçüsüz tüketim', 'Kaynakları boşa harcama'],
    ['Şükür', 'Nimeti fark etme', 'Minnettar olma', 'Nimeti iyi kullanma'],
  ],
};
const timelines: Record<string, [string, string][]> = {
  Osmanlı: [
    ['1453', 'İstanbul’un fethi'],
    ['1514', 'Çaldıran Savaşı'],
    ['1526', 'Mohaç Savaşı'],
    ['1538', 'Preveze Zaferi'],
    ['1699', 'Karlofça Antlaşması'],
    ['1718', 'Pasarofça Antlaşması'],
    ['1839', 'Tanzimat Fermanı'],
    ['1856', 'Islahat Fermanı'],
    ['1876', 'I. Meşrutiyet'],
    ['1908', 'II. Meşrutiyet'],
  ],
  'Millî Mücadele': [
    ['19 May 1919', 'Samsun’a çıkış'],
    ['22 Haz 1919', 'Amasya Genelgesi'],
    ['23 Tem 1919', 'Erzurum Kongresi'],
    ['4 Eyl 1919', 'Sivas Kongresi'],
    ['23 Nis 1920', 'TBMM’nin açılışı'],
    ['16 Mar 1921', 'Moskova Antlaşması'],
    ['26 Ağu 1922', 'Büyük Taarruz'],
    ['11 Eki 1922', 'Mudanya Ateşkesi'],
    ['24 Tem 1923', 'Lozan Antlaşması'],
  ],
  Cumhuriyet: [
    ['1923', 'Cumhuriyetin ilanı'],
    ['1924', 'Halifeliğin kaldırılması'],
    ['1925', 'Şapka Kanunu'],
    ['1926', 'Medeni Kanun'],
    ['1928', 'Harf İnkılabı'],
    ['1931', 'TTK’nin kuruluşu'],
    ['1932', 'TDK’nin kuruluşu'],
    ['1934', 'Soyadı Kanunu'],
    ['1936', 'Montrö Sözleşmesi'],
    ['1939', 'Hatay’ın katılımı'],
  ],
};
const orders = [
  [1, 2, 3],
  [1, 3, 2],
  [2, 1, 3],
  [2, 3, 1],
  [3, 1, 2],
  [3, 2, 1],
];
export function lessonPool(kind: LessonKind, topic: string) {
  const t = topic.toLocaleLowerCase('tr-TR');
  if (kind === 'flow' || kind === 'dialogue') return passages[kind].map((r) => r[0]);
  if (kind === 'timeline')
    return /osmanlı/.test(t)
      ? ['Osmanlı']
      : /mücadele|kurtuluş/.test(t)
        ? ['Millî Mücadele']
        : /inkılap|cumhuriyet/.test(t)
          ? ['Cumhuriyet']
          : Object.keys(timelines);
  if (kind === 'author' || kind === 'ideas' || kind === 'virtue') {
    const list = clusters[kind].map((r) => r[0]);
    if (kind === 'author' && /şiir/.test(t)) return list.slice(6, 10);
    if (kind === 'author' && /roman/.test(t)) return list.slice(0, 6);
    if (kind === 'author' && /tiyatro/.test(t)) return [list[4], ...list.slice(10)];
    if (kind === 'ideas' && /bilgi/.test(t)) return list.slice(0, 5);
    if (kind === 'ideas' && /varlık/.test(t)) return list.slice(5, 8);
    if (kind === 'ideas' && /ahlak/.test(t)) return list.slice(8);
    return list;
  }
  return [];
}

function concept(kind: 'author' | 'ideas' | 'virtue', key: string, variant: number, count: number) {
  const bank = clusters[kind],
    row = bank.find((r) => r[0] === key)!;
  const clues = orders[Math.floor(variant / 4) % 6].map((i) => row[i]);
  const mask = variant % 4;
  const labels = [key, ...clues];
  const answer = labels[mask];
  labels[mask] = '?';
  const isAuthor = kind === 'author';
  const question =
    mask === 0
      ? isAuthor
        ? 'Şemadaki eserlerin yazarı kimdir?'
        : 'Şemadaki üç ipucu hangi kavrama işaret eder?'
      : isAuthor
        ? 'Şemadaki yazara ait diğer eser hangisidir?'
        : 'Soru işaretinin yerine hangi ifade gelmelidir?';
  const wrong = bank.filter((r) => r !== row).map((r) => r[mask]);
  return pick(
    { kind, values: [], labels },
    question,
    key + ' ile ilişkili üç örnek “' + clues.join('”, “') + '” şeklindedir.',
    answer,
    wrong,
    count,
  );
}
function timeline(key: string, variant: number, count: number) {
  const bank = timelines[key];
  const combos: number[][] = [];
  for (let i = 0; i < bank.length - 2; i++)
    for (let j = i + 1; j < bank.length - 1; j++) for (let k = j + 1; k < bank.length; k++) combos.push([i, j, k]);
  const subset = combos[variant % combos.length].map((i) => bank[i]);
  const missing = variant % 3;
  const labels = subset.flatMap(([date, event], i) => [date, i === missing ? '?' : event]);
  const [date, answer] = subset[missing];
  return pick(
    { kind: 'timeline', values: [], labels },
    'Tarih şeridinde soru işaretiyle gösterilen olay hangisidir?',
    date + ' tarihine karşılık gelen olay “' + answer + '”dır. Şeritteki olaylar kronolojik sıradadır.',
    answer,
    bank.filter((pair) => !subset.includes(pair)).map((p) => p[1]),
    count,
  );
}

export function lessonSpec(kind: LessonKind, topic: string) {
  const pool = lessonPool(kind, topic);
  const num = { type: 'integer', minimum: 1, maximum: 9 };
  const prose = kind === 'flow' || kind === 'dialogue';
  const properties = prose
    ? { focus: { type: 'string', enum: pool }, gap: { type: 'integer', minimum: 1, maximum: 3 } }
    : pool.length
      ? { focus: { type: 'string', enum: pool }, n: num, k: num, t: num }
      : { n: num, k: num, t: num };
  const description = prose
    ? 'Özgün ' +
      (kind === 'flow' ? 'paragraf' : 'İngilizce diyalog') +
      ' kartları için konuya en uygun bağlamı (focus) ve öğrencinin tamamlayacağı satırı (gap, 1-3) seç. Bağlamları çeşitlendir.'
    : 'Görsel türü ' +
      lessonNames[kind] +
      '. ' +
      (pool.length ? 'Konuyla en ilgili focus değerini seç. Her soruda mümkünse farklı birini seç. ' : '') +
      'Görselin sayısal parametreleri n, k ve t için 1-9 arasında farklı tam sayılar seç. n ve k veri büyüklüklerini, t sorulacak öğeyi belirler. Zorluk ve öğrenci düzeyine göre çeşitlendir. Soru, şıklar ve çözüm bu parametrelerle uygulamada oluşturulacak.';
  return { properties, description, pool };
}

export function createLessonItem(kind: LessonKind, raw: unknown, pool: string[], count: number, seen: Set<string>): PracticeItem {
  if (kind === 'flow' || kind === 'dialogue') {
    const q = z.object({ focus: z.enum(pool), gap: z.number().int().min(1).max(3) }).parse(raw);
    for (let i = 0; i < pool.length * 3; i++) {
      const focus = pool[(pool.indexOf(q.focus) + i) % pool.length];
      const item = passage(kind, focus, (q.gap - 1 + Math.floor(i / pool.length)) % 3, count);
      if (!seen.has(JSON.stringify(item.figure))) return item;
    }
    throw Error('Metinler tükendi.');
  }
  const digit = z.number().int().min(1).max(9);
  const { n, k, t, focus } = z.object({ n: digit, k: digit, t: digit, focus: z.string().optional() }).parse(raw);
  const offset = Math.max(0, pool.indexOf(focus ?? ''));
  for (let i = 0; i < 729; i++) {
    const key = pool[(offset + i) % Math.max(1, pool.length)],
      variant = n + 9 * k + 81 * t + Math.floor(i / Math.max(1, pool.length));
    const item =
      kind === 'timeline'
        ? timeline(key, variant, count)
        : kind === 'author' || kind === 'ideas' || kind === 'virtue'
          ? concept(kind, key, variant, count)
          : lessonProblem(
              kind,
              1 + ((n - 1 + i) % 9),
              1 + ((k - 1 + Math.floor(i / 9)) % 9),
              1 + ((t - 1 + Math.floor(i / 81)) % 9),
              count,
            );
    if (!seen.has(JSON.stringify(item.figure))) return item;
  }
  throw Error('Görsel çeşitleri tükendi.');
}
