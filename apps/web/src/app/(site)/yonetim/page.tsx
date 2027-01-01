import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Admin } from '@/features/admin';
export const metadata: Metadata = { ...hidden, title: 'Yönetim paneli' };
export default function Page() { return <Admin />; }
