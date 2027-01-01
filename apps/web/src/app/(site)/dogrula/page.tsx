import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Verify } from '@/features/account';
export const metadata: Metadata = { ...hidden, title: 'E-posta doğrulama' };
export default function Page() { return <Verify />; }
