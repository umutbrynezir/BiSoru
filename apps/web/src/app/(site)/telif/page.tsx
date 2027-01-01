import type { Metadata } from 'next';
import { open } from '@/lib/seo';
import { TakedownForm } from '@/features/account';
export const metadata: Metadata = open('/telif', 'Telif ve kaldırma', 'BiSoru’da hakkın olan bir içerik izinsiz paylaşıldıysa kaldırılması için buradan başvur.');
export default function Page() { return <div className="grid gap-6"><div className="max-w-prose"><h1>Telif ve kaldırma başvurusu</h1><p className="mt-2 text-muted">BiSoru’da hakkın olan bir içerik izinsiz paylaşıldıysa bize bildir. Yönetim ekibi başvurunu inceler.</p></div><TakedownForm /></div>; }
