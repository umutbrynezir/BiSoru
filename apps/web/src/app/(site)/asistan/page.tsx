import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Assistant } from '@/features/tutor/assistant';

export const metadata: Metadata = { ...hidden, title: 'BiSoru AI' };
export default function Page() { return <Assistant />; }
