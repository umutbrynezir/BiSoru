import type { Metadata } from 'next';
import { Forgot } from '@/features/account';
export const metadata: Metadata = { title: 'Şifremi unuttum' };
export default function Page() { return <Forgot />; }
