import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Sayfa bulunamadı' };
export default function NotFound() { return <main className="mx-auto grid max-w-lg gap-3 px-4 py-24"><h1>Sayfa bulunamadı</h1><p className="text-muted">Adres yanlış yazılmış veya sayfa kaldırılmış olabilir.</p><Link href="/" className="font-semibold text-link underline">Ana sayfaya dön</Link></main>; }
