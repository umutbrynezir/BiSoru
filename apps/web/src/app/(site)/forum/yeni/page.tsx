import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { NewThread } from '@/features/forum';
export const metadata: Metadata = { ...hidden, title: 'Konu aç' };
type Search = Promise<Record<string, string | string[] | undefined>>;
export default async function Page({ searchParams }: { searchParams: Search }) { const v = (await searchParams).kategori; return <NewThread category={typeof v === 'string' ? v : undefined} />; }
