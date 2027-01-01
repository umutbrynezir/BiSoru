import type { Metadata } from 'next';

/** Sitenin dışarıdan görünen adresi. Kök .env içindeki WEB_ORIGIN değerini next.config.ts okur. */
export const site = () => new URL(process.env.WEB_ORIGIN || 'http://localhost:3000').origin;

/** Arama sonuçlarında yeri olmayan kişisel sayfalar. Engellenmez, yalnızca dizine alınmaz. */
export const hidden: Metadata = { robots: { index: false, follow: true } };

// openGraph alanını dolduran sayfa kök görseli devralmaz, bu yüzden açıkça yazılır.
const SHARE = { url: '/opengraph-image.jpg', width: 1200, height: 630, alt: 'BiSoru: testini PDF üzerinde çöz, netini gör' };

/** Herkese açık bir sayfanın başlığı, açıklaması ve tek geçerli adresi. */
export const open = (path: string, title: string, description: string): Metadata => ({
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path, siteName: 'BiSoru', locale: 'tr_TR', type: 'website', images: [SHARE] },
  twitter: { card: 'summary_large_image', title, description, images: [SHARE.url] },
});

/** Uzun metni sözcüğü bölmeden kısaltır. */
export function brief(text: string, max = 155) {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, '')}…`;
}
