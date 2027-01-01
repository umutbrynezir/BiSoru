import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Forum } from '@/features/forum-feed';

export const metadata: Metadata = { title: 'Forum' };
export default async function Page() {
  await connection();
  return <Forum />;
}
