'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowUpRight, CheckCircle, Plus } from '@phosphor-icons/react';
import { dayKey, EXAM_DATES, FORUM_CATEGORIES, OFFICIAL_LINKS, shiftDay } from '@bisoru/core';
import { mutate, useApi } from '@/lib/api';
import { FAQ, INTRO } from '@/lib/about';
import { ago, date, num } from '@/lib/format';
import type { Home as HomeData, Resource } from '@/lib/types';
import { cx, LinkButton, LoadError, Skeleton } from '@/ui';
import { MotionToggle } from '@/ui/motion-toggle';
import { Satin } from '@/ui/satin';
import { Daily, Finder } from './home';
import { DemoSheet } from './landing-demo';
import { Story } from './landing-story';
import { BookCard } from './resource-bits';
import { UploadZone } from './upload';

const FREE = ['PDF çözme', 'Dijital optik form', 'Net hesabı', 'Yanlış defteri', 'Forum', 'İstatistikler'];

export function Landing() {
  const { data, error } = useApi<HomeData>('/home');
  const shelf = data ? [...data.exams, ...data.popular].slice(0, 5) : [];
  return (
    <div className="grid gap-28 md:gap-44">
      <div className="grid gap-5">
        {data?.announcement && <p className="rounded-full bg-surface px-5 py-3 shadow-lift font-medium">{data.announcement}</p>}
        <section className="night grid items-center gap-12 rounded-[1.75rem] px-5 py-12 sm:p-12 xl:min-h-[44rem] xl:grid-cols-[1.05fr_1fr] xl:gap-14 xl:p-16">
          <Satin emboss={1} /><MotionToggle className="!absolute top-3 right-3 pointer-coarse:hidden" />
          <div className="grid max-w-2xl gap-7">
            <h1 className="parlak text-[clamp(3rem,6.6vw,5.75rem)] leading-[1.07] font-[520] tracking-[-0.048em]">Her şey <span className="marker">BiSoru</span> ile başlar.</h1>
            <p className="max-w-[36ch] text-xl leading-relaxed text-[#c3d0ec]">Test kitabının PDF’ini aç, üzerinde çöz, netini gör. Ücretsiz.</p>
            <div className="cam"><UploadZone /></div>
            <p className="flex flex-wrap items-center gap-x-2 text-[#c3d0ec]">PDF’in yok mu? <Link href="/kutuphane" className="font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">Hazır bir test seç</Link></p>
          </div>
          <DemoSheet />
        </section>
        <Pace />
      </div>

      <Story />

      {error && <LoadError error={error} retry={() => mutate('/home')} />}
      {!data && !error && <Skeleton />}
      {shelf.length > 0 && <Fan items={shelf} />}

      <section className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">{data?.daily && <Daily key={data.daily.id} daily={data.daily} />}<div className="flex flex-col"><Finder /></div></section>

      <section className="grid items-end gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="grid gap-5 self-start lg:sticky lg:top-28"><h2 className="text-[clamp(2.2rem,4.6vw,3.75rem)] leading-[1.04] tracking-[-0.045em]">Temel özelliklerin hepsi ücretsiz.</h2><p className="max-w-[36ch] text-lg text-muted">Kitap pahalı diye kimse geride kalmasın. Kart bilgisi istemiyoruz, deneme süresi yok.</p></div>
        <ul className="border-t border-ink/15">{FREE.map((f) => <li key={f} className="group flex items-center justify-between border-b border-ink/15 py-5 font-display text-[clamp(1.4rem,2.6vw,2rem)] font-medium tracking-[-0.03em]">{f}<span aria-hidden className="flex size-7 items-center justify-center rounded-full border-[1.5px] border-ink/30 transition-colors duration-300 group-hover:border-link"><span className="size-4 scale-0 rounded-full bg-primary transition-transform duration-300 ease-out group-hover:scale-100" /></span></li>)}</ul>
      </section>

      {data && <section className="grid gap-14 lg:grid-cols-2 lg:gap-16">
        <div className="rounded-[1.5rem] bg-surface p-6 shadow-lift sm:p-9"><div className="mb-4 flex items-center justify-between gap-4"><h2>Forumda son konuşulanlar</h2></div>
          {data.threads.length ? <ul className="-mx-3">{data.threads.map((t) => <li key={t.id}><Link href={`/forum/${t.id}`} className="block rounded-2xl px-3 py-3 hover:bg-sunken"><span className="text-lg leading-snug font-semibold">{t.title}</span><span className="flex flex-wrap gap-x-3 text-sm"><span>{FORUM_CATEGORIES[t.category as 'fen']}</span><span>{t.replies} yanıt</span><span suppressHydrationWarning>{ago(t.lastActivityAt)}</span>{t.solved && <span className="inline-flex items-center gap-1 font-semibold"><CheckCircle size={16} weight="fill" />Çözüldü</span>}</span></Link></li>)}</ul> : <p className="mb-6 max-w-[34ch] text-muted">Henüz konu yok. Takıldığın soruyla ilk konuyu sen açabilirsin.</p>}
          <LinkButton href="/forum" className="mt-4">Foruma git</LinkButton></div>
        <div className="py-2 lg:py-9"><h2 className="mb-4">Resmî kaynaklar</h2><ul className="-mx-3">{OFFICIAL_LINKS.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer" className="group flex items-start justify-between gap-4 rounded-2xl px-3 py-3 hover:bg-sunken"><span><span className="font-semibold">{l.title}</span><span className="block text-sm text-muted">{l.org} sitesinde açılır</span></span><ArrowUpRight size={20} className="mt-1 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></a></li>)}</ul></div>
      </section>}

      <section className="grid items-start gap-8 rounded-[1.75rem] bg-surface p-6 shadow-lift sm:p-10 lg:grid-cols-[1fr_1.35fr] lg:gap-16 lg:p-14">
        <div className="grid gap-5"><h2 className="text-[clamp(2.2rem,4.6vw,3.75rem)] leading-[1.04] tracking-[-0.045em]">BiSoru nedir?</h2><p className="max-w-[42ch] text-lg text-muted">{INTRO}</p></div>
        <div>{FAQ.map(([q, a]) => <details key={q} className="group border-b border-line last:border-0"><summary className="flex min-h-16 list-none items-center justify-between gap-5 py-4 hover:text-link [&::-webkit-details-marker]:hidden"><h3 className="text-xl font-medium tracking-[-0.02em]">{q}</h3><Plus aria-hidden size={22} className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-45" /></summary><p className="max-w-[62ch] pr-8 pb-6 text-lg text-muted">{a}</p></details>)}</div>
      </section>

      <section className="night grid justify-items-center gap-9 rounded-[1.75rem] px-6 py-20 text-center sm:py-32"><Satin emboss={0.8} /><h2 className="max-w-[12ch] text-[clamp(2.6rem,7vw,5.5rem)] leading-[1.05] font-[520] tracking-[-0.048em]">İlk soruyu bugün çöz.</h2><div className="flex flex-wrap justify-center gap-3"><LinkButton href="/kayit" className="min-h-13 btn-inci px-7 text-lg">Ücretsiz kayıt ol</LinkButton><LinkButton href="/kutuphane" variant="ghost" className="min-h-13 px-7 text-lg !text-white hover:!bg-white/10">Testlere bak</LinkButton></div></section>
    </div>
  );
}

/** Sınava kalan her gün bir nokta. Sürgü, günlük tempoya göre sınava kadar kaç soru çözüleceğini hesaplar. */
function Pace() {
  const exam = EXAM_DATES[0];
  const [today, setToday] = useState<string | null>(null);
  const [perDay, setPerDay] = useState(40);
  const [on, setOn] = useState<number | null>(null);
  useEffect(() => setToday(dayKey()), []);
  const days = today ? Math.max(0, Math.round((Date.parse(exam.at.slice(0, 10)) - Date.parse(today)) / 864e5)) : 0;
  const shown = on ?? days;
  return (
    <section aria-label="Sınava kalan süre" className="grid min-h-72 gap-8 rounded-[1.75rem] bg-surface p-6 shadow-lift sm:p-10 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-16 lg:p-14">
      {today && <>
        <div className="grid gap-6 lg:w-80"><div><p className="font-semibold">{exam.name} sınavına</p><p className="figure text-[clamp(5rem,13vw,8.5rem)] leading-[0.85]">{days}<span className="ml-[0.2em] text-[0.34em]">gün</span></p></div>
          <div><label className="block font-semibold" htmlFor="tempo">Günde <span className="tabular-nums">{perDay}</span> soru çözersen</label><input id="tempo" type="range" min={10} max={200} step={5} value={perDay} onChange={(e) => setPerDay(Number(e.target.value))} className="tempo my-2 w-full cursor-pointer" style={{ '--v': `${((perDay - 10) / 190) * 100}%` } as CSSProperties} /><p className="text-lg">sınava kadar <b className="figure text-3xl">{num(days * perDay)}</b> soru eder.</p></div></div>
        <div className="grid gap-3"><div role="img" aria-label={`${date(exam.at)} gününe kadar ${days} gün`} onPointerLeave={() => setOn(null)} className="flex flex-wrap gap-[clamp(3px,0.7vw,7px)]">{Array.from({ length: days + 1 }, (_, i) => <span key={i} onPointerEnter={() => setOn(i)} style={{ animationDelay: `${i * 5}ms` }} className={cx('pop size-[clamp(11px,2.1vw,22px)] rounded-full transition-[background-color,scale] duration-300', i === days ? 'boncuk-altin' : i <= shown && on !== null ? 'boncuk' : 'yuva')} />)}</div>
          <p className="min-h-6 text-sm font-medium">{on === null ? `Altın nokta ${date(exam.at)}.` : `${date(shiftDay(today, on))}: o güne kadar ${num(on * perDay)} soru.`}</p></div>
      </>}
    </section>
  );
}

function Fan({ items }: { items: Resource[] }) {
  return (
    <section className="grid gap-10"><div className="flex flex-wrap items-end justify-between gap-5"><h2 className="max-w-[13ch] text-[clamp(2.2rem,4.6vw,3.75rem)] leading-[1.04] tracking-[-0.045em]">PDF’in yoksa bunlarla başla</h2><LinkButton href="/kutuphane" variant="secondary">Bütün kütüphane</LinkButton></div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:flex sm:justify-center sm:gap-8 lg:gap-14">{items.map((r, i) => { const tilt = (i - (items.length - 1) / 2) * 2.5; return <motion.div key={r.id} initial={{ rotate: 0, y: 40 }} whileInView={{ rotate: tilt, y: Math.abs(tilt) * 2.2 }} whileHover={{ rotate: 0, y: -10 }} viewport={{ once: true, margin: '-80px' }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} className="w-full sm:max-w-60 sm:flex-1"><BookCard r={r} /></motion.div>; })}</div></section>
  );
}
