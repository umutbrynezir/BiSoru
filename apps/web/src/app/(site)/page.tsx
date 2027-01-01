import { cookies } from 'next/headers';
import { HomeSwitch } from '@/features/home-switch';
/** Çerez yalnızca ilk boyamada doğru ekranı seçmek içindir, yetkiyi API denetler. */
export default async function Page() { return <HomeSwitch hint={(await cookies()).has('bisoru_session')} />; }
