import type { Metadata } from 'next';
import { open } from '@/lib/seo';
export const metadata: Metadata = open('/gizlilik', 'Gizlilik ve KVKK', 'BiSoru’nun hangi verileri tuttuğu, yüklediğin PDF’leri kimin görebildiği ve verilerini nasıl silebileceğin.');
const PARTS = [
  ['Hangi verileri tutuyoruz', 'Adın, kullanıcı adın, e-posta adresin ve şifrenin geri döndürülemeyen özeti. Yüklediğin PDF’ler, çizimlerin, cevapların, çalışma sürelerin ve forum yazıların. İstersen eklediğin hedef üniversite, bölüm ve sıralama.'],
  ['Neden tutuyoruz', 'Çalışmalarını cihazlar arasında saklamak, netini ve istatistiklerini hesaplamak, forumu işletmek için. Verilerini reklam için kullanmıyor ve satmıyoruz.'],
  ['Kim görebilir', 'Yüklediğin PDF’leri, çizimlerini ve sonuçlarını yalnızca sen görürsün. Yöneticiler özel PDF’ini açamaz. Bir kaynağı kütüphaneye önerirsen yönetici onu inceler. Profilin başlangıçta gizlidir. Forumda yazdıkların ve kullanıcı adın herkese açıktır, forum konuları arama motorlarında çıkabilir. Profil sayfaları arama motorlarına kapalıdır.'],
  ['Çerez ve cihazda saklanan veri', 'Tek bir oturum çerezi kullanıyoruz. Tema seçimin ve henüz gönderilmemiş çizimlerin tarayıcında saklanır. İzleme veya reklam çerezi yok.'],
  ['BiSoru AI', 'Asistanı kullandığında yazdıkların, seçtiğin görsel, son konuşma mesajların ve ilgili çalışma bilgileri Colab seçiliyken istek dosyasına eklenir. Dosyayı yüklediğinde bu bilgiler Google Colab oturumunda işlenir. İndirdiğin dosyalar cihazında kalabilir. OpenAI seçiliyken bu bilgiler yanıt üretmesi için OpenAI’a gönderilir. Kullanılan sağlayıcı asistan ekranında gösterilir. BiSoru, konuşma içeriklerini veritabanına kaydetmez. Yönetim panelinde kullanıcı adı, işlem türü, model, zaman, süre, token sayıları ve sonuç bilgisi görülebilir. Görseli göndermeden önce kişisel bilgileri ve ilgisiz bölümleri çıkar. Forumda paylaşım için ayrıca gönder düğmesine basman gerekir.'],
  ['Hakların', 'Bilgilerini Ayarlar sayfasından düzeltebilirsin. Hesabını sildiğinde kişisel verilerin ve özel PDF’lerin silinir, forum yazıların adın olmadan kalır.'],
] as const;
export default function Page() {
  return <article className="grid max-w-prose gap-6"><h1>Gizlilik ve KVKK aydınlatması</h1><p className="rounded-3xl bg-bad/10 p-5"><b className="font-semibold">Taslak metin.</b> Yayına çıkmadan önce veri sorumlusunun unvanı ve iletişim bilgileri eklenmeli, metin bir hukukçu tarafından onaylanmalıdır.</p>{PARTS.map(([h, p]) => <section key={h}><h2 className="mb-1">{h}</h2><p>{p}</p></section>)}</article>;
}
