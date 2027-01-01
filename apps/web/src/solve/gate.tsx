'use client';
import dynamic from 'next/dynamic';
import { Private } from '@/features/shell';
import { useMe } from '@/lib/api';

// PDF.js ve Konva yalnızca bu ekranda ve tarayıcıda yüklenir.
const Workspace = dynamic(() => import('./workspace'), { ssr: false, loading: () => <p role="status" className="flex h-dvh items-center justify-center text-muted">Çalışma alanı açılıyor…</p> });
export function SolveGate({ id, startPage }: { id: string; startPage: number | null }) {
  const { me } = useMe();
  if (me) return <Workspace key={id} id={id} userId={me.id} startPage={startPage} />;
  return <main className="mx-auto max-w-6xl p-4"><Private reason="Çizimlerin, cevapların ve kaldığın sayfa hesabında saklanır.">{null}</Private></main>;
}
