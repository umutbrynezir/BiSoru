'use client';
import {ColabTransfer} from './colab-transfer';import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { CaretRight, House, Bell, Moon, Sun } from '@phosphor-icons/react';
import { hasRole } from '@bisoru/core';
import { api, demoMode, mutate, setMe, useApi, useMe } from '@/lib/api';
import { ago } from '@/lib/format';
import { Avatar, cx, IconButton, LinkButton, LoadError, Logo, Skeleton, toastError, Toasts } from '@/ui';

import { PageTransition } from '@/ui/transition';
import { CommandButton, CommandMenu, flipTheme, paintBar } from './command';
import { isOn, NAV, Sidebar } from './sidebar';

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { me, loading, error } = useMe();
  useEffect(paintBar, [path]);
  if (demoMode && !me) return (
    <main className="mx-auto max-w-4xl p-6">
      {error ? <LoadError error={error} retry={() => mutate('/auth/me')} /> : <Skeleton kind="page" />}
    </main>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div aria-hidden className="zemin"><span /></div>
      <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3">İçeriğe geç</a>
      <div className="lg:flex"><Sidebar /><div className="min-w-0 flex-1">
      <header className="sticky top-0 z-30 bg-linear-to-b from-bg via-bg/85 to-transparent">
        <div className="mx-auto flex h-18 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Link href="/" aria-label="BiSoru ana sayfa" className="shrink-0 lg:hidden"><Logo /></Link>
          <HeaderSearch />
          <div className="flex items-center justify-end gap-1 lg:ml-auto max-[360px]:gap-0"><ThemeToggle />
            {me ? <><Notifications /><UserMenu /></> : !loading && <><LinkButton href="/giris" variant="ghost" className="max-[360px]:px-1.5" small>Giriş Yap</LinkButton><LinkButton href="/kayit" className="max-[360px]:px-2" small>Kayıt Ol</LinkButton></>}
          </div>
        </div>
      </header>
      <main id="icerik" tabIndex={-1} className="outline-none mx-auto min-h-[70dvh] max-w-7xl px-4 pt-3 pb-32 sm:px-6 lg:pt-6 lg:pb-24"><PageTransition id={path}>{children}</PageTransition></main>
      <footer className="max-lg:pb-24"><div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-8 sm:px-6 text-sm text-muted"><span className="font-semibold text-ink">Her şey BiSoru ile başlar.</span><Link href="/gizlilik" className="py-1.5 hover:text-link">Gizlilik ve KVKK</Link><Link href="/telif" className="py-1.5 hover:text-link">Telif ve kaldırma başvurusu</Link></div></footer>
      </div></div>
      <nav aria-label="Alt menü" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-6 rounded-[1.6rem] bg-surface p-1.5 shadow-lift ring-1 ring-line md:inset-x-auto md:left-1/2 md:w-[30rem] md:-translate-x-1/2 lg:hidden">{NAV.map(([href, label, I]) => <Link key={href} href={href} aria-current={isOn(path, href) ? 'page' : undefined} className={cx('flex min-h-13 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[1.2rem] text-[0.66rem] font-semibold tracking-[-0.025em] min-[440px]:text-[0.7rem] min-[440px]:tracking-normal', isOn(path, href) ? 'bg-tint text-link' : 'text-muted')}><I size={22} weight={isOn(path, href) ? 'fill' : 'regular'} />{href === '/asistan' ? 'AI' : <span className="max-[359px]:text-[0.59rem]">{href === '/istatistikler' ? <><span className="min-[440px]:hidden">Analiz</span><span className="max-[439px]:hidden">{label}</span></> : label}</span>}</Link>)}</nav>
      <Toasts /><ColabTransfer/>
      <CommandMenu />
    </MotionConfig>
  );
}

function HeaderSearch() {
  const path = usePathname();
  if (path === '/forum' || path.startsWith('/forum/')) return (<>
    <nav aria-label="Sayfa yolu" className="hidden items-center gap-2.5 text-sm font-medium text-muted lg:flex">
      <Link href="/" className="inline-flex items-center gap-2 hover:text-link"><House size={17} />Ana Sayfa</Link>
      <CaretRight size={13} /><Link href="/forum" className="font-semibold text-ink hover:text-link">Forum</Link>
      {path !== '/forum' && <><CaretRight size={13} />{path === '/forum/yeni' ? 'Konu aç' : 'Konu'}</>}
    </nav>
    <span className="contents lg:flex lg:flex-1 lg:justify-end"><CommandButton /></span></>
  );
  return <CommandButton />;
}

function ThemeToggle() {
  return <IconButton label="Açık veya koyu tema" onClick={flipTheme}><Moon size={20} className="dark:hidden" /><Sun size={20} className="hidden dark:block" /></IconButton>;
}

/** Dışarı tıklayınca ve Esc ile kapanan açılır kutu. */
function Popover({ label, trigger, children, onOpen }: { label: string; trigger: ReactNode; children: (close: () => void) => ReactNode; onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  return <div ref={ref} className="relative"><button type="button" aria-label={label} aria-expanded={open} onClick={() => { if (!open) onOpen?.(); setOpen(!open); }} className="relative inline-flex size-10 items-center justify-center rounded-full hover:bg-sunken">{trigger}</button>{open && <div className="absolute right-0 z-40 mt-2 max-h-[70dvh] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-surface p-2 shadow-lift ring-1 ring-line">{children(() => setOpen(false))}</div>}</div>;
}

function Notifications() {
  const { data } = useApi<{ unread: number; items: { id: string; text: string; link: string; readAt: string | null; createdAt: string }[] }>('/forum/notifications', { refreshInterval: 60_000, revalidateOnFocus: true });
  const unread = data?.unread ?? 0;
  return (
    <Popover label={unread ? `Bildirimler, ${unread} okunmamış` : 'Bildirimler'} trigger={<><Bell size={20} />{unread > 0 && <span className="absolute top-1 right-1 min-w-4 rounded-full bg-[#b91c1c] px-1 text-center text-[0.65rem] leading-4 font-bold text-white">{unread > 9 ? '9+' : unread}</span>}</>}>
      {(close) => <>
        {!data?.items.length && <p className="p-3 text-sm text-muted">Bildirimin yok. Konularına gelen yanıtlar burada görünür.</p>}
        {unread > 0 && <button type="button" className="min-h-9 px-3 text-sm font-semibold text-link" onClick={() => api('POST', '/forum/notifications/read').then(() => mutate('/forum/notifications')).catch(toastError)}>Tümünü okundu say</button>}
        {data?.items.map((n) => <Link key={n.id} href={n.link} onClick={close} className={cx('block rounded-2xl px-3 py-2 text-sm hover:bg-sunken', !n.readAt && 'font-semibold')}>{n.text}<span suppressHydrationWarning className="block text-xs font-normal text-muted">{ago(n.createdAt)}</span></Link>)}
      </>}
    </Popover>
  );
}

function UserMenu() {
  const { me } = useMe();
  const router = useRouter();
  if (!me) return null;
  const items = [['/kutuphane?scope=mine', 'Kütüphanem'], ['/yanlislar', 'Yanlış defterim'], [`/u/${me.username}`, 'Profilim'], ['/gorevler', 'Görevler'], ['/rozetler', 'Rozetler'], ['/liderlik', 'Liderlik tablosu'], ['/ayarlar', 'Ayarlar'], ...(demoMode || hasRole(me.role, 'MODERATOR') ? [['/yonetim', 'Yönetim paneli']] : [])];
  return (
    <Popover label="Hesap menüsü" trigger={<Avatar user={me} size={32} />}>
      {(close) => <><p className="px-3 py-2 text-sm"><b className="font-semibold">{me.name}</b><span className="block text-muted">@{me.username}</span></p>
        {items.map(([href, label]) => <Link key={href} href={href} onClick={close} className="flex min-h-11 items-center rounded-2xl px-3 font-medium hover:bg-sunken">{label}</Link>)}
        {demoMode ? <p className="border-t border-line px-3 py-2 text-xs text-muted">Deneme modu · Bu tarayıcıya özel</p> :
        <button type="button" className="flex min-h-11 w-full items-center rounded-2xl px-3 font-medium hover:bg-sunken" onClick={() => { close(); api('POST', '/auth/logout').then(() => setMe(null)).then(() => router.push('/')).catch(toastError); }}>Çıkış yap</button>}</>}
    </Popover>
  );
}

/** Oturum gerektiren sayfaları sarar. */
export function Private({ children, reason }: { children: ReactNode; reason: string }) {
  const { me, loading, error } = useMe();
  const path = usePathname();
  if (loading) return <Skeleton kind="page" />;
  if (error) return <LoadError error={error} retry={() => mutate('/auth/me')} />;
  if (me) return children;
  return <div className="grid max-w-xl justify-items-start gap-5 rounded-[1.5rem] bg-sunken p-8 sm:p-10"><h1>Önce giriş yap</h1><p className="text-muted">{reason}</p><div className="flex gap-2"><LinkButton href={`/giris?devam=${encodeURIComponent(path)}`}>Giriş Yap</LinkButton><LinkButton href={`/kayit?devam=${encodeURIComponent(path)}`} variant="secondary">Kayıt Ol</LinkButton></div></div>;
}
