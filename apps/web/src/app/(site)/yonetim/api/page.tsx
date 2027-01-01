import type { Metadata } from 'next';
import { Admin } from '@/features/admin';

export const metadata: Metadata = { title: 'API yönetimi' };
export default function Page() { return <Admin apiPage/>; }
