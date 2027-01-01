import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Profile } from '@/features/account';
export const metadata: Metadata = { ...hidden, title: 'Profil' };
export default async function Page({ params }: { params: Promise<{ username: string }> }) { return <Profile key={(await params).username} username={(await params).username} />; }
