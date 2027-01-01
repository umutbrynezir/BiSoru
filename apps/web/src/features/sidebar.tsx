'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Target, Trophy, Medal, FilePlus, BookBookmark, Books, ChartLineUp, ChatsCircle, GearSix, House, PencilCircle, ShieldCheck, SidebarSimple, Sparkle, UserCircle, type Icon } from '@phosphor-icons/react';
import { hasRole } from '@bisoru/core';
import { demoMode, useApi, useMe } from '@/lib/api';
import type { Home } from '@/lib/types';
import { cx, IconButton, LinkButton, Logo } from '@/ui';
import { Cover } from './resource-bits';

export const NAV: readonly (readonly [string, string, Icon])[] = [['/', 'Ana Sayfa', House], ['/kutuphane', 'Kütüphane', Books], ['/coz', 'Soru Çöz', PencilCircle], ['/asistan', 'BiSoru AI', Sparkle], ['/forum', 'Forum', ChatsCircle], ['/istatistikler', 'İstatistikler', ChartLineUp]];
export const isOn = (path: string, href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));

function Item({ href, label, icon: I, on, badge }: { href: string; label: string; icon: Icon; on: boolean; badge?: number }) {
  return (
    <li><Link href={href} title={label} aria-current={on ? 'page' : undefined} className={cx('relative flex min-h-10 items-center gap-3 rounded-xl px-3 font-medium transition-colors dar:justify-center dar:px-0', on ? 'text-ink' : 'text-muted hover:text-ink')}>
      {on && <motion.span layoutId="kenar" transition={{ type: 'spring', duration: 0.45, bounce: 0.15 }} className="absolute inset-0 rounded-xl bg-surface shadow-lift" />}
      <I size={20} weight={on ? 'fill' : 'regular'} className={cx('relative shrink-0', on && 'text-link')} /><span className="relative dar:sr-only">{label}</span>
      {!!badge && <span aria-label={`${badge} tekrar bekliyor`} className="relative ml-auto rounded-full bg-primary px-2 text-xs leading-5 font-semibold text-white tabular-nums dar:absolute dar:top-0 dar:right-0 dar:px-1.5 dar:text-[0.65rem] dar:leading-4">{badge > 99 ? '99+' : badge}</span>}
    </Link></li>
  );
}

/** Masaüstü menüsü. Genişliği <html data-menu> belirler, böylece ilk boyamada zıplama olmaz. */
export function Sidebar() {
  const path = usePathname();
  const { me, loading } = useMe();
  const { data } = useApi<Home>(me ? '/home' : null);
  const [wide, setWide] = useState(true);
  useEffect(() => setWide(document.documentElement.dataset.menu !== 'dar'), []);
  const flip = () => { const next = wide ? 'dar' : 'genis'; document.documentElement.dataset.menu = next; setWide(!wide); try { localStorage.setItem('bisoru:menu', next); } catch { /* özel pencere */ } };
  const recent = data?.continuing.slice(0, 3) ?? [], today = data?.today;
  const ratio = today ? Math.min(1, today.answered / Math.max(1, today.goal)) : 0;
  return (
    <aside aria-label="Kenar çubuğu" className="sticky top-0 hidden h-dvh w-[17rem] shrink-0 border-r border-hair transition-[width] duration-300 ease-out lg:block dar:w-[5.5rem]">
      <div className="flex h-full flex-col gap-6 overflow-x-hidden overflow-y-auto p-4 [scrollbar-width:none]">
        <div className="flex min-h-11 items-center justify-between gap-2 pl-2 dar:flex-col dar:pl-0"><Link href="/" aria-label="BiSoru ana sayfa" className="flex shrink-0 items-center dar:mt-2 dar:h-[26px] dar:w-[26px] dar:overflow-hidden"><Logo /></Link><IconButton label={wide ? 'Kenar çubuğunu daralt' : 'Kenar çubuğunu genişlet'} aria-expanded={wide} onClick={flip} className="text-muted"><SidebarSimple size={20} /></IconButton></div>
        <nav aria-label="Ana menü"><ul className="grid gap-1">{NAV.map(([href, label, icon]) => <Item key={href} href={href} label={label} icon={icon} on={isOn(path, href)} />)}</ul></nav>
        {me && <nav aria-label="Hesabım"><p className="mb-1 px-3 text-sm text-muted dar:sr-only">Bana ait</p><ul className="grid gap-1">
          <Item href="/soru-atolyesi" label="Soru Atölyesi" icon={FilePlus} on={isOn(path, '/soru-atolyesi')} />
          <Item href="/yanlislar" label="Yanlış defterim" icon={BookBookmark} on={isOn(path, '/yanlislar')} badge={data?.dueMistakes} />
          <Item href={`/u/${me.username}`} label="Profilim" icon={UserCircle} on={path === `/u/${me.username}`} />
          <Item href="/gorevler" label="Görevler" icon={Target} on={isOn(path, '/gorevler')} />
          <Item href="/rozetler" label="Rozetler" icon={Medal} on={isOn(path, '/rozetler')} />
          <Item href="/liderlik" label="Liderlik tablosu" icon={Trophy} on={isOn(path, '/liderlik')} />
            <Item href="/ayarlar" label="Ayarlar" icon={GearSix} on={isOn(path, '/ayarlar')} />
          {(demoMode || hasRole(me.role, 'MODERATOR')) && <Item href="/yonetim" label="Yönetim paneli" icon={ShieldCheck} on={isOn(path, '/yonetim')} />}</ul></nav>}
        {recent.length > 0 && <section aria-label="Kaldığın yerden devam et" className="dar:hidden"><p className="mb-1 px-3 text-sm text-muted">Devam et</p><ul>{recent.map((r) => <li key={r.id}><Link href={`/coz/${r.id}`} className="group flex items-center gap-3 rounded-2xl p-2 pl-3 hover:bg-sunken"><Cover r={r} tiny /><span className="min-w-0"><span className="block truncate text-sm font-semibold group-hover:text-link">{r.title}</span><span className="block text-xs text-muted tabular-nums">Sayfa {r.lastPage}/{r.pageCount}</span></span></Link></li>)}</ul></section>}
        <div className="mt-auto">
          {today && <Link href="/istatistikler" title={`Bugün ${today.answered}/${today.goal} soru`} className="block rounded-2xl bg-surface p-4 shadow-lift dar:rounded-2xl dar:px-1 dar:py-2.5 dar:text-center"><span className="flex items-baseline justify-between gap-2 dar:block"><span><b className="figure text-2xl dar:text-lg">{today.answered}</b><span className="text-sm dar:block dar:text-xs"> / {today.goal}</span><span className="text-sm dar:sr-only"> soru</span></span><span className="text-sm dar:sr-only">{today.streak} gün seri</span></span><span aria-hidden className="mt-3 block h-1 overflow-hidden rounded-full bg-ink/10 dar:hidden"><span className="block h-full rounded-full bg-link transition-[width] duration-500" style={{ width: `${ratio * 100}%` }} /></span></Link>}
          {!me && !loading && <div className="grid gap-3 rounded-2xl bg-surface p-4 shadow-lift dar:hidden"><p className="leading-snug font-medium">Çizimlerin ve netlerin kaybolmasın.</p><LinkButton href="/kayit" small>Ücretsiz kayıt ol</LinkButton></div>}
        </div>
      </div>
    </aside>
  );
}
