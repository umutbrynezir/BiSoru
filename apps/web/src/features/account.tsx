'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BadgeShelf } from './badges';
import { EXAMS, FORUM_CATEGORIES, ROLES, type Badge } from '@bisoru/core';
import { api, ApiError, demoMode, setMe, updateMe, useApi, useMe } from '@/lib/api';
import { date } from '@/lib/format';
import type { Me } from '@/lib/types';
import { Avatar, Button, Check, Dialog, Empty, Field, LinkButton, LoadError, Select, Skeleton, toast, toastError } from '@/ui';
import { Private } from './shell';

/** Yalnızca site içi yollara döner, açık yönlendirmeyi engeller. */
const safe = (p?: string) => (p && /^\/(?![/\\])/.test(p) ? p : '/coz');
function useForm<T extends object>(init: T, send: (v: T) => Promise<unknown>) {
  const [v, setV] = useState(init), [error, setError] = useState<ApiError | null>(null), [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  // Hatalı alan ekran dışında kalmasın, klavye ve ekran okuyucu doğrudan oraya gitsin.
  useEffect(() => { if (error) form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus(); }, [error]);
  return {
    v, setV, busy, error, err: (f: string) => error?.field === f && error.message,
    bind: (k: keyof T) => ({ name: k as string, value: v[k] as string, onChange: (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value })) }),
    submit: (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); form.current = e.currentTarget; setBusy(true); setError(null); send(v).catch(setError).finally(() => setBusy(false)); },
  };
}
const Frame = ({ title, children }: { title: string; children: ReactNode }) => <div className="rise mx-auto grid max-w-md gap-7 rounded-[1.5rem] bg-surface p-5 shadow-lift sm:mt-6 sm:p-10"><h1>{title}</h1>{children}</div>;
const Alert = ({ error, except = [] }: { error: ApiError | null; except?: string[] }) => error && !except.includes(error.field ?? '') ? <p role="alert" className="text-bad-ink">{error.message}</p> : null;

export function Login({ next }: { next?: string }) {
  const router = useRouter();
  const f = useForm({ email: '', password: '' }, async (v) => { await setMe(await api<Me>('POST', '/auth/login', v)); router.push(safe(next)); });
  return <Frame title="Giriş yap"><form onSubmit={f.submit} className="grid gap-5" noValidate><Field label="E-posta" error={f.err('email')}>{(p) => <input {...p} {...f.bind('email')} type="email" autoComplete="email" />}</Field><Field label="Şifre" error={f.err('password')}>{(p) => <input {...p} {...f.bind('password')} type="password" autoComplete="current-password" />}</Field><Alert error={f.error} except={['email', 'password']} /><Button type="submit" busy={f.busy}>Giriş yap</Button></form><p className="flex flex-wrap justify-between gap-3"><Link href="/sifremi-unuttum" className="font-semibold text-link hover:underline">Şifremi unuttum</Link><span className="text-muted">Hesabın yok mu? <Link href={`/kayit${next ? `?devam=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-link hover:underline">Kayıt ol</Link></span></p></Frame>;
}
export function Register({ next }: { next?: string }) {
  const router = useRouter();
  const f = useForm({ name: '', username: '', email: '', password: '', examType: 'TYT', consent: false }, async (v) => { await setMe(await api<Me>('POST', '/auth/register', v)); toast('Hesabın hazır'); router.push(safe(next)); });
  const known = ['name', 'username', 'email', 'password', 'consent'];
  return <Frame title="Kayıt ol"><form onSubmit={f.submit} className="grid gap-5" noValidate>
    <Field label="Adın" error={f.err('name')}>{(p) => <input {...p} {...f.bind('name')} autoComplete="name" maxLength={60} />}</Field>
    <Field label="Kullanıcı adı" error={f.err('username')} hint="Forumda bu ad görünür. Gerçek adını kullanman gerekmez.">{(p) => <input {...p} {...f.bind('username')} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} />}</Field>
    <Field label="E-posta" error={f.err('email')}>{(p) => <input {...p} {...f.bind('email')} type="email" autoComplete="email" />}</Field>
    <Field label="Şifre" error={f.err('password')} hint="En az 10 karakter.">{(p) => <input {...p} {...f.bind('password')} type="password" autoComplete="new-password" />}</Field>
    <Field label="Hazırlandığın sınav">{(p) => <Select {...p} {...f.bind('examType')} options={EXAMS} />}</Field>
    <div><Check checked={f.v.consent} onChange={(e) => { const consent = e.target.checked; f.setV((o) => ({ ...o, consent })); }}><Link href="/gizlilik" target="_blank" className="font-semibold text-link underline">Aydınlatma metnini</Link> okudum. 18 yaşından küçüksem velimin haberi var.</Check>{f.err('consent') && <p className="text-sm text-bad-ink">{f.err('consent')}</p>}</div>
    <Alert error={f.error} except={known} /><Button type="submit" busy={f.busy}>Hesap oluştur</Button></form><p className="text-muted">Hesabın var mı? <Link href={`/giris${next ? `?devam=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-link hover:underline">Giriş yap</Link></p></Frame>;
}
export function Forgot() {
  const [sent, setSent] = useState(false);
  const f = useForm({ email: '' }, async (v) => { await api('POST', '/auth/forgot', v); setSent(true); });
  return <Frame title="Şifreni yenile">{sent ? <p>Bu adresle bir hesap varsa yenileme bağlantısı gönderildi. Bağlantı 1 saat geçerli.</p> : <form onSubmit={f.submit} className="grid gap-5" noValidate><Field label="E-posta" error={f.error?.message}>{(p) => <input {...p} {...f.bind('email')} type="email" autoComplete="email" />}</Field><Button type="submit" busy={f.busy}>Bağlantı gönder</Button></form>}</Frame>;
}
/** Jeton adresin # bölümünde taşınır, sunucu günlüklerine ve Referer başlığına düşmez. */
const takeToken = () => { const t = location.hash.slice(1); history.replaceState(null, '', location.pathname); return t; };
export function Reset() {
  const router = useRouter(), token = useRef('');
  useEffect(() => { if (location.hash) token.current = takeToken(); }, []);
  const f = useForm({ password: '' }, async (v) => { await api('POST', '/auth/reset', { ...v, token: token.current }); await setMe(null); toast('Şifren değişti. Yeni şifrenle giriş yap.'); router.push('/giris'); });
  return <Frame title="Yeni şifre belirle"><form onSubmit={f.submit} className="grid gap-5"><Field label="Yeni şifre" error={f.error?.message} hint="En az 10 karakter. Diğer cihazlardaki oturumların kapanır.">{(p) => <input {...p} {...f.bind('password')} type="password" autoComplete="new-password" />}</Field><Button type="submit" busy={f.busy}>Şifreyi değiştir</Button></form></Frame>;
}
export function Verify() {
  const [state, setState] = useState<'wait' | 'ok' | string>('wait');
  const { me } = useMe();
  const ran = useRef(false);
  useEffect(() => { if (ran.current) return; ran.current = true; api('POST', '/auth/verify', { token: takeToken() }).then(async () => { const { user } = await api<{ user: Me | null }>('GET', '/auth/me'); if (user) await updateMe(user); setState('ok'); }).catch((e) => setState(e.message)); }, []);
  return <Frame title="E-posta doğrulama">{state === 'wait' ? <p role="status">Doğrulanıyor…</p> : state === 'ok' ? <><p>E-posta adresin doğrulandı.</p><LinkButton href={me ? '/coz' : '/giris'} className="justify-self-start">Devam et</LinkButton></> : <><p role="alert">{state}</p><LinkButton href="/ayarlar" className="justify-self-start">Yeni bağlantı iste</LinkButton></>}</Frame>;
}

export const Settings = () => <Private reason="Ayarlar hesabına özeldir."><SettingsForm /></Private>;
function SettingsForm() {
  const me = useMe().me!;
  const router = useRouter();
  const [del, setDel] = useState(false), [resent, setResent] = useState(false);
  const f = useForm({ name: me.name, examType: me.examType, targetUniversity: me.targetUniversity ?? '', targetDepartment: me.targetDepartment ?? '', targetRank: String(me.targetRank ?? ''), dailyGoal: String(me.dailyGoal), isPrivate: me.isPrivate },
    async (v) => { await updateMe(await api<Me>('PATCH', '/auth/me', { ...v, targetRank: v.targetRank ? Number(v.targetRank) : null, dailyGoal: Number(v.dailyGoal) })); toast('Ayarların kaydedildi'); });
  const digits = (k: 'targetRank' | 'dailyGoal') => ({ value: f.v[k], inputMode: 'numeric' as const, onChange: (e: { target: { value: string } }) => { const value = e.target.value.replace(/\D/g, ''); f.setV((o) => ({ ...o, [k]: value })); } });
  const photo = (file?: File) => { if (!file) return; const d = new FormData(); d.set('file', file); api<Me>('POST', '/auth/avatar', d).then(updateMe).then(() => toast('Fotoğrafın değişti')).catch(toastError); };
  return (
    <div className="grid max-w-2xl gap-10"><h1>Ayarlar</h1>
      {demoMode && <p className="text-muted">Deneme modundasın. Çalışmalarına bu tarayıcıdaki misafir oturumundan ulaşabilirsin.</p>}
      {!demoMode && !me.emailVerified && <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-tint p-5"><p>{me.email} henüz doğrulanmadı.</p><Button small variant="secondary" disabled={resent} onClick={() => api('POST', '/auth/verify/resend').then(() => { setResent(true); toast('Doğrulama bağlantısı gönderildi'); }).catch(toastError)}>{resent ? 'Gönderildi' : 'Bağlantıyı yeniden gönder'}</Button></div>}
      <section className="flex items-center gap-4"><Avatar user={me} size={72} /><label className="cursor-pointer font-semibold text-link hover:underline">Fotoğrafı değiştir<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => photo(e.target.files?.[0])} /></label></section>
      <form onSubmit={f.submit} className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2"><Field label="Ad" error={f.err('name')}>{(p) => <input {...p} {...f.bind('name')} maxLength={60} />}</Field><Field label="Sınav">{(p) => <Select {...p} {...f.bind('examType')} options={EXAMS} />}</Field><Field label="Hedef üniversite">{(p) => <input {...p} {...f.bind('targetUniversity')} maxLength={120} />}</Field><Field label="Hedef bölüm">{(p) => <input {...p} {...f.bind('targetDepartment')} maxLength={120} />}</Field><Field label="Hedef sıralama" error={f.err('targetRank')}>{(p) => <input {...p} {...digits('targetRank')} />}</Field><Field label="Günlük soru hedefi" error={f.err('dailyGoal')}>{(p) => <input {...p} {...digits('dailyGoal')} />}</Field></div>
        <Check checked={f.v.isPrivate} onChange={(e) => { const isPrivate = e.target.checked; f.setV((o) => ({ ...o, isPrivate })); }}><span id="profil-gizlilik" className="scroll-mt-32">Profilim gizli olsun. Liderlik tablosunda yer almam. Başkaları yalnızca kullanıcı adımı, rolümü ve itibar puanımı görür.</span></Check>
        <Alert error={f.error} except={['name', 'targetRank', 'dailyGoal']} /><Button type="submit" busy={f.busy} className="justify-self-start">Kaydet</Button></form>
      {!demoMode && <section className="grid justify-items-start gap-3 rounded-[1.5rem] bg-sunken p-6 sm:p-8"><h2>Hesabı sil</h2><p className="text-muted">PDF’lerin, çizimlerin, sonuçların ve istatistiklerin kalıcı olarak silinir. Forum yazıların adın olmadan kalır.</p><Button variant="danger" onClick={() => setDel(true)}>Hesabımı sil</Button></section>}
      {del && <DeleteDialog onClose={() => setDel(false)} onDone={() => { void setMe(null); router.push('/'); }} />}</div>
  );
}
function DeleteDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const f = useForm({ password: '' }, async (v) => { await api('DELETE', '/auth/me', v); toast('Hesabın silindi'); onDone(); });
  return <Dialog title="Hesabı kalıcı olarak sil" onClose={onClose}><form onSubmit={f.submit} className="grid gap-4"><p>Bu işlem geri alınamaz.</p><Field label="Şifren" error={f.error?.message}>{(p) => <input {...p} {...f.bind('password')} type="password" autoComplete="current-password" />}</Field><Button type="submit" variant="danger" busy={f.busy}>Hesabımı sil</Button></form></Dialog>;
}

interface ProfileData { username: string; role: keyof typeof ROLES; reputation: number; avatar: string | null; mine: boolean; isPrivate: boolean; name?: string; examType: string; targetUniversity: string | null; targetDepartment: string | null; targetRank: number | null; createdAt: string; answered: number; finished: number; streak: number; experience: { xp:number }; badges: Badge[]; threads: { id: string; title: string; category: string; createdAt: string; solved: boolean }[] }
export function Profile({ username }: { username: string }) {
  const { data: u, error, mutate } = useApi<ProfileData>(`/users/${encodeURIComponent(username)}`, { revalidateOnFocus: true });
  if (error) return <LoadError error={error} retry={() => mutate()} />;
  if (!u) return <Skeleton kind="page" />;
  const goal = [u.targetUniversity, u.targetDepartment].filter(Boolean).join(', ');
  return (
    <div className="grid gap-10"><div className="flex flex-wrap items-center gap-5"><Avatar user={u} size={88} /><div><h1>{u.name ?? `@${u.username}`}</h1><p className="text-muted">{u.name && `@${u.username}, `}{ROLES[u.role]}, {u.reputation} itibar puanı</p>{u.name && (goal || u.targetRank) && <p className="mt-1">Hedef: {goal}{u.targetRank && `${goal ? ', ' : ''}ilk ${u.targetRank.toLocaleString('tr-TR')}`}</p>}</div>{u.mine && <LinkButton href="/ayarlar" variant="secondary" className="sm:ml-auto">Profili düzenle</LinkButton>}</div>
      {!u.name ? <p className="text-muted">Bu profil gizli.</p> : <>{u.mine && u.isPrivate && <p className="text-muted">Profilin gizli. Aşağıdakileri yalnızca sen görürsün.</p>}
        <dl className="flex flex-wrap gap-x-12 gap-y-4">{[['Cevaplanan soru', u.answered], ['Biten test', u.finished], ['Çalışma serisi', `${u.streak} gün`], ['Katılım', date(u.createdAt)]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="figure text-3xl">{v}</dd></div>)}</dl>
        <BadgeShelf xp={u.experience.xp} badges={u.badges} mine={u.mine}/>
        <section><h2 className="mb-2">Forum konuları</h2>{u.threads.length ? u.threads.map((t) => <Link key={t.id} href={`/forum/${t.id}`} className="block border-b border-line py-3 last:border-0 hover:text-link"><b className="font-semibold">{t.title}</b><span className="block text-sm text-muted">{FORUM_CATEGORIES[t.category as 'fen']}, {date(t.createdAt)}{t.solved && ', çözüldü'}</span></Link>) : <Empty title="Henüz konu yok" />}</section></>}</div>
  );
}

export function TakedownForm() {
  const [id, setId] = useState('');
  const f = useForm({ name: '', email: '', url: '', statement: '' }, async (v) => setId((await api<{ id: string }>('POST', '/takedowns', v)).id));
  if (id) return <p role="status" className="rounded-3xl bg-tint p-6">Başvurun alındı. Başvuru numaran: <b className="font-semibold">{id}</b></p>;
  return <form onSubmit={f.submit} className="grid max-w-xl gap-5" noValidate><Field label="Ad veya kurum" error={f.err('name')}>{(p) => <input {...p} {...f.bind('name')} />}</Field><Field label="E-posta" error={f.err('email')}>{(p) => <input {...p} {...f.bind('email')} type="email" />}</Field><Field label="İçeriğin adresi" error={f.err('url')}>{(p) => <input {...p} {...f.bind('url')} placeholder="bisoru.com/kaynak/…" />}</Field><Field label="Açıklama" error={f.err('statement')} hint="Eserin adını ve hak sahibi olduğunu belirt.">{(p) => <textarea {...p} {...f.bind('statement')} rows={5} className={`${p.className} py-2`} />}</Field><Alert error={f.error} except={['name', 'email', 'url', 'statement']} /><Button type="submit" busy={f.busy} className="justify-self-start">Başvuruyu gönder</Button></form>;
}
