import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { site } from '@/lib/seo';

// Kişisel sayfalar burada engellenmez: bot sayfayı okuyamazsa "dizine alma" etiketini de göremez.
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${site()}/sitemap.xml` };
}
