import type { Metadata } from 'next';
import { StatsPage } from '@/features/stats';
export const metadata: Metadata = { title: 'İstatistikler' };
export default function Page() { return <StatsPage />; }
