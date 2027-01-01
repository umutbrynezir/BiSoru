import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { StatsPage } from '@/features/stats';
export const metadata: Metadata = { ...hidden, title: 'İstatistikler' };
export default function Page() { return <StatsPage />; }
