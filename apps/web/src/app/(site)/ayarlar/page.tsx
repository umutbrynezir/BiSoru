import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Settings } from '@/features/account';
export const metadata: Metadata = { ...hidden, title: 'Ayarlar' };
export default function Page() { return <Settings />; }
