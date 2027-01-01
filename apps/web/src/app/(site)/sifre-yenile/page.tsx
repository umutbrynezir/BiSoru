import type { Metadata } from 'next';
import { Reset } from '@/features/account';
export const metadata: Metadata = { title: 'Yeni şifre' };
export default function Page() { return <Reset />; }
