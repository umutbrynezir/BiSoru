import type { Metadata } from 'next';
import { Admin } from '@/features/admin';
export const metadata: Metadata = { title: 'Yönetim paneli' };
export default function Page() { return <Admin />; }
