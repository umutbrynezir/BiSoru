import type { Metadata } from 'next';
import { FORUM_CATEGORIES } from '@bisoru/core';
import { Forum } from '@/features/forum-feed';
import { normalize, threadsPath } from '@/features/forum-query';
import { open } from '@/lib/seo';
import { load } from '@/lib/server';
import { Seed } from '@/ui/seed';

type Search = Promise<Record<string, string | string[] | undefined>>;
const read = async (s: Search) => new URLSearchParams(Object.entries(await s).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : [])));

/** Kategori ve sayfa ayrı içeriktir. Arama, sıralama ve durum filtreleri aynı listenin görünümüdür. */
export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { category, page } = normalize(await read(searchParams)), name = category && FORUM_CATEGORIES[category as keyof typeof FORUM_CATEGORIES];
  const q = new URLSearchParams({ ...(category && { category }), ...(page && { page }) }).toString();
  return open(`/forum${q && `?${q}`}`, `${name ? `${name} forumu` : 'YKS forumu: soru çözümü ve çalışma'}${page ? `, sayfa ${page}` : ''}`,
    name ? `${name} konularında sorular ve çözümler. Takıldığın yeri sor, çözümünü YKS’ye hazırlanan öğrencilerle paylaş.` : 'Çözemediğin soruyu sor, çözümünü paylaş. Matematik, fen, Türkçe, sosyal, tercih ve YKS hazırlık konuları.');
}

export default async function Page({ searchParams }: { searchParams: Search }) {
  const query = await read(searchParams);
  const path = threadsPath(query), { data } = await load(path);
  return <Seed data={{ [path]: data }}><Forum /></Seed>;
}
