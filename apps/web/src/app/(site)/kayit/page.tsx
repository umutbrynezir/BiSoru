import type { Metadata } from 'next';
import { open } from '@/lib/seo';
import { Register } from '@/features/account';
export const metadata: Metadata = open('/kayit', 'Ücretsiz kayıt ol', 'BiSoru’ya ücretsiz kayıt ol. PDF testlerini çöz, netini ve yanlışlarını hesabında sakla.');
type Search = Promise<Record<string, string | string[] | undefined>>;
export default async function Page({ searchParams }: { searchParams: Search }) { const v = (await searchParams).devam; return <Register next={typeof v === 'string' ? v : undefined} />; }
