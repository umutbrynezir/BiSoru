import type { Metadata } from 'next';
import { MissionPage } from '@/features/missions';
export const metadata: Metadata={title:'Görevler'};
export default function Page(){return <MissionPage/>}
