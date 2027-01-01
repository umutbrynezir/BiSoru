'use client';
import Link from 'next/link';
import { formatDuration } from '@bisoru/core';
import { useApi } from '@/lib/api';
import { AiButton } from './tutor';
import { date, num } from '@/lib/format';
import type { Result } from '@/lib/types';
import { cx, LinkButton, LoadError, Skeleton } from '@/ui';

const OUTCOME = { correct: ['Doğru', 'text-ok-ink'], wrong: ['Yanlış', 'text-bad-ink'], blank: ['Boş', 'text-muted'], unkeyed: ['Anahtar yok', 'text-muted'] } as const;
export function ResultPage({ id }: { id: string }) {
  const { data: r, error, mutate } = useApi<Result>(`/attempts/${id}`);
  if (error) return <LoadError error={error} retry={() => mutate()} />;
  if (!r) return <Skeleton kind="page" />;
  const slow = [...r.items].filter((i) => i.seconds > 0).sort((a, b) => b.seconds - a.seconds)[0];
  return (
    <div className="grid gap-10">
      <div><p className="text-muted">{date(r.finishedAt)}</p><h1>{r.resource.title}</h1></div>
      {r.scored ? <section aria-label="Sonuç" className="rise grid gap-8 rounded-[1.5rem] bg-surface p-6 shadow-lift sm:p-10 lg:grid-cols-[auto_1fr] lg:gap-16">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-6"><p><span className="figure block text-[clamp(5rem,12vw,8rem)] leading-[0.82]">{num(r.net)}</span><span className="mt-3 block text-lg font-semibold">net</span></p>
        {([['Doğru', r.correct], ['Yanlış', r.wrong], ['Boş', r.blank], ['Süre', formatDuration(r.elapsedSec)]] as const).map(([l, v]) => <p key={l}><span className="figure block text-3xl leading-tight">{v}</span><span className="text-muted">{l}</span></p>)}</div>
        <div className="content-center"><p className="mb-3 font-semibold">Optik formun</p><ol className="flex flex-wrap gap-1.5">{r.items.map((i) => { const c = cx('inline-flex size-9 items-center justify-center rounded-full text-sm font-bold tabular-nums pop', i.outcome === 'correct' ? 'bg-[#047857] text-white' : i.outcome === 'wrong' ? 'bg-[#b91c1c] text-white' : 'border-[1.5px] border-edge text-muted'); const t = `Soru ${i.number}: ${OUTCOME[i.outcome][0]}`; return <li key={i.number}>{i.page ? <Link href={`/coz/${r.resource.id}?sayfa=${i.page}`} title={t} aria-label={t} className={c} style={{ animationDelay: `${Math.min(i.number * 35, 1400)}ms` }}>{i.number}</Link> : <span title={t} className={c}>{i.number}</span>}</li>; })}</ol><p className="mt-3 text-sm text-muted">Yeşil doğru, kırmızı yanlış, içi boş olan boş. Dokununca soru açılır.</p></div>
      </section> : <section className="grid justify-items-start gap-3 rounded-[1.5rem] bg-surface p-6 shadow-lift sm:p-8"><h2>Cevap anahtarı yok</h2><p className="text-muted">{r.items.filter((i) => i.choice).length} soruyu {formatDuration(r.elapsedSec)} sürede işaretledin. {r.resource.mine ? 'Anahtarı eklediğinde netin burada hesaplanır.' : ''}</p>{r.resource.mine && <LinkButton href={`/kaynak/${r.resource.id}`}>Cevap anahtarı ekle</LinkButton>}</section>}
      <div className="flex flex-wrap gap-2">
        {r.scored && <AiButton label="AI ile denememi analiz et" tasks={['coach', 'plan', 'quiz']} context={`${r.net} net, ${r.correct} doğru, ${r.wrong} yanlış, ${r.blank} boş. Süre ${r.elapsedSec} saniye.\n` + r.items.filter(i => i.outcome !== 'correct').map(i => `${i.number} · ${i.topic ?? i.subject} · ${OUTCOME[i.outcome][0]} · ${i.seconds} sn`).join('\n')} />}
        {r.scored && r.wrong + r.blank > 0 && <LinkButton href="/yanlislar">Yanlış defterine git</LinkButton>}<LinkButton href={`/coz/${r.resource.id}`} variant="secondary">PDF’i aç</LinkButton></div>
      {r.scored && r.subjects.length + r.topics.length > 1 && <section><h2 className="mb-3">Ders ve konu dağılımı</h2><Table head={['Ders veya konu', 'Doğru', 'Yanlış', 'Boş', 'Net']} rows={r.subjects.flatMap((s) => [{ bold: true, cells: [s.name, s.correct, s.wrong, s.blank, num(s.net)] }, ...r.topics.filter((t) => t.subject === s.name).map((t) => ({ cells: [t.name, t.correct, t.wrong, t.blank, num(t.net)] }))])} /></section>}
      {r.items.some(i=>i.explanation) && <section className="rounded-3xl border border-line bg-surface p-5"><h2 className="mb-3">Açıklamalı çözümler</h2>{r.items.filter(i=>i.explanation).map(i=><details key={i.number} className="border-t border-line py-3"><summary className="font-semibold">{i.number}. soru · {i.answer}</summary><p className="mt-2 whitespace-pre-wrap">{i.explanation}</p></details>)}</section>}
      <section><h2>Sorular</h2>{slow && <p className="mb-3 text-muted">En çok süre {slow.number}. soruya gitti: {formatDuration(slow.seconds)}.</p>}
        <Table head={['Soru', 'Cevabın', 'Doğru cevap', 'Sonuç', 'Süre', 'BiSoru AI']} rows={r.items.map((i) => ({ href: i.page ? `/coz/${r.resource.id}?sayfa=${i.page}` : undefined, cells: [`${i.number}${i.topic ? `, ${i.topic}` : ''}`, i.choice ?? '', i.answer ?? '', <span key="o" className={cx('font-semibold', OUTCOME[i.outcome][1])}>{OUTCOME[i.outcome][0]}{i.flagged && ' (emin değildin)'}</span>, i.seconds ? formatDuration(i.seconds) : '',
        i.outcome !== 'correct' && <AiButton key="ai" label="AI ile çöz" pdf={{ resourceId: r.resource.id, page: i.page, number: i.number }} answer={i.answer}
          context={`${i.subject} · ${i.topic ?? 'Soru'} · ${i.number}. soru · ${i.choice ? 'İşaretlediğim seçenek ' + i.choice : 'Boş bıraktım'}`} />] }))} /></section>
    </div>
  );
}
export function Table({ head, rows }: { head: string[]; rows: { cells: React.ReactNode[]; bold?: boolean; href?: string }[] }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[30rem] text-left tabular-nums"><thead><tr>{head.map((h, i) => <th key={h} scope="col" className={cx('border-b border-edge/60 py-2 pr-4 text-sm font-semibold text-muted', i === 0 && 'w-2/5')}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line last:border-0">{r.cells.map((c, k) => <td key={k} className={cx('py-2.5 pr-4', r.bold && 'font-semibold', !r.bold && k === 0 && !r.href && 'pl-4')}>{k === 0 && r.href ? <a href={r.href} className="font-medium hover:text-link hover:underline">{c}</a> : c}</td>)}</tr>)}</tbody></table></div>;
}
