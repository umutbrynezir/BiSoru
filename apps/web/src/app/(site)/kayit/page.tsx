import type { Metadata } from 'next';
import { Register } from '@/features/account';
export const metadata: Metadata = { title: 'Kayıt ol' };
type Search = Promise<Record<string, string | string[] | undefined>>;
export default async function Page({ searchParams }: { searchParams: Search }) { const v = (await searchParams).devam; return <Register next={typeof v === 'string' ? v : undefined} />; }
