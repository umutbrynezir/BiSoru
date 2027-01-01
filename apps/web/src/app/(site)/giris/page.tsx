import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Login } from '@/features/account';
export const metadata: Metadata = { ...hidden, title: 'Giriş yap' };
type Search = Promise<Record<string, string | string[] | undefined>>;
export default async function Page({ searchParams }: { searchParams: Search }) { const v = (await searchParams).devam; return <Login next={typeof v === 'string' ? v : undefined} />; }
