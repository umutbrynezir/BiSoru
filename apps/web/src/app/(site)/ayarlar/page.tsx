import type { Metadata } from 'next';
import { Settings } from '@/features/account';
export const metadata: Metadata = { title: 'Ayarlar' };
export default function Page() { return <Settings />; }
