import type { Metadata } from 'next';
import { Library } from '@/features/library';
import type { Resource } from '@/lib/types';
import { open } from '@/lib/seo';
import { load } from '@/lib/server';
import { Seed } from '@/ui/seed';
/** Sayfa numarası ayrı içeriktir, filtreler değildir. */
export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const page = Number((await searchParams).page), more = Number.isInteger(page) && page > 1;
  return open(more ? `/kutuphane?page=${page}` : '/kutuphane', `TYT ve AYT testleri kütüphanesi${more ? `, sayfa ${page}` : ''}`, 'TYT, AYT ve YDT için branş denemeleri, soru bankaları ve konu testleri. Testi seç, PDF üzerinde çöz, netini gör. Ücretsiz.');
}
type Search = Promise<Record<string, string | string[] | undefined>>;
const KEYS = ['scope', 'q', 'exam', 'subject', 'kind', 'difficulty', 'topic', 'publisher', 'year', 'minQuestions', 'progress', 'page'];
export default async function Page({ searchParams }: { searchParams: Search }) {
  const s = await searchParams;
  const initial: Record<string, string> = Object.fromEntries(KEYS.flatMap((k) => (typeof s[k] === 'string' && s[k] ? [[k, s[k]]] : [])));
  const q = new URLSearchParams(initial).toString(), path = `/resources${q && `?${q}`}`;
  const { data } = await load<{ items: Resource[]; total: number }>(path);
  return <Seed data={{ [path]: data }}><Library initial={initial} /></Seed>;
}
