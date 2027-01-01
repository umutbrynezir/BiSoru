import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { HomeSwitch } from '@/features/home-switch';
import { INTRO } from '@/lib/about';
import { open, site } from '@/lib/seo';
import { load } from '@/lib/server';
import { JsonLd } from '@/ui/json-ld';
import { Seed } from '@/ui/seed';

const TITLE = 'BiSoru: YKS testlerini PDF üzerinde çöz, netini gör';
export const metadata: Metadata = { ...open('/', TITLE, 'Test kitabının PDF’ini aç, üzerinde çöz, optik formunu doldur, netini ve yanlışlarını gör. TYT ve AYT öğrencileri için ücretsiz.'), title: { absolute: TITLE } };

/** Çerez yalnızca ilk boyamada doğru ekranı seçmek içindir, yetkiyi API denetler. */
export default async function Page() {
  const hint = (await cookies()).has('bisoru_session'), base = site();
  const { data } = hint ? {} : await load('/home') as { data?: unknown };
  return (
    <>
      <JsonLd data={{ '@graph': [
        { '@type': 'Organization', '@id': `${base}/#kurum`, name: 'BiSoru', url: base, logo: `${base}/apple-icon.png`, description: INTRO },
        { '@type': 'WebSite', '@id': `${base}/#site`, name: 'BiSoru', url: base, inLanguage: 'tr', publisher: { '@id': `${base}/#kurum` } },
      ] }} />
      <Seed data={{ '/home': data }}><HomeSwitch hint={hint} /></Seed>
    </>
  );
}
