'use client';
import Link from 'next/link';
import { ArrowUpRight, BookBookmark, ChartLineUp } from '@phosphor-icons/react';
import { useApi, useMe } from '@/lib/api';
import type { Stats } from '@/lib/types';
import { Banner } from '@/ui/banner';
import { AiButton, Tutor } from './index';

export function progress(s: Stats) {
  return [
    `Günlük hedef ${s.goal} soru. Bugün ${s.today.answered} soru, ${Math.round(s.today.seconds / 60)} dakika. Tekrar zamanı gelen ${s.mistakes.due} soru.`,
    ...s.weakTopics.map(t => `${t.subject} · ${t.name} · ${t.correct} doğru, ${t.wrong} yanlış, ${t.blank} boş`),
    ...s.finished.filter(t => t.scored).slice(0, 5).map(t => `${t.exam} ${t.subject} · ${t.net} net · ${Math.round(t.elapsedSec / 60)} dakika`),
  ].join('\n');
}

export function Assistant() {
  const { me } = useMe();
  const { data } = useApi<Stats>(me ? '/stats' : null);
  return <div className="mx-auto grid max-w-6xl gap-6">
    <Banner art="asistan" title="BiSoru AI" text="Takıldığın adımı sor, ardından benzer bir soruyla kendini dene." />
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_18rem]">
      <section className="rounded-[1.6rem] bg-surface p-4 shadow-lift sm:p-7">
        <h2 className="mb-5 font-semibold">Bugün ne çalışalım?</h2>
        <Tutor hub tasks={['solve', 'explain', 'quiz', 'plan', 'cards', 'summary']} />
      </section>
      <aside className="grid gap-4">
        <div className="grid justify-items-start gap-3 rounded-3xl bg-surface p-6 shadow-lift">
          <BookBookmark size={29} weight="duotone" className="text-link" />
          <h2 className="text-lg font-semibold">Yanlış defterin</h2>
          <p className="text-sm text-muted">{data?.mistakes.due ? `Bugün ${data.mistakes.due} soru tekrar bekliyor.` : 'Bitirdiğin testteki bir soruyu seç, hatanı adım adım incele.'}</p>
          <Link className="inline-flex items-center gap-2 text-sm font-semibold text-link" href="/yanlislar">Sorulara git<ArrowUpRight /></Link>
        </div>
        <div className="grid justify-items-start gap-3 rounded-3xl bg-surface p-6 shadow-lift">
          <ChartLineUp size={29} weight="duotone" className="text-violet-500" />
          <h2 className="text-lg font-semibold">Çalışma koçu</h2>
          <p className="text-sm text-muted">Netlerini ve eksik konularını kullanarak haftalık program hazırla.</p>
          {data ? <AiButton label="Planımı hazırla" tasks={['plan', 'coach']} context={progress(data)} /> : <Link href="/istatistikler" className="text-sm font-semibold text-link">İstatistiklere git</Link>}
        </div>
      </aside>
    </div>
  </div>;
}
