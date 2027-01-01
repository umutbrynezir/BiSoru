# BiSoru

Her şey BiSoru ile başlar. Öğrencilerin PDF test kitaplarını üzerinde çözdüğü, netini ve yanlışlarını takip ettiği, takıldığı soruyu foruma sorduğu platform.

## Çalıştırma

Node.js 22 veya üzeri yeterli. Veritabanı kurmak gerekmez, geliştirmede gömülü PostgreSQL (PGlite) kullanılır.

```
npm install
npm run setup
npm run dev
```

Site http://localhost:3000 adresinde açılır. Üyelik açıkken ilk yöneticiyi atamak için siteden kayıt ol, sonra `npm run admin -- kullanici_adi` çalıştır.

| Komut | İş |
|---|---|
| `npm test` | Ortak mantık ve uçtan uca API testleri |
| `npm run typecheck` | Web arayüzü tip denetimi |
| `npm run build` ve `npm start` | Canlı derleme ve çalıştırma |

API kaynak kodu değişince `npm run build -w @bisoru/api` çalıştırıp `npm run dev` komutunu yeniden başlat.

## Üyeliksiz deneme

Yerel `.env` içinde `BISORU_DEMO=1` seçip `npm run dev` ile başlatınca site her tarayıcıya otomatik bir misafir oturumu açar. Misafir çerezi 30 gün geçerlidir. Çerez silinirse yeni bir misafir profili açılır. Bu sırada giriş, kayıt ve parola işlemleri kapalıdır. Misafirler öğrenci rolüyle başlar.

Deneme verileri `apps/api/storage/demo` altında ayrı tutulur. Deneme API'si 4002, deneme veritabanı 5442 portunda yalnızca yerel olarak çalışır. Üyeliği geri getirmek için `BISORU_DEMO=0` yapıp geliştirme sunucusunu yeniden başlat. Üretim derlemesi normal üyelikli akışı kullanır.

## Yönetim paneli

Deneme modunda [Yönetim panelini](http://localhost:3000/yonetim) açıp **Kod dosyasını seç** düğmesiyle `apps/api/storage/demo/yonetim-kodu.txt` dosyasını seç. Bu dosyayı paylaşma. Yetki yalnızca ilgili oturumda 8 saat sürer. **Paneli kilitle** düğmesi veya API'nin yeniden başlaması erişimi sonlandırır. Kodu yenilemek için API kapalıyken dosyayı kaldırıp sunucuyu yeniden başlat. Üyelik açıkken bu kod çalışmaz.

- **PDF yönetimi** ile 100 MB'a kadar PDF seç, yayın iznini belirt ve onayla. Yayımlanan PDF kütüphaneye eklenir. Yayından kaldırılan dosya sahibinin özel arşivine döner.
- **Üyeler** bölümünde ad, kullanıcı adı veya e-posta ile arama yap. Kendi rolünün altındaki üyeleri düzenleyebilirsin. Üyelik açıkken rol veya e-posta değişirse o hesabın oturumları kapatılır.
- [**API yönetimi**](http://localhost:3000/yonetim/api) sayfasında **Anahtar ekle** ile bir OpenAI proje anahtarı kaydet. **Bağlantıyı test et** yalnızca model listesine erişimi denetler. **Modeli düzenle** ile sağlayıcıyı, anahtarı, Chat Completions uyumlu model kimliğini, token sınırını ve zaman aşımını ayarla. OpenAI seçildiğinde tüm kullanıcıların asistan istekleri OpenAI’a gönderilir ve kullanım ücretli olabilir. Görsel ve alıştırma görevlerinde ilgili modeli ayrıca dene.
- Varsayılan sağlayıcı Google Colab’dır. Ortamda varsa `OPENAI_API_KEY` salt okunur bir seçenek olarak sunulur. Etkin kayıt kaldırıldığında yeni istekler Colab’a döner. BiSoru’dan kaldırmak OpenAI’daki anahtarı iptal etmez.
- Panelden girilen anahtarlar AES-256-GCM ile şifrelenir. Sunucu anahtarı kullanıcının ev klasöründe `.bisoru/demo.key` veya `.bisoru/server.key` dosyasında saklanır. Sunucuya ilk kayıttan önce 32 rastgele baytın Base64 karşılığını `BISORU_VAULT_SECRET` olarak da verebilirsin. Veritabanı taşınırsa aynı şifreleme anahtarı gerekir. Bu anahtarı ayrı ve güvenli yedekle.
- 7 ve 30 günlük istatistiklerde her model çağrısı ayrı sayılır. Token sayıları sağlayıcı bildirdiğinde ölçülür. İstek geçmişi ve işlem günlüğü son 100 kaydı gösterir. Soru, yanıt ve API anahtarı değerleri günlüğe yazılmaz.

## Topluluk kütüphanesi ve Soru Atölyesi

[Kütüphanede](http://localhost:3000/kutuphane) Keşfet, Topluluk, Kütüphanem ve Kaydettiklerim sekmeleri bulunur. Kullanıcı adıyla aramak için @ ile başla. PDF yüklerken paylaşımı seçip izin bilgisini gir. Yalnızca yönetici onayından sonra diğer kullanıcılar kaynağı görebilir. Kaynak sahibi detay sayfasından paylaşımı geri çekebilir. Herkesin işaretleri, cevapları ve süreleri ayrıdır.

[Soru Atölyesinde](http://localhost:3000/soru-atolyesi) TYT, AYT veya İngilizce YDT için ders, konu, sınav yılı, zorluk, tarz, arşiv başlangıcı ve ek tercihleri belirle. En çok 30 soru ekleyebilirsin. Bir soru oluştuktan sonra taslak sekmede geçici olarak tutulur. PDF'yi kaydetmeden önce özellikle cevapları doğrula. Basit doğrusal denklem biçimlerinin bir kısmı ayrıca kod ile kontrol edilir. İndirilen PDF sadece soruları içerir. Cevap anahtarı ve çözümler biten testin sonuç sayfasındadır.

### Kaynak dizini

Yeni kurulumda veritabanı geçişlerini uyguladıktan sonra yönetimde PDF yönetimi bölümünden resmî kaynak taramasını başlat veya proje kökünde `npm run research -w @bisoru/api` çalıştır. Var olan belgeleri de yeniden indirmek için sonuna ` -- --refresh` ekle. Sunucuda curl gerekir. Kısmi başarısızlık durumunda başarılı kayıtlar korunur. Dizin bir dakika içinde yenilenir.

ÖSYM kaynak sayfaları `apps/api/scripts/booklets.json`, MEB programları `apps/api/scripts/programs.json` dosyasındadır. Tarama resmî sayfalardaki kitapçık bağlantılarını açar. Soru metinleri yerine sayfa bazında sözcük dizini, MEB içinse program metinleri sunucuda `apps/api/storage/research` içinde saklanır. Uygulama kullanıcı isteğinde bu yerel dizinde tarama yapar. Yeni yıl eklerken kaynak adresini, müfredat bölüm sayfalarını ve seçim listesini güncelle.

Tarihsel tarama 1999–2026 aralığındaki erişilebilen ÖSS, YGS, LYS ve YKS belgeleriyle sınırlıdır. Metin olarak okunamayan sorular, görseller, eksik veya kısmen yayımlanmış kitapçıklar nedeniyle sayfa eşleşmesi bir soru sıklığı ölçümü değildir. Ders bazlı program seçimi 2022–2027 yıllarını kapsar. Terim eşleşmeleri ve kısa program kesiti öğretim programına tam uyum garantisi vermez.

## BiSoru AI

Asistan `/asistan` adresinde, giriş yapan öğrenciler için çalışır. Yanlış defterinde **Yapay zekâ ile çöz** seçeneğini aç, PDF önizlemesini kontrol et ve **Çözümü göster** düğmesine bas. PDF çözüm ekranında AI sekmesinden bir soru kırpabilirsin. Forumdaki yazı önerileri taslaktır, göndermeden önce kontrol et.

Varsayılan sağlayıcı Google Colab'da çalışan Qwen3.5-9B modelidir. Sunucuda model çalışmaz. Öğrenci bir istek gönderince ekranda görev kartı açılır: istek dosyası indirilir, Colab defterinde çalıştırılır, yanıt dosyası karta geri yüklenir. Yönetim panelinden OpenAI seçilirse bu adımlar gerekmez.

- Defter adresi `apps/web/src/features/colab-transfer.tsx` içindedir. Öğrencilerin açabilmesi için defterin Google Drive'da "bağlantıya sahip olan herkes görüntüleyebilir" olarak paylaşılması gerekir.
- Görev 8 dakika bekler. Kullanıcı başına aynı anda tek görev ve saatte 40 istek sınırı vardır. Bekleyen görevler bellekte tutulur, API yeniden başlarsa silinir.
- `npm run ai:setup` önceki yerel kurulumdan kalmıştır, bu akış için gerekmez.
- İsteklerde metin, varsa seçilen görsel ve son iki konuşma turu kullanılır. Asistan konuşmaları veritabanına yazılmaz. Kırpma yapılamazsa önizlemede sayfanın tamamı gösterilir. Gerekirse önce sayfayı değiştir veya görseli kaldır.
- Deneme sonuçları ve yanlış kayıtlarında çözüm ve hata analizi için cevap anahtarı kullanılabilir. İpucu moduna anahtar eklenmez. AI testleri deneme netini, istatistikleri veya tekrar gününü değiştirmez.
- Otomatik denetimler alıştırmaların biçimini kontrol eder. Üretilen soruların ve çözümlerin doğruluğunu ayrıca kontrol et.

## Yapı

- `packages/core`: net hesabı, cevap anahtarı okuma, aralıklı tekrar, silgi geometrisi, roller, kategoriler. Web ve API aynı kodu kullanır.
- `apps/api`: NestJS REST API, Prisma şeması, dosya depolama.
- `apps/web`: Next.js arayüzü. `src/solve` PDF çözme ekranı, `src/features` diğer ekranlar.

## Temel kararlar

- **Çizimler PDF biriminde saklanır.** Yakınlaştırma, cihaz ve ekran çözünürlüğü çizimin yerini değiştirmez.
- **Yalnızca görünen sayfalar çizilir.** 400 sayfalık dosyada aynı anda en çok birkaç sayfa bellekte kalır. Dosya Range istekleriyle parça parça okunur.
- **Kayıt önce cihaza, sonra sunucuya gider.** Bağlantı koparsa değişiklikler tarayıcıda bekler ve yeniden gönderilir. Aynı sayfa iki cihazda birden çizilirse son kaydedilen kalır.
- **Özel PDF'in varlığı gizlidir.** Başkası isterse 403 değil 404 alır. Yöneticiler de özel PDF'i açamaz.
- **Cevap anahtarı test bitmeden tarayıcıya gönderilmez** (kendi yüklediğin kaynaklar dışında).
- **Kütüphane yalnızca izinli içerik taşır.** Üç başlangıç testi BiSoru için özgün yazıldı. ÖSYM ve MEB kaynakları bağlantı olarak verilir.

- **Tasarımın birimi optik form yuvarlağıdır.** Geri sayımda bir gün, kapakta bir soru, hedefte ilerleme demektir. Renkler ve gölgeler `apps/web/src/app/globals.css` içindeki değişkenlerden gelir.
- **Ana sayfa iki yüzlüdür.** Ziyaretçi `features/landing*.tsx` tanıtım sayfasını, giriş yapan öğrenci `features/home.tsx` çalışma ekranını görür.
- **Kenar çubuğu 1024 piksel ve üzerinde görünür.** Geniş veya dar olması tarayıcıda saklanır, daha küçük ekranlarda alt menü kullanılır.
- **Görünüm dili:** Saten yüzey (`.night`, üstündeki içerik `.cam`), kumaş ciltli kitap (`.book`), ışık alan kart (`shadow-lift`) ve boncuk noktalar (`.boncuk`).
- **Sayfa başlıkları** `ui/banner.tsx` bileşenidir. Üç boyutlu görseller `public/gorsel` içinde hazır durur. Yeniden üretmek için `node apps/web/scripts/gorsel/sunucu.mjs` çalıştırıp http://localhost:5599 adresini aç. Sahneler `sahne.html` içindedir.
- **Ana sayfadaki canlı saten** `ui/satin.tsx` içinde WebGL ile çizilir. Açılışı bekletmemek için tarayıcı boştayken başlar. WebGL yoksa ve dokunmatik ekranlarda aynı yüzeyin durağan görseli görünür. Sürekli hareket `MotionToggle` düğmesiyle durdurulur, seçim tarayıcıda saklanır. Sarı yalnızca fosforlu kalem vurgusunda kullanılır.
- **Zemin:** `.zemin` katmanı ışık, optik form filigranı (`public/optik.svg`, `scripts/optik-desen.mjs` ile üretilir) ve kâğıt dokusundan oluşur. Çözme ekranında yoktur. Yoğunluğu `--filigran` ve `--doku` değişkenleri belirler.
- **Hızlı arama (Ctrl K)** sayfaları, işlemleri, kaynakları ve forum konularını tek kutuda bulur. Yeni bir işlem `features/command.tsx` içindeki listeye eklenir.
- **Çalışma ekranı tek bir adım önerir** (`features/today.tsx`): yarım test, bekleyen tekrar, açık PDF, yeni test sırasıyla. `/yanlislar?basla=1` listeyi atlayıp tekrar turunu açar.
- **Sayfa ve kapak geçişleri** `ui/transition.tsx` içindedir. Aynı ekranda bir kaynağın kapağı yalnızca bir kez `CoverTransition` ile sarılmalıdır.
- **Çözme ekranında odak modu (F) ve kısayol penceresi (?)** vardır. Telefonda etkin soru, optik form açılmadan alt çubuktan işaretlenir.
- **Sayfa tonu (beyaz, krem, gece) yalnızca görünümü değiştirir.** Kayıtlı çizim renkleri aynı kalır.

## Arama motorları ve yapay zekâ araçları

- **Açık sayfalar dolu HTML ile gelir.** Ana sayfa, kütüphane, kaynak ve forum sayfaları API'yi sunucuda okur (`lib/server.ts`), veriyi `Seed` ile tarayıcıya devreder. Yeni bir açık sayfa aynı yolu izlemelidir.
- **Başlık, açıklama ve asıl adres** `lib/seo.ts` içindeki `open()` ile verilir. Kişisel sayfalar `hidden` kullanır ve dizine alınmaz. Öğrencilerin çoğu reşit olmadığı için profil sayfaları da dizine kapalıdır.
- **`/sitemap.xml`** yalnızca yayındaki kaynakları ve kaldırılmamış konuları içerir. `/robots.txt` ve `/llms.txt` adresleri de hazırdır. API yanıtları `X-Robots-Tag: noindex` taşır.
- **Tanıtım metni ve sık sorulan sorular** tek yerdedir: `lib/about.ts`. Ana sayfa ve `/llms.txt` aynı metni kullanır.
- **Paylaşım görseli** `node apps/web/scripts/gorsel/paylasim.mjs` ile yeniden üretilir.
- **`WEB_ORIGIN` derlemeden önce ayarlanmalıdır.** Asıl adresler ve paylaşım bağlantıları bu değerden yazılır.

## Yapılandırma

`.env.example` dosyasını `.env` olarak kopyala. `DATABASE_URL` verilirse gömülü veritabanı yerine o PostgreSQL kullanılır. `SMTP_URL` boşken doğrulama ve şifre bağlantıları API konsoluna yazılır.

Sınav tarihleri ve resmî bağlantılar `packages/core/src/catalog.ts` içindedir.

Yol haritası ve canlıya çıkış listesi: [docs/YOL_HARITASI.md](docs/YOL_HARITASI.md)

### Bilgi sorularının kaynak belleği

BiSoru bilgi sorularında MEB OGM ders materyallerinin sayfa dizinlerini ve TDV İslâm Ansiklopedisi'nin seçili maddelerini kullanır. Sunucu yalnızca tanımlı adreslerden okur. Öğrencinin serbest metni kaynak sitelerine gönderilmez. Kaynaklar 24 saat süreyle sunucuda saklanır ve süre dolduktan sonraki ilk ihtiyaçta güncellenir. Eşleşme bulunamadığında doğrulanmış soru üretilmez.

Tarih ve kavram şablonlarındaki önceden belirlenmiş ipuçları kaynakta aranır. Diğer bilgi sorularında model bir metin ve eksik ifade seçer. Cevap yerine koyulduğunda kaynak cümleyi aynen vermelidir. Eşleşme, kaynakta yazılanı gösterir. Çeldiricilerin pedagojik kalitesini veya kaynağın hatasızlığını garanti etmez. Düzenlenen sorunun eski atfı geçersiz olur. Kaynak bağlantıları çözümle saklanır. Kaynak dizinleri STORAGE_DIR altında source-library-v1 ve source-links-v1 klasörlerindedir.
