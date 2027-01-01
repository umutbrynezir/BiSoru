import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { ResultPage } from '@/features/result';
export const metadata: Metadata = { ...hidden, title: 'Sonuç' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <ResultPage key={(await params).id} id={(await params).id} />; }
