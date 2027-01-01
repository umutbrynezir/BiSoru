import type { Metadata } from 'next';
import { Assistant } from '@/features/tutor/assistant';

export const metadata: Metadata = { title: 'BiSoru AI' };
export default function Page() { return <Assistant />; }
