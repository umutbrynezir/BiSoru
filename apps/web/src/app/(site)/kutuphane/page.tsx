import type { Metadata } from 'next';
import { Library } from '@/features/library';
export const metadata: Metadata = { title: 'Kütüphane' };
type Search = Promise<Record<string, string | string[] | undefined>>;
const KEYS = ['scope', 'q', 'exam', 'subject', 'kind', 'difficulty', 'topic', 'publisher', 'year', 'minQuestions', 'progress', 'page'];
export default async function Page({ searchParams }: { searchParams: Search }) {
  const s = await searchParams;
  return <Library initial={Object.fromEntries(KEYS.flatMap((k) => (typeof s[k] === 'string' && s[k] ? [[k, s[k]]] : [])))} />;
}
