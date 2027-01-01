# Yol haritası

## Çalışan özellikler

- Üyelik: kayıt, giriş, e-posta doğrulama, şifre yenileme, profil, gizlilik, hesap silme
- PDF çözme: kalem, fosforlu, silgi, şekiller, metin, renk, kalınlık, geri al, tam ekran, sayfa işareti, dokunmatik ve kalem
- Optik form: A-E, emin değilim, boşları süzme, soru süresi, kronometre, geri sayım, cevap anahtarı, sonuç raporu
- Kütüphane, filtreler, kaynak sayfası, kişisel arşiv, yayın onayı
- Yanlış defteri: otomatik ekleme, not, aralıklı tekrar, karışık test
- İstatistikler: hedef, seri, süre, net grafiği, ders ve konu analizi, takvim, Pomodoro
- Forum: konu, görsel, formül, alt yorum, oy, en iyi cevap, takip, etiketleme, bildirim, şikâyet, rozet, PDF'ten kırpıp sorma
- Yönetim: kullanıcı, rol, kaynak onayı, şikâyet, telif, duyuru, günlük, depolama

## İstenen ama henüz olmayanlar

- Lig atlayınca kutlama animasyonu
- Bronz, Gümüş, Altın ve Elmas liglerinin her biri için özel profil çerçevesi
- Haftalık lig ödülleri

| Özellik | Neye bağlı |
|---|---|
| Google ile giriş | Google Cloud istemci kimliği |
| Gerçek e-posta gönderimi | SMTP hesabı (kod hazır, gerçek sunucuyla denenmedi) |
| Cloudflare R2 | R2 hesabı. Yalnızca `storage.service.ts` değişir |
| İki aşamalı doğrulama | Geliştirme |
| WebSocket ile anlık bildirim | Geliştirme. Şimdilik 60 saniyede bir yenilenir |
| Redis | Birden çok API kopyası çalışacaksa istek sınırı için gerekir |
| Favori sorular, ileri tarihli çalışma planı | Geliştirme |
| Kategori yönetimi ekranı | Kategoriler şu an `catalog.ts` içinde |
| Docker, CI/CD, yedekleme, hata takibi | Sunucu seçimi |
| BiSoru Plus ve ödeme | Temel ürün oturduktan sonra |

## Önerilen sıra

1. Gerçek öğrencilerle tablet ve telefonda PDF çözme denemesi
2. Sunucu, PostgreSQL, R2, SMTP, yedekleme ve hata takibi
3. Google ile giriş, iki aşamalı doğrulama, anlık bildirim
4. PDF'ten soru algılama ve OCR
5. Yapay zekâ destekli çözüm ve çalışma programı

## Canlıya çıkmadan önce

- [ ] Gizlilik metnini hukukçuya onaylat, veri sorumlusu bilgisini ekle
- [ ] 18 yaş altı kullanıcılar için veli onayı sürecini hukukçuyla netleştir
- [ ] Gerçek PostgreSQL'de `npm run setup` ve testleri çalıştır (şimdiye kadar yalnızca PGlite ile denendi)
- [ ] `/api` yolunu ters vekil sunucuda doğrudan API'ye yönlendir, büyük yüklemeler Next.js belleğinden geçmesin
- [ ] HTTPS ve `WEB_ORIGIN` ayarla (`npm run build` çalıştırmadan önce)
- [ ] Siteyi Google Search Console ve Bing Webmaster Tools'a ekle, `/sitemap.xml` adresini gönder
- [ ] Yüklenen dosyalar için zararlı yazılım taraması ekle
- [ ] Kullanıcı başına depolama kotası koy
- [ ] ÖSYM takviminde sınav tarihlerini yeniden doğrula
