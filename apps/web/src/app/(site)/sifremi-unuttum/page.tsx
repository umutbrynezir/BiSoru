import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Forgot } from '@/features/account';
export const metadata: Metadata = { ...hidden, title: 'Şifremi unuttum' };
export default function Page() { return <Forgot />; }
