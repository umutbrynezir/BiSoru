import type { Metadata } from 'next';
import { Studio } from '@/features/studio';
export const metadata: Metadata = { title: 'Soru Atölyesi' };
export default function Page() {
  return <Studio />;
}
