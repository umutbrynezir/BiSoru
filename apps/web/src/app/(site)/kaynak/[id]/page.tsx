import type { Metadata } from 'next';
import { ResourcePage } from '@/features/resource';
export const metadata: Metadata = { title: 'Kaynak' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <ResourcePage key={(await params).id} id={(await params).id} />; }
