import type { Metadata } from 'next';
import { Profile } from '@/features/account';
export const metadata: Metadata = { title: 'Profil' };
export default async function Page({ params }: { params: Promise<{ username: string }> }) { return <Profile key={(await params).username} username={(await params).username} />; }
