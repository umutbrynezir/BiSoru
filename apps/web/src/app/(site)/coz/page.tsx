import type { Metadata } from 'next';
import { Hub } from '@/features/hub';
export const metadata: Metadata = { title: 'Soru çöz' };
export default function Page() { return <Hub />; }
