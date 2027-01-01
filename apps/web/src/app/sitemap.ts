import type { MetadataRoute } from 'next';
import { load } from '@/lib/server';
import { site } from '@/lib/seo';

type Entries = { resources: { id: string; at: string }[]; threads: { id: string; at: string }[] };
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await load<Entries>('/sitemap');
  const base = site();
  return [
    ...['/', '/kutuphane', '/forum', '/gizlilik', '/telif'].map((p) => ({ url: base + p })),
    ...(data?.resources ?? []).map((r) => ({ url: `${base}/kaynak/${r.id}`, lastModified: r.at })),
    ...(data?.threads ?? []).map((t) => ({ url: `${base}/forum/${t.id}`, lastModified: t.at })),
  ];
}
