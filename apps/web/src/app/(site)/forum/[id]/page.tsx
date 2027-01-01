import type { Metadata } from 'next';
import { Thread } from '@/features/forum';
export const metadata: Metadata = { title: 'Forum konusu' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Thread key={(await params).id} id={(await params).id} />; }
