import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { SolveGate } from '@/solve/gate';
export const metadata: Metadata = { ...hidden, title: 'Soru çözme' };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sayfa?: string }> }) {
  const page = Number((await searchParams).sayfa);
  return <SolveGate id={(await params).id} startPage={Number.isInteger(page) && page > 0 ? page : null} />;
}
