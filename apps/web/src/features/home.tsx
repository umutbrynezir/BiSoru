'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle, MagnifyingGlass, Megaphone, Sparkle } from '@phosphor-icons/react';
import { CHOICES, dayKey, EXAM_DATES, FORUM_CATEGORIES, OFFICIAL_LINKS, type Choice } from '@bisoru/core';
import { api, mutate, useApi, useMe } from '@/lib/api';
import { ago, date } from '@/lib/format';
import type { DailyResult, Home as HomeData } from '@/lib/types';
import { Bubble, cx, Empty, LinkButton, LoadError, Skeleton, toastError } from '@/ui';
import { Burst } from '@/ui/burst';
import { MotionToggle } from '@/ui/motion-toggle';
import { Satin } from '@/ui/satin';
import { ContinueCard, Shelf, TONE } from './resource-bits';
import { AiButton } from './tutor';
import { MissionPreview } from './missions';
import { DayPlan, NextStep } from './today';
import { UploadZone } from './upload';

/** Giriş yapan öğrencinin çalışma ekranı. Ziyaretçi `Landing` görür. */
export function Dashboard() {
  const { data, error } = useApi<HomeData>('/home');
  const { me } = useMe();
  return (
    <div className="grid gap-14 md:gap-20">
      <div className="grid gap-5">
        {data?.announcement && <p className="flex items-center gap-3 rounded-full bg-tint px-5 py-3 font-medium"><Megaphone size={20} className="shrink-0 text-link" />{data.announcement}</p>}
        <section className="rise night grid items-center gap-10 rounded-[1.75rem] p-6 sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:p-14">
          <Satin /><MotionToggle className="!absolute top-3 right-3 pointer-coarse:hidden" />
          <div className="grid gap-6">
            <h1 className="parlak text-[clamp(2.6rem,6.4vw,4.5rem)] leading-[1] tracking-[-0.05em]">{me && data?.today ? <>Merhaba {me.name.split(' ')[0]}</> : 'Her şey BiSoru ile başlar.'}</h1>
            <p className="max-w-[40ch] text-lg text-[#eaf1ff]">{me && data?.today ? (data.today.answered >= data.today.goal ? 'Bugünün hedefini tamamladın. Buradan sonrası fazladan.' : `Bugünün hedefine ${data.today.goal - data.today.answered} soru kaldı.`) : 'Test kitabının PDF’ini aç, üzerinde çöz, netini gör. Ücretsiz.'}</p>
            {data ? <NextStep data={data} /> : !error && <div aria-hidden className="h-28 rounded-[1.25rem] bg-white/[0.07] ring-1 ring-white/12" />}
          </div>
          <Countdown exam={me?.examType ?? 'TYT'} />
        </section>
        <div className="grid items-center gap-3 md:grid-cols-[1fr_auto]"><UploadZone compact /><Link href="/soru-atolyesi" className="group flex min-h-16 items-center gap-4 rounded-3xl bg-surface p-4 pr-6 shadow-lift transition-transform duration-200 hover:-translate-y-0.5 md:h-full"><span className="flex size-11 items-center justify-center rounded-2xl bg-tint text-link"><Sparkle size={22} weight="fill" /></span><span><b className="font-semibold">PDF’in yok mu?</b><span className="block text-sm text-muted">Yapay zekâ konuna göre test hazırlasın</span></span><ArrowUpRight size={18} className="ml-auto shrink-0 text-muted" /></Link></div>
        <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
          {data?.daily ? <Daily key={data.daily.id} daily={data.daily} /> : !error && <Skeleton rows={4} />}
          <div className="flex flex-col gap-5">{data && <DayPlan data={data} />}{me&&<MissionPreview/>}<Finder /></div>
        </div>
      </div>
      {error && <LoadError error={error} retry={() => mutate('/home')} />}
      {!!data?.continuing.length && <section><h2 className="mb-5">Kaldığın yerden devam et</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.continuing.slice(0, 3).map((r) => <ContinueCard key={r.id} r={r} />)}</div></section>}
      {data && <>
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-10">
          <section><Head title="Güncel denemeler" href="/kutuphane?kind=BRANS_DENEMESI" />{data.exams.length ? <Shelf items={data.exams.slice(0, 3)} /> : <Empty title="Henüz deneme yok" />}</section>
          <section><Head title="Popüler soru bankaları" href="/kutuphane" />{data.popular.length ? <Shelf items={data.popular.slice(0, 3)} /> : <Empty title="Henüz kaynak yok" />}</section>
        </div>
        <div className="grid gap-14 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
          <section><Head title="Forumda son konuşulanlar" href="/forum" />
            {data.threads.length ? <ul className="-mx-4">{data.threads.map((t) => <li key={t.id}><Link href={`/forum/${t.id}`} className="block rounded-2xl px-4 py-3.5 hover:bg-sunken"><span className="text-lg leading-snug font-semibold">{t.title}</span><span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-muted"><span>{FORUM_CATEGORIES[t.category as 'fen']}</span><span>{t.replies} yanıt</span><span>{ago(t.lastActivityAt)}</span>{t.solved && <span className="inline-flex items-center gap-1 font-semibold text-ok-ink"><CheckCircle size={16} weight="fill" />Çözüldü</span>}</span></Link></li>)}</ul>
              : <Empty title="Forumda henüz konu yok"><p>Takıldığın soruyu sor, ilk konuyu sen aç.</p><LinkButton href="/forum/yeni">Konu aç</LinkButton></Empty>}
          </section>
          <section><h2 className="mb-5 flex min-h-9 items-center">Resmî kaynaklar</h2><ul className="-mx-4">{OFFICIAL_LINKS.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer" className="flex items-start justify-between gap-4 rounded-2xl px-4 py-3 hover:bg-sunken"><span><span className="leading-snug font-semibold">{l.title}</span><span className="block text-sm text-muted">{l.org} sitesinde açılır</span></span><ArrowUpRight size={18} className="mt-1 shrink-0 text-muted" /></a></li>)}</ul></section>
        </div>
      </>}
    </div>
  );
}
const Head = ({ title, href }: { title: string; href: string }) => <div className="mb-5 flex items-center justify-between gap-4"><h2>{title}</h2><LinkButton href={href} variant="ghost" small className="-mr-3 text-link">Tümü</LinkButton></div>;

const QUICK = ['Matematik', 'Türkçe', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Geometri'];
export function Finder() {
  const router = useRouter();
  const [q, setQ] = useState('');
  return (
    <section aria-label="Kaynak ara" className="flex flex-1 flex-col gap-5 rounded-[1.5rem] bg-surface shadow-lift p-6 sm:p-7"><h2>Ne çalışacaksın?</h2>
      <form role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/kutuphane?q=${encodeURIComponent(q.trim())}`); }}><label className="relative block"><span className="sr-only">Ders, konu veya kaynak ara</span><MagnifyingGlass size={20} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search" placeholder="Ders, konu veya kaynak ara" className="min-h-13 w-full rounded-full bg-sunken pr-4 pl-12" /></label></form>
      <div className="grid flex-1 grid-cols-2 gap-2">{QUICK.map((s) => <Link key={s} href={`/kutuphane?subject=${encodeURIComponent(s)}`} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium ring-1 ring-ink/8 hover:ring-ink/25"><span aria-hidden className={cx('h-5 w-3.5 rounded-[2px_4px_4px_2px]', TONE[s])} />{s}</Link>)}</div>
    </section>
  );
}

export function Daily({ daily }: { daily: NonNullable<HomeData['daily']> }) {
  const [result, setResult] = useState<DailyResult | null>(daily.result);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (daily.result) setResult(daily.result); }, [daily.result]);
  const pick = (choice: Choice) => { setBusy(true); api<DailyResult>('POST', '/daily', { choice }).then((result) => { setResult(result); void mutate('/home'); }).catch(toastError).finally(() => setBusy(false)); };
  return (
    <section aria-labelledby="gunun-sorusu" className="flex scroll-mt-24 overflow-hidden rounded-[1.5rem] bg-surface shadow-lift">
      <div className="timing my-8 ml-5 shrink-0 max-sm:hidden" aria-hidden />
      <div className="min-w-0 flex-1 p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-muted"><h2 id="gunun-sorusu" className="scroll-mt-28 text-ink">Günün sorusu</h2><span className="text-sm">{daily.subject}, {daily.topic}</span></div>
        <p className="mt-5 max-w-[34ch] text-xl leading-snug font-medium sm:text-2xl">{daily.body}</p>
        <ol className="mt-6 grid gap-1.5">{daily.options.map((o, i) => {
          const c = CHOICES[i], tone = result ? (c === result.answer ? 'ok' : c === result.choice ? 'bad' : undefined) : undefined;
          return <li key={c}><label className={cx('flex min-h-12 items-center gap-3 rounded-full py-1 pr-5 pl-1.5 text-lg', tone === 'ok' ? 'bg-ok/12' : tone === 'bad' ? 'bg-bad/10' : !result && 'cursor-pointer hover:bg-sunken')}><Bubble letter={c} size={38} filled={!!tone} tone={tone} disabled={busy || !!result} onClick={() => pick(c)} aria-label={`${c}: ${o}`} /><span>{o}</span></label></li>;
        })}</ol>
        <div aria-live="polite" className="relative">{result?.correct && <Burst />}{result && <p className="rise mt-5 max-w-prose"><b className={cx('font-semibold', result.correct ? 'text-ok-ink' : 'text-bad-ink')}>{result.correct ? 'Doğru.' : `Yanlış, doğru cevap ${result.answer}.`}</b> {result.explanation}</p>}</div>
        {result && <div className="mt-4"><AiButton context={daily.body + '\n' + daily.options.map((v, i) => CHOICES[i] + ') ' + v).join(' ') + '\nSeçimim ' + result.choice} answer={result.answer} /></div>}
      </div>
    </section>
  );
}

/** Her nokta sınava kalan bir gündür. Sütunlar haftadır, inci olan bugün, altın olan sınav günüdür. */
function Countdown({ exam }: { exam: string }) {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => { const read = () => setToday(dayKey()); read(); const t = setInterval(read, 60_000); return () => clearInterval(t); }, []);
  const target = EXAM_DATES.find((e) => e.id === exam) ?? EXAM_DATES[0];
  if (!today) return <div className="min-h-72" />;
  const days = Math.max(0, Math.round((Date.parse(target.at.slice(0, 10)) - Date.parse(today)) / 864e5));
  const lead = (new Date(today).getUTCDay() + 6) % 7, weeks = Math.ceil((lead + days + 1) / 7);
  return (
    <div role="img" aria-label={`${target.name} sınavına ${days} gün kaldı, ${date(target.at)}`} className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><p className="whitespace-nowrap"><span className="parlak figure block text-[clamp(4rem,9vw,6.5rem)] leading-[0.95]">{days}<span className="ml-[0.3em] text-[0.36em]">gün</span></span></p><p className="whitespace-nowrap text-[#eaf1ff] sm:text-right"><b className="block text-lg font-semibold text-white">{target.name}</b>{date(target.at)}</p></div>
      <div className="grid grid-flow-col gap-[clamp(2px,0.6vw,5px)]" style={{ gridTemplateRows: 'repeat(7, auto)', gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`, maxWidth: weeks * 26 }}>
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days + 1 }, (_, i) => <span key={i} className={cx('aspect-square rounded-full', i === 0 ? 'boncuk-inci' : i === days ? 'boncuk-altin' : 'boncuk-cam')} />)}
      </div>
    </div>
  );
}
