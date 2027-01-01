import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { Studio } from '@/features/studio';
export const metadata: Metadata = { ...hidden, title: 'Soru Atölyesi' };
export default function Page() {
  return <Studio />;
}
