import type { Metadata } from 'next';
import { Collection } from '@/features/badges';

export const metadata: Metadata = { title: 'Rozetler' };
export default function Page() { return <Collection />; }
