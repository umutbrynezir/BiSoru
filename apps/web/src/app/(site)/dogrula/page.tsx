import type { Metadata } from 'next';
import { Verify } from '@/features/account';
export const metadata: Metadata = { title: 'E-posta doğrulama' };
export default function Page() { return <Verify />; }
