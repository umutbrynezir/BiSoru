import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Admin } from '@/features/admin';

export const metadata: Metadata = { ...hidden, title: 'API yönetimi' };
export default function Page() { return <Admin apiPage/>; }
