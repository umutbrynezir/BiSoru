import type { Metadata } from 'next';
import { Mistakes } from '@/features/mistakes';
export const metadata: Metadata = { title: 'Yanlış defteri' };
export default function Page() { return <Mistakes />; }
