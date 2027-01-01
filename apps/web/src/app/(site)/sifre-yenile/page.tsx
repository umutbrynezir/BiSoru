import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Reset } from '@/features/account';
export const metadata: Metadata = { ...hidden, title: 'Yeni şifre' };
export default function Page() { return <Reset />; }
