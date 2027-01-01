import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Hub } from '@/features/hub';
export const metadata: Metadata = { ...hidden, title: 'Soru çöz' };
export default function Page() { return <Hub />; }
