'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiManager } from './api-manager';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle, FilePdf, FileText, Key, LockSimple, MagnifyingGlass, PencilSimple, ShieldCheck, UsersThree } from '@phosphor-icons/react';
import { canAssignRole, EXAMS, hasRole, ROLES, type Role } from '@bisoru/core';
import { api, demoMode, mutate, useApi, useMe } from '@/lib/api';
import { ago, size } from '@/lib/format';
import type { Resource } from '@/lib/types';
import { Button, Check, cx, Dialog, Field, LoadError, Select, Skeleton, toast, toastError } from '@/ui';
import { Table } from './result';
import { Private } from './shell';
import { UploadZone } from './upload';

const TABS = {
  ozet: 'Genel bakış', kaynak: 'PDF yönetimi', kullanici: 'Üyeler', api: 'API yönetimi',
  sikayet: 'Şikâyetler', telif: 'Telif', duyuru: 'Duyurular', gunluk: 'Günlük',
};
type Tab = keyof typeof TABS;
export const Admin = ({apiPage=false}:{apiPage?:boolean}) => <Private reason="Bu alan yönetim ekibine özeldir."><Panel apiPage={apiPage}/></Private>;

function DemoUnlock() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  async function unlock(value: string) {
    setError('');
    if (!/^\d{12}$/.test(value.replace(/[-\s]/g, ''))) { setError('Dosyadaki 12 haneli kodu gir.'); return; }
    setBusy(true);
    try {
      await api('POST', '/auth/demo-access', { code: value });
      window.location.reload();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }
  return <div className="mx-auto mt-3 grid max-w-4xl overflow-hidden rounded-[2rem] bg-surface shadow-lift md:mt-[8vh] md:grid-cols-[.95fr_1.05fr]">
    <div className="night flex flex-col justify-center gap-4 p-7 sm:p-10">
      <div className="mb-3 flex items-center gap-3 text-sm font-semibold text-blue-200"><ShieldCheck size={30} weight="duotone" />Yerel deneme modu</div>
      <h1>Yönetim paneli</h1>
      <p className="text-blue-100">Kütüphaneye PDF ekle, üyeleri düzenle ve API anahtarlarının kullanımını incele.</p>
      <p className="mt-5 border-t border-white/15 pt-5 text-sm text-blue-200">Sadece bu tarayıcıdaki oturuma 8 saatlik yönetici erişimi verilir.</p>
    </div>
    <form className="grid gap-5 p-6 sm:p-10" onSubmit={e => { e.preventDefault(); void unlock(code); }}>
      <h2>Yönetici erişimi</h2>
      <p className="text-sm text-muted">BiSoru klasöründe <b className="text-ink">apps → api → storage → demo</b> yolunu aç. <b className="text-ink">yonetim-kodu.txt</b> dosyasını seç veya içindeki kodu gir.</p>
      <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}><FileText size={19} />Kod dosyasını seç</Button>
      <input hidden ref={input} type="file" accept=".txt" onChange={async e => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        if (f.size > 32) { setError('Yönetim kodu dosyasını seç.'); return; }
        try { await unlock(await f.text()); } catch { setError('Dosya okunamadı.'); }
      }} />
      <Field label="Yönetim kodu" error={error}>{p => <input {...p} type="password" autoComplete="off" inputMode="numeric" placeholder="0000-0000-0000" value={code} maxLength={24} onChange={e => setCode(e.target.value)} />}</Field>
      <Button type="submit" busy={busy} disabled={!code.trim()}>Paneli aç <ArrowRight size={18}/></Button>
    </form>
  </div>;
}

function Panel({apiPage}:{apiPage:boolean}) {
  const router = useRouter();
  const me = useMe().me!;
  const [tab, setTab] = useState<Tab>('ozet');
  const admin = hasRole(me.role, 'ADMIN');
  useEffect(() => {
    if (!demoMode || !admin) return;
    // Başka sekmedeki kilidi ve sunucudaki süre sonunu açık panele yansıt.
    let active = true;
    async function checkAccess() {
      if (document.hidden) return;
      const viewer = await api<{ user: { role: Role } | null }>('GET', '/auth/me', undefined, { cache: 'no-store' }).catch(() => null);
      if (active && viewer && !hasRole(viewer.user?.role, 'ADMIN')) window.location.reload();
    }
    const timer = window.setInterval(checkAccess, 60000);
    window.addEventListener('focus', checkAccess);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', checkAccess); };
  }, [admin]);
  if (demoMode && !admin) return <DemoUnlock />;
  if (!hasRole(me.role, 'MODERATOR')) return <><h1>Yetkin yok</h1><p className="mt-2 text-muted">Bu alan yönetim ekibine özeldir.</p></>;
  if (apiPage && admin) return <ApiManager/>;
  const go = (key:Tab) => key==='api' ? router.push('/yonetim/api') : setTab(key);
  const tabs: Tab[] = admin ? Object.keys(TABS) as Tab[] : ['ozet', 'sikayet'];
  const current = tabs.includes(tab) ? tab : 'ozet';
  const View = { ozet: Overview, sikayet: Reports, kaynak: Resources, kullanici: Users, api: ApiManager, telif: Takedowns, duyuru: Announcements, gunluk: Logs }[current];
  return <div className="grid gap-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1>Yönetim paneli</h1>
      {demoMode && <Button small variant="secondary" onClick={() => api('POST', '/auth/demo-access', { lock: true }).then(() => window.location.reload()).catch(toastError)}><LockSimple size={16}/>Paneli kilitle</Button>}
    </div>
    <nav aria-label="Yönetim" className="flex flex-wrap gap-x-4 gap-y-1 border-b border-line sm:gap-x-5">
      {tabs.map(k => <button key={k} type="button" aria-current={current === k ? 'page' : undefined} onClick={() => go(k)}
        className={cx('min-h-11 border-b-2 text-sm font-semibold', current === k ? 'border-primary text-link' : 'border-transparent text-muted hover:text-ink')}>{TABS[k]}</button>)}
    </nav>
    <div className={cx(!['ozet', 'api', 'kaynak'].includes(current) && 'rounded-3xl border border-line bg-surface p-5 sm:p-6')}>
      <View go={go} admin={admin} />
    </div>
  </div>;
}
function Data<T>({ path, children }: { path: string; children: (d: T, act: (url: string, body: unknown, done: string) => void) => ReactNode }) {
  const { data, error, mutate } = useApi<T>(path);
  if (error) return <LoadError error={error} retry={() => mutate()} />;
  if (!data) return <Skeleton />;
  return children(data, (url, body, done) => { api('POST', url, body).then(() => { toast(done); return mutate(); }).catch(toastError); });
}
const None = ({ children }: { children: ReactNode }) => <p className="text-muted">{children}</p>;
const Item = ({ children, actions }: { children: ReactNode; actions?: ReactNode }) => <li className="grid gap-3 border-b border-line py-4 last:border-0 sm:grid-cols-[1fr_auto] sm:items-center"><div className="min-w-0">{children}</div><div className="flex flex-wrap items-center gap-2">{actions}</div></li>;

function Overview({ go, admin }: { go: (tab: Tab) => void; admin: boolean }) {
  return <Data<{ users: number; activeWeek: number; resources: number; storageBytes: number; attempts: number; threads: number; open: { reports: number; pending: number; takedowns: number } }> path="/admin/overview">{d =>
    <div className="grid gap-7">
      <dl className="night grid grid-cols-2 gap-y-6 rounded-3xl px-2 py-7 md:grid-cols-4">
        {([['Toplam üye', d.users, d.activeWeek + ' aktif üye · Son 7 gün'], ['Kütüphane', d.resources, size(d.storageBytes) + ' depolama'], ['Biten test', d.attempts, 'Tüm zamanlar'], ['Forum konusu', d.threads, d.open.reports + ' açık şikâyet']] as const).map(([label, n, sub]) =>
          <div key={label} className="px-4 even:border-l even:border-white/15 md:border-l md:border-white/15 md:px-6 md:first:border-0"><dt className="text-sm font-medium text-blue-100">{label}</dt><dd className="figure my-2 text-4xl">{n.toLocaleString('tr')}</dd><dd className="text-xs text-blue-200">{sub}</dd></div>)}
      </dl>
      {admin && <div className="grid gap-4 md:grid-cols-3">
        {([['kaynak', FilePdf, 'PDF yükle', 'Kütüphaneye kaynak ekle ve yayınları yönet.', 'bg-tint text-link'],
          ['kullanici', UsersThree, 'Üyeleri düzenle', 'Profil, sınav, rol ve hesap durumunu değiştir.', 'bg-mint text-ok-ink'],
          ['api', Key, 'API yönetimi', 'Modeli seç, anahtarları ve kullanımı yönet.', 'bg-violet-500/10 text-violet-600 dark:text-violet-300']] as const).map(([key, Icon, label, sub, color]) =>
          <button key={key} aria-label={label} type="button" onClick={() => go(key)} className="group flex flex-col items-start rounded-3xl border border-line bg-surface p-5 text-left transition hover:border-link/50 hover:shadow-lift">
            <span className="mb-5 flex w-full items-center justify-between"><span className={cx('rounded-2xl p-3', color)}><Icon size={26} weight="duotone"/></span><ArrowUpRight className="text-muted group-hover:text-link" size={22}/></span>
            <b className="text-lg">{label}</b><span className="mt-1 text-sm text-muted">{sub}</span>
          </button>)}
      </div>}
      <section><h2>İnceleme bekleyenler</h2>
        <div className="mt-3 divide-y divide-line rounded-3xl border border-line bg-surface px-5">
          {([['sikayet', 'Forum şikâyetleri', d.open.reports], ['kaynak', 'PDF yayın başvuruları', d.open.pending], ['telif', 'Telif başvuruları', d.open.takedowns]] as const).map(([key, label, n]) => (admin || key === 'sikayet') && <button type="button" key={key} onClick={() => go(key)} className="flex w-full items-center gap-3 py-4 text-left font-medium hover:text-link">{label}<span className="ml-auto text-sm text-muted">{n || <CheckCircle aria-label="Bekleyen yok" size={20} className="text-ok-ink"/>}</span><ArrowRight size={16}/></button>)}
        </div>
      </section>
    </div>}
  </Data>;
}
const Reports = () => <Data<{ items: { id: string; threadId: string; reason: string; content: string; reporter: string | null; createdAt: string }[] }> path="/admin/reports">{(d, act) => d.items.length ? <ul>{d.items.map((r) => <Item key={r.id} actions={<><Button small variant="danger" onClick={() => act(`/admin/reports/${r.id}`, { remove: true }, 'İçerik kaldırıldı')}>İçeriği kaldır</Button><Button small variant="secondary" onClick={() => act(`/admin/reports/${r.id}`, { remove: false }, 'Şikâyet kapatıldı')}>Sorun yok</Button></>}><p className="font-semibold">{r.reason}</p><p className="line-clamp-3 whitespace-pre-wrap">{r.content}</p><p className="text-sm text-muted">@{r.reporter ?? 'silinmiş'}, {ago(r.createdAt)}, <Link href={`/forum/${r.threadId}`} className="text-link hover:underline">konuyu aç</Link></p></Item>)}</ul> : <None>Açık şikâyet yok.</None>}</Data>;
function useList<T>(route: string) {
  const [q, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const reset = (value: string) => { setPage(1); setQuery(value); };
  const response = useApi<{ items: T[]; total: number }>('/admin/' + route + '?page=' + page + '&q=' + encodeURIComponent(q));
  const total = response.data?.total ?? 0;
  const search = <label className="flex min-h-11 w-full items-center gap-2 rounded-2xl border border-edge/50 bg-surface px-3 focus-within:ring-2 focus-within:ring-link sm:max-w-sm">
    <MagnifyingGlass size={19} className="shrink-0 text-muted"/><input type="search" aria-label={route === 'users' ? 'Üye ara' : 'PDF ara'} placeholder={route === 'users' ? 'Ad, kullanıcı adı veya e-posta' : 'PDF adına göre ara'} value={q} maxLength={100} onChange={e => reset(e.target.value)} className="min-w-0 flex-1 outline-none" /></label>;
  const pages = (total > 20 || page > 1) && <div className="mt-4 flex items-center justify-between gap-2">
    <Button small variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Önceki</Button>
    <span className="text-sm text-muted">{page} / {Math.max(page, Math.ceil(total / 20))}</span>
    <Button small variant="secondary" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Sonraki</Button>
  </div>;
  const state = response.error ? <LoadError error={response.error} retry={() => response.mutate()} /> : !response.data ? <Skeleton/> : !total || !response.data.items.length ? <p className="py-6 text-muted">Kayıt bulunamadı.</p> : null;
  return { search, state, pages, total, items: response.data?.items ?? [], refresh: response.mutate, reset };
}
function IndexStatus(){
 const {data,mutate:reload}=useApi<{books:number;pages:number;years:number[];programs:number[];running:boolean;last:string}>('/studio/index',{refreshInterval:d=>d?.running?5000:0});
 const [busy,pending]=useState(false);
 if(!data)return null;
 return <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-5">
   <div><h2>Soru Atölyesi kaynakları</h2>
    <p className="mt-2 text-sm text-muted">{data.books} ÖSYM belgesi · {data.pages.toLocaleString('tr')} metin sayfası · {data.years.length} sınav yılı</p>
    <p className="text-sm text-muted">MEB programları · {data.programs.join(', ')||'Henüz dizinlenmedi'}</p>
    {data.last!=='idle'&&!data.running&&<p className="text-sm">{data.last==='done'?'Tarama tamamlandı.':data.last==='partial'?'Bazı belgeler yenilenemedi. Son erişilebilir kayıtlar korundu.':'Tarama tamamlanamadı.'}</p>}
   </div>
   <Button variant="secondary" busy={busy||data.running} onClick={async()=>{pending(true);try{await api('POST','/studio/index');await reload()}catch(e){toastError(e)}finally{pending(false)}}}>{data.running?'Taranıyor…':'Resmî kaynakları yeniden tara'}</Button>
  </section>;
}
function Resources() {
  const list = useList<Resource & { managed: boolean }>('resources');
  function refresh() {
    void list.refresh();
    void mutate('/admin/overview');
    void mutate(key => typeof key === 'string' && key.startsWith('/resources'));
  }
  async function decide(r: Resource, publish: boolean) {
    if (!publish && !window.confirm('“' + r.title + '” ' + (r.visibility === 'PUBLIC' ? 'yayından kaldırılsın mı?' : 'reddedilsin mi?'))) return;
    try {
      await api('POST', '/admin/resources/' + r.id, { publish });
      toast(publish ? 'Kaynak yayımlandı' : 'Kaynak özel arşive taşındı');
      refresh();
    } catch (error) { toastError(error); }
  }
  return <div className="grid gap-5">
    <IndexStatus/>
    <UploadZone compact onPublish={() => { list.reset(''); refresh(); }}/>
    <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2>Kaynaklar <span className="text-muted">{list.total}</span></h2>{list.search}</div>
      {list.state ?? <ul>{list.items.map(r => <Item key={r.id} actions={r.visibility === 'PENDING' ? <>
        <Button small onClick={() => decide(r, true)}>Yayımla</Button><Button small variant="secondary" onClick={() => decide(r, false)}>Reddet</Button>
      </> : r.managed && <Button small variant="danger" onClick={() => decide(r, false)}>Yayından kaldır</Button>}>
        <Link href={'/kaynak/' + r.id} className="font-semibold break-words hover:text-link">{r.title}</Link>
        <p className="mt-1 text-sm text-muted"><span className={r.visibility === 'PENDING' ? 'text-link' : 'text-ok-ink'}>{r.visibility === 'PENDING' ? 'Onay bekliyor' : 'Yayında'}</span> · {r.exam} · {r.subject} · {r.pageCount} sayfa · {size(r.fileSize)}</p>
        {r.license && <p className="mt-1 text-xs break-words text-muted">{r.license}</p>}
      </Item>)}</ul>}{list.pages}
    </section>
  </div>;
}

type Member = { id: string; username: string; email: string; name: string; role: Role; examType: string; bannedAt: string | null };
function Users() {
  const me = useMe().me!;
  const list = useList<Member>('users');
  const [selected, select] = useState<Member | null>(null);
  return <>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2>Üyeler <span className="text-muted">{list.total}</span></h2>{list.search}</div>
    {list.state ?? <ul>{list.items.map(u => <Item key={u.id} actions={me.id === u.id ? <None>Sen</None> : canAssignRole(me.role, u.role, 'STUDENT') && <Button small variant="secondary" onClick={() => select(u)}><PencilSimple size={15}/>Düzenle</Button>}>
      <div className="flex flex-wrap items-center gap-2"><b className="break-all">{u.name}</b><span className="text-sm text-muted">@{u.username}</span>
        {u.bannedAt && <span className="rounded-full bg-bad/10 px-2 text-sm text-bad-ink">Askıda</span>}</div>
      <p className="mt-1 text-sm break-words text-muted">{u.email} · {ROLES[u.role]} · {u.examType}</p>
    </Item>)}</ul>}{list.pages}
    {selected && <EditMember user={selected} actor={me.role} close={() => select(null)} saved={() => { select(null); void list.refresh(); }} />}
  </>;
}

function EditMember({ user, actor, close, saved }: { user: Member; actor: Role; close: () => void; saved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const changes: Record<string, string | boolean> = {};
    for (const k of ['username', 'name', 'email', 'examType', 'role'] as const) {
      const value = String(form.get(k)).trim();
      if (value !== user[k]) changes[k] = value;
    }
    if (form.has('banned') !== !!user.bannedAt) changes.banned = form.has('banned');
    if (!Object.keys(changes).length) { close(); return; }
    if (changes.banned && !window.confirm('@' + user.username + ' askıya alınsın mı? Açık oturumları kapatılacak.')) return;
    setBusy(true);
    try { await api('POST', '/admin/users/' + user.id, changes); saved(); toast('Üye bilgileri güncellendi'); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return <Dialog title="Üyeyi düzenle" onClose={() => { if (!busy) close(); }}>
    <form onSubmit={save} className="grid gap-4">
      <Field label="Ad soyad">{p => <input {...p} name="name" required minLength={2} maxLength={60} defaultValue={user.name}/>}</Field>
      <Field label="Kullanıcı adı">{p => <input {...p} name="username" required minLength={3} maxLength={20} defaultValue={user.username}/>}</Field>
      <Field label="E-posta" hint={!demoMode && 'E-posta değişince oturumlar kapanır ve adres yeniden doğrulanır.'}>{p => <input {...p} type="email" name="email" maxLength={200} required defaultValue={user.email}/>}</Field>
      <div className="grid grid-cols-[1fr_1.7fr] gap-3">
        <Field label="Sınav">{p => <Select {...p} name="examType" options={EXAMS} defaultValue={user.examType}/>}</Field>
        <Field label="Rol">{p => <Select {...p} name="role" options={Object.fromEntries(Object.entries(ROLES).filter(([role]) => canAssignRole(actor, user.role, role as Role)))} defaultValue={user.role}/>}</Field>
      </div>
      <Check name="banned" defaultChecked={!!user.bannedAt}>Hesabı askıya al</Check>
      {error && <p role="alert" className="text-sm text-bad-ink">{error}</p>}
      <Button type="submit" busy={busy}>Değişiklikleri kaydet</Button>
    </form>
  </Dialog>;
}
const Takedowns = () => <Data<{ items: { id: string; name: string; email: string; url: string; statement: string; status: string; createdAt: string }[] }> path="/admin/takedowns">{(d, act) => d.items.length ? <ul>{d.items.map((t) => <Item key={t.id} actions={t.status === 'OPEN' ? <><Button small onClick={() => act(`/admin/takedowns/${t.id}`, { accept: true }, 'Başvuru kabul edildi')}>Kabul et</Button><Button small variant="secondary" onClick={() => act(`/admin/takedowns/${t.id}`, { accept: false }, 'Başvuru reddedildi')}>Reddet</Button></> : <span className="text-sm font-semibold">{t.status === 'ACCEPTED' ? 'Kabul edildi' : 'Reddedildi'}</span>}><p className="font-semibold break-all">{t.url}</p><p className="whitespace-pre-wrap">{t.statement}</p><p className="text-sm text-muted">{t.name}, {t.email}, {ago(t.createdAt)}. İçeriği Kaynaklar sekmesinden veya forumdan ayrıca kaldır.</p></Item>)}</ul> : <None>Telif başvurusu yok.</None>}</Data>;
function Announcements() {
  const [text, setText] = useState('');
  return <Data<{ items: { id: string; text: string; active: boolean; createdAt: string }[] }> path="/admin/announcements">{(d, act) => <div className="grid gap-4"><form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); act('/admin/announcements', { text }, 'Duyuru yayımlandı'); setText(''); }}><input aria-label="Duyuru metni" placeholder="Duyuru metni" maxLength={240} value={text} onChange={(e) => setText(e.target.value)} className="min-h-11 min-w-0 flex-1 rounded-2xl border border-edge/60 bg-surface px-3" /><Button type="submit" disabled={text.trim().length < 3}>Yayımla</Button></form>{d.items.length ? <ul>{d.items.map((a) => <Item key={a.id} actions={<Button small variant="secondary" onClick={() => act(`/admin/announcements/${a.id}`, { active: !a.active }, a.active ? 'Duyuru kapatıldı' : 'Duyuru açıldı')}>{a.active ? 'Kapat' : 'Aç'}</Button>}><p>{a.text}</p><p className="text-sm text-muted">{a.active ? 'Açık' : 'Kapalı'}, {ago(a.createdAt)}</p></Item>)}</ul> : <None>Duyuru yok. Ana sayfada en son açık duyuru görünür.</None>}</div>}</Data>;
}
const Logs = () => <Data<{ items: { id: string; actor: string; action: string; target: string; detail: string; createdAt: string }[] }> path="/admin/logs">{(d) => d.items.length ? <Table head={['İşlem', 'Kişi', 'Ayrıntı', 'Zaman']} rows={d.items.map((l) => ({ bold: false, cells: [l.action, l.actor, l.detail || l.target, ago(l.createdAt)] }))} /> : <None>Kayıt yok.</None>}</Data>;
