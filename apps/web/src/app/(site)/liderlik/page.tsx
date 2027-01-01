import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Leaderboard } from '@/features/leaderboard';
export const metadata: Metadata = { ...hidden, title: 'Liderlik tablosu' };
export default function Page() { return <Leaderboard />; }
