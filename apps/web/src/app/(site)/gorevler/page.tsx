import type { Metadata } from 'next';
import { hidden } from '@/lib/seo';
import { MissionPage } from '@/features/missions';
export const metadata: Metadata={ ...hidden, title:'Görevler'};
export default function Page(){return <MissionPage/>}
