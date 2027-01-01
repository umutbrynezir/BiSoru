import type { Metadata } from 'next';
import { Leaderboard } from '@/features/leaderboard';
export const metadata: Metadata = { title: 'Liderlik tablosu' };
export default function Page() { return <Leaderboard />; }
