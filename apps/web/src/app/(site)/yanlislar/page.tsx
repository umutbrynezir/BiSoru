import type { Metadata } from 'next';
import { connection } from 'next/server';
import { hidden } from '@/lib/seo';
import { Mistakes } from '@/features/mistakes';
export const metadata: Metadata = { ...hidden, title: 'Yanlış defteri' };
export default async function Page() { await connection(); return <Mistakes />; }
