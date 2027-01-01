import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Collection } from '@/features/badges';

export const metadata: Metadata = { ...hidden, title: 'Rozetler' };
export default function Page() { return <Collection />; }
