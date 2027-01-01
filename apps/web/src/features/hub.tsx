'use client';
import { useApi } from '@/lib/api';
import type { Home, Resource } from '@/lib/types';
import { Empty, LinkButton, LoadError, Skeleton } from '@/ui';
import { Banner } from '@/ui/banner';
import { LibraryCards } from './library-card';
import { ContinueCard } from './resource-bits';
import { Private } from './shell';
import { UploadZone } from './upload';

export const Hub = () => <Private reason="Çizimlerin, cevapların ve kaldığın sayfa hesabında saklanır."><Desk /></Private>;
function Desk() {
  const home = useApi<Home>('/home'), mine = useApi<{ items: Resource[]; total: number }>('/resources?scope=mine');
  return (
    <div className="grid gap-14">
      <div className="grid gap-6"><Banner art="coz" title="Soru çöz" text="PDF’ini aç, üzerinde çöz, optik formunu doldur."><LinkButton href="/asistan" variant="secondary">BiSoru AI ile çöz</LinkButton><LinkButton href="/soru-atolyesi">AI ile test oluştur</LinkButton></Banner><UploadZone compact /></div>
      {!!home.data?.continuing.length && <section><h2 className="mb-4">Kaldığın yerden devam et</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{home.data.continuing.map((r) => <ContinueCard key={r.id} r={r} />)}</div></section>}
      <section><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2>Kütüphanem</h2><LinkButton href="/kutuphane?scope=community" variant="secondary">Topluluğu keşfet</LinkButton></div>{mine.error ? <LoadError error={mine.error} retry={() => mine.mutate()} /> : !mine.data ? <Skeleton /> : mine.data.items.length ? <LibraryCards items={mine.data.items} /> : <Empty title="Kütüphanen boş"><p>Bir PDF yükle veya kütüphaneden hazır bir test seç.</p><LinkButton href="/kutuphane" variant="secondary">Kütüphaneye git</LinkButton></Empty>}</section>
    </div>
  );
}
