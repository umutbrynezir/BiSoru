import { connection } from 'next/server';
import { EXAMS, SUBJECTS } from '@bisoru/core';
import { site } from '@/lib/seo';
import { FAQ, INTRO } from '@/lib/about';

/** Yapay zekâ araçları için kısa tanıtım. Metin ana sayfadakiyle aynı kaynaktan gelir. */
export async function GET() {
  await connection();
  const u = site();
  return new Response(`# BiSoru

> ${INTRO}

- Dil: Türkçe
- Sınavlar: ${EXAMS.join(', ')}
- Dersler: ${SUBJECTS.join(', ')}

## Sayfalar

- [Kütüphane](${u}/kutuphane): Çözülebilen testler ve PDF kaynakları
- [Forum](${u}/forum): Soru çözümü ve YKS hazırlık konuları
- [Gizlilik ve KVKK](${u}/gizlilik): Tutulan veriler ve haklar
- [Telif ve kaldırma](${u}/telif): İçerik kaldırma başvurusu
- [Site haritası](${u}/sitemap.xml)

## Sık sorulanlar

${FAQ.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}
`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
