'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { DIFFICULTIES, formatDuration, RESOURCE_KINDS } from '@bisoru/core';
import { api, ApiError, useApi, mutate as refresh } from '@/lib/api';
import { date, num, size } from '@/lib/format';
import type { Resource, ResourceDetail } from '@/lib/types';
import { CoverTransition } from '@/ui/transition';
import { AiButton } from './tutor';
import { Cover, kindLine } from './resource-bits';
import { KeyDialog } from '@/solve/key-dialog';
import { Button, Check, Dialog, Field, LinkButton, LoadError, Skeleton, toast, toastError } from '@/ui';

/** Listeden gelindiyse eldeki bilgiyle sayfa beklemeden açılır, ayrıntılar arkadan tamamlanır. */
function usePeek(id: string) {
  const { cache } = useSWRConfig();
  for (const key of cache.keys()) {
    if (!key.startsWith('/resources?')) continue;
    const hit = (cache.get(key)?.data as { items?: Resource[] } | undefined)?.items?.find((r) => r.id === id);
    if (hit) return hit;
  }
}

export function ResourcePage({ id }: { id: string }) {
  const { data: r, error, mutate } = useApi<ResourceDetail>(`/resources/${id}`);
  const peek = usePeek(id);
  const router = useRouter();
  const [open, setOpen] = useState<'key' | 'share' | 'delete' | null>(null);
  if (error) return <LoadError error={error} retry={() => mutate()} />;
  if (!r) return peek ? (
    <div className="grid gap-14"><section className="night cam grid items-center gap-8 rounded-[1.75rem] p-6 sm:grid-cols-[12rem_1fr] sm:p-10 lg:gap-12"><div className="max-sm:w-40"><CoverTransition id={id}><Cover r={peek} /></CoverTransition></div><div className="grid gap-4"><div><p className="font-semibold text-muted">{kindLine(peek)}</p><h1 className="mt-1">{peek.title}</h1></div>{peek.description && <p className="max-w-prose text-lg text-muted">{peek.description}</p>}<div><LinkButton href={`/coz/${id}`}>Çözmeye başla</LinkButton></div></div></section><Skeleton rows={2} /></div>
  ) : <Skeleton kind="page" />;
  const facts = [['Paylaşan',r.author?'@'+r.author:'BiSoru'],['Sınav', r.exam], ['Ders', r.subject], ['Tür', RESOURCE_KINDS[r.kind]], ['Zorluk', DIFFICULTIES[r.difficulty]], ['Soru sayısı', r.questionCount || 'Girilmedi'], ['Sayfa', r.pageCount], ['Yayıncı', r.publisher], ['Yayın yılı', r.year], ['Dosya', size(r.fileSize)], ['Cevap anahtarı', r.hasKey ? 'Var' : 'Yok'], ['Çözen', r.visibility === 'PUBLIC' ? `${r.solverCount} kişi` : null], ['Lisans', r.license]].filter(([, v]) => v);
  const active = r.attempts.some((a) => a.status === 'ACTIVE'), finished = r.attempts.filter((a) => a.status === 'FINISHED');
  return (
    <div className="grid gap-14">
      <section className="night cam grid items-center gap-8 rounded-[1.75rem] p-6 sm:grid-cols-[12rem_1fr] sm:p-10 lg:gap-12"><div className="max-sm:w-40"><CoverTransition id={id}><Cover r={r} /></CoverTransition></div><div className="grid gap-4"><div><p className="font-semibold text-muted">{kindLine(r)}</p><h1 className="mt-1">{r.title}</h1></div>{r.description && <p className="max-w-prose text-lg text-muted">{r.description}</p>}
        {r.visibility !== 'PUBLIC' && <p className="text-sm text-muted">{r.visibility === 'PENDING' ? 'Yayın onayı bekliyor.' : 'Özel. Yalnızca sen görürsün.'}</p>}
        <div className="flex flex-wrap gap-2"><LinkButton href={`/coz/${r.id}`}>{active ? 'Çözmeye devam et' : finished.length ? 'Yeniden çöz' : 'Çözmeye başla'}</LinkButton>
          {r.mine && <Button variant="secondary" onClick={() => setOpen('key')}>{r.hasKey ? 'Test bilgilerini düzenle' : 'Cevap anahtarı ekle'}</Button>}
          {r.mine && r.visibility === 'PRIVATE' && <Button variant="secondary" onClick={() => setOpen('share')}>Toplulukla paylaş</Button>}
          {r.mine && r.visibility !== 'PRIVATE' && <Button variant="secondary" onClick={async()=>{if(!confirm('Bu kaynak sadece sana açık hâle gelsin mi?'))return;try{await api('POST','/resources/'+id+'/withdraw');await mutate();void refresh(key=>typeof key==='string'&&key.startsWith('/resources'));toast('Kaynak artık özel');}catch(e){toastError(e)}}}>Paylaşımı geri çek</Button>}
          <a href={'/api/resources/'+id+'/file'} download={r.title+'.pdf'} className="inline-flex items-center px-3 font-semibold text-link">PDF indir</a>
          {r.mine && r.visibility !== 'PUBLIC' && <Button variant="danger" onClick={() => setOpen('delete')}>Sil</Button>}</div></div></section>
      <div className="grid gap-10 md:grid-cols-2">
        <section className="rounded-[1.5rem] bg-surface p-6 shadow-lift sm:p-8"><h2 className="mb-2">Bilgiler</h2><dl>{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[9rem_1fr] gap-2 border-b border-line py-2 last:border-0"><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></section>
        <div className="grid content-start gap-10">
          {r.topics.length > 0 && <section><h2 className="mb-2">Konular</h2><p>{r.topics.join(', ')}</p>
            <div className="mt-3"><AiButton label="AI ile konu çalış" tasks={['explain', 'quiz', 'cards', 'plan']} context={[r.subject, ...r.topics].join(', ')}/></div></section>}
          <section><h2 className="mb-2">Sonuçların</h2>{finished.length ? <ul>{finished.map((a) => <li key={a.id} className="border-b border-line last:border-0"><Link href={`/sonuc/${a.id}`} className="flex justify-between gap-4 py-3 hover:text-link"><span>{date(a.startedAt)}</span><span className="font-semibold tabular-nums">{a.scored ? `${num(a.net)} net` : 'Anahtar yok'}, {formatDuration(a.elapsedSec)}</span></Link></li>)}</ul> : <p className="text-muted">Bu kaynağı henüz bitirmedin.</p>}</section>
        </div>
      </div>
      {open === 'key' && <KeyDialog resource={r} rows={r.questions} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); void mutate(); }} />}
      {open === 'share' && <ShareDialog id={id} onClose={() => setOpen(null)} onDone={() => { setOpen(null); void mutate(); }} />}
      {open === 'delete' && <Dialog title="Kaynağı sil" onClose={() => setOpen(null)}><p>“{r.title}” ile birlikte çizimlerin, cevapların, sonuçların ve yanlış defterindeki kayıtları kalıcı olarak silinir.</p><div className="mt-5 flex gap-2"><Button variant="danger" onClick={() => api('DELETE', `/resources/${id}`).then(() => { toast('Kaynak silindi'); router.push('/coz'); }).catch(toastError)}>Kalıcı olarak sil</Button><Button variant="ghost" onClick={() => setOpen(null)}>Vazgeç</Button></div></Dialog>}
    </div>
  );
}
function ShareDialog({ id, onClose, onDone }: { id: string; onClose: () => void; onDone: () => void }) {
  const [license, setLicense] = useState(''), [confirm, setConfirm] = useState(false), [error, setError] = useState<ApiError | null>(null);
  return <Dialog title="Kütüphaneye öner" onClose={onClose}><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); api('POST', `/resources/${id}/submit`, { license, confirm }).then(() => { toast('Kaynağın onaya gönderildi'); onDone(); }).catch(setError); }}>
    <p className="text-muted">Yönetici onayından sonra PDF ve kullanıcı adın diğer üyelere görünür. Çizimlerin ve sonuçların özel kalır.</p>
    <Field label="Paylaşım izni" error={error?.message}>{(p) => <textarea {...p} rows={3} value={license} onChange={(e) => setLicense(e.target.value)} className={`${p.className} py-2`} placeholder="Örnek: Bu testi kendim hazırladım." />}</Field>
    <Check checked={confirm} onChange={(e) => setConfirm(e.target.checked)}>Bu içeriği herkesle paylaşma hakkım var.</Check><Button type="submit" disabled={!confirm}>Onaya gönder</Button></form></Dialog>;
}
