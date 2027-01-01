'use client';
import Link from 'next/link';
import { ArrowRight, Check } from '@phosphor-icons/react';
import { studyTime } from '@/lib/format';
import type { Home, Resource } from '@/lib/types';
import { cx, LinkButton } from '@/ui';
import { Cover, Fill } from './resource-bits';

interface Next { title: string; text: string; cta: string; href: string; cover?: Resource }
/** Öğrencinin durumuna bakıp tek bir öneri seçer: yarım test, bekleyen tekrar, günün sorusu, yeni test. */
function nextStep(d: Home): Next | null {
  const open = d.continuing.find((r) => r.activeAnswered !== null && r.questionCount > 0);
  if (open) return { title: open.title, text: open.activeAnswered ? `${open.questionCount} sorunun ${open.activeAnswered} tanesini işaretledin.` : 'Testi başlattın, henüz işaret koymadın.', cta: 'Teste dön', href: `/coz/${open.id}`, cover: open };
  if (d.dueMistakes) return { title: `${d.dueMistakes} yanlışın tekrar bekliyor`, text: 'Aralıklı tekrarın zamanı geldi. Kısa bir tur yeter.', cta: 'Tekrara başla', href: '/yanlislar?basla=1' };
  const reading = d.continuing[0];
  if (reading) return { title: reading.title, text: `${reading.pageCount} sayfanın ${reading.lastPage}. sayfasında kaldın.`, cta: 'Devam et', href: `/coz/${reading.id}`, cover: reading };
  const fresh = d.exams[0] ?? d.popular[0];
  return fresh ? { title: fresh.title, text: `${fresh.questionCount} soruluk kısa bir testle başla, netini hemen gör.`, cta: 'İlk testini çöz', href: `/coz/${fresh.id}`, cover: fresh } : null;
}

export function NextStep({ data }: { data: Home }) {
  const n = nextStep(data);
  if (!n) return null;
  return (
    <div className="rise flex flex-wrap items-center gap-5 rounded-[1.25rem] bg-white/[0.09] p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_24px_40px_-24px_rgb(2_8_30/0.8)] ring-1 ring-white/14 backdrop-blur-xl sm:p-5">
      {n.cover && <span className="rounded-[4px_12px_12px_4px] ring-1 ring-white/30"><Cover r={n.cover} small /></span>}
      <div className="min-w-0 flex-1 basis-48"><p className="font-display text-xl leading-snug font-medium tracking-[-0.02em]">{n.title}</p><p className="mt-1 text-[#c3d0ec]">{n.text}</p></div>
      <LinkButton href={n.href} className="btn-inci max-sm:w-full">{n.cta}<ArrowRight size={18} /></LinkButton>
    </div>
  );
}

/** Günün üç adımı. Hepsi gerçek kayıtlardan hesaplanır. */
export function DayPlan({ data }: { data: Home }) {
  const t = data.today;
  if (!t) return null;
  const left = Math.max(0, t.goal - t.answered);
  const steps = [
    { done: !data.dueMistakes, label: data.dueMistakes ? `${data.dueMistakes} tekrarı çöz` : 'Bekleyen tekrar yok', href: '/yanlislar?basla=1' },
    ...(data.daily ? [{ done: !!data.daily.result, label: data.daily.result ? 'Günün sorusunu çözdün' : 'Günün sorusunu çöz', href: '#gunun-sorusu' }] : []),
    { done: !left, label: left ? `${left} soru daha çöz` : 'Soru hedefini tamamladın', href: '/kutuphane' },
  ];
  const finished = steps.filter((s) => s.done).length;
  return (
    <section aria-labelledby="bugun" className="grid gap-5 rounded-[1.5rem] bg-surface p-6 shadow-lift sm:p-7">
      <div className="flex items-baseline justify-between gap-4"><h2 id="bugun">Bugün</h2><span className="text-sm text-muted">{finished === steps.length ? 'Hepsi tamam' : `${steps.length} adımın ${finished} tanesi tamam`}</span></div>
      <ul className="-mx-2 grid">{steps.map((s) => (
        <li key={s.label}>{s.done
          ? <span className="flex min-h-12 items-center gap-3 px-2 text-muted"><span className="pop flex size-6 shrink-0 items-center justify-center boncuk rounded-full text-white"><Check size={14} weight="bold" /></span>{s.label}</span>
          : <Link href={s.href} className="group flex min-h-12 items-center gap-3 rounded-xl px-2 font-medium hover:bg-sunken"><span aria-hidden className="size-6 shrink-0 rounded-full border-[1.5px] border-edge transition-colors group-hover:border-link" /><span className="flex-1">{s.label}</span><ArrowRight size={17} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" /></Link>}</li>))}</ul>
      <Link href="/istatistikler" className="grid gap-3 border-t border-line pt-5"><span className="flex items-baseline justify-between gap-4"><span><span className="figure text-4xl">{t.answered}</span><span className="text-muted"> / {t.goal} soru</span></span><span className={cx('text-sm', t.streak ? '' : 'text-muted')}>{studyTime(t.seconds)}, {t.streak ? `${t.streak} gün seri` : 'seri bugün başlayabilir'}</span></span><Fill value={t.answered} total={t.goal} label={`Günlük hedef: ${t.answered}/${t.goal}`} big /></Link>
    </section>
  );
}
