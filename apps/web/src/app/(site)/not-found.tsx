import type { Metadata } from 'next';
import { LinkButton } from '@/ui';

export const metadata: Metadata = { title: 'Sayfa bulunamadı' };
export default function NotFound() {
  return (
    <div className="grid max-w-xl justify-items-start gap-5 rounded-[1.5rem] bg-surface p-8 shadow-lift sm:p-10">
      <h1>Sayfa bulunamadı</h1>
      <p className="text-muted">İçerik kaldırılmış, özel yapılmış veya adres yanlış yazılmış olabilir.</p>
      <div className="flex flex-wrap gap-2"><LinkButton href="/kutuphane">Kütüphaneye git</LinkButton><LinkButton href="/forum" variant="secondary">Foruma git</LinkButton></div>
    </div>
  );
}
