'use client';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { cx } from '@/ui';

const STEPS = [
  { title: 'Kâğıtta çözer gibi çöz', text: 'PDF’ini aç, üzerine yaz, optik formunu doldur. Çizimlerin, cevapların ve kaldığın sayfa kendiliğinden kaydedilir.', panel: '#0c1734' },
  { title: 'Netini hemen gör', text: 'Testi bitirince doğrun, yanlışın ve boşun ayrılır. Hangi konuda takıldığın ve hangi soruya ne kadar süre verdiğin önüne gelir.', panel: '#10322b' },
  { title: 'Yanlışların geri gelsin', text: 'Yanlış yaptığın soru deftere eklenir ve 3, 7, 14 gün arayla yeniden sorulur. Öğrendiğinde defterden çıkar.', panel: '#f1e9d6' },
  { title: 'Takıldığını sor', text: 'Soruyu PDF’ten kırp, foruma gönder. Gelen yanıt aynı sorunun yanında seni bekler.', panel: '#0c1734' },
];
type Dot = { cx: number; cy: number; r: number; fill: string; stroke: string };

/** Yuvarlatılmış dikdörtgenin çevresinde eşit aralıklı nokta. t: 0-1. */
function onBubble(t: number) {
  const x = 44, y = 68, w = 312, h = 208, r = 64, arc = (Math.PI / 2) * r, W = w - 2 * r, H = h - 2 * r;
  let d = t * 2 * (W + H + 2 * arc);
  const sides = [[x + r, y, 1, 0, W], [x + w, y + r, 0, 1, H], [x + w - r, y + h, -1, 0, W], [x, y + h - r, 0, -1, H]];
  const corners = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
  for (let i = 0; i < 4; i++) {
    const [sx, sy, dx, dy, len] = sides[i];
    if (d <= len) return { cx: sx + dx * d, cy: sy + dy * d };
    d -= len;
    if (d <= arc) { const [ox, oy, from] = corners[i], a = ((from + (d / arc) * 90) * Math.PI) / 180; return { cx: ox + r * Math.cos(a), cy: oy + r * Math.sin(a) }; }
    d -= arc;
  }
  return { cx: x + r, cy: y };
}

/** Sekiz soruluk örnek test: 5 doğru, 2 yanlış, 1 boş. */
const PICKED = [2, 0, 3, 1, 4, 2, -1, 0], WRONG = new Set([1, 4]);
const chosen = (i: number) => PICKED[Math.floor(i / 5)] === i % 5;
const REVIEW: Record<number, number> = { 3: 14, 10: 17, 24: 20 };

function dot(step: number, i: number): Dot {
  const row = Math.floor(i / 5), col = i % 5;
  if (step === 0) return { cx: 100 + col * 50, cy: 32 + row * 48, r: 18, fill: chosen(i) ? '#ffffff' : 'rgba(255,255,255,0)', stroke: chosen(i) ? '#ffffff' : 'rgba(255,255,255,0.55)' };
  if (step === 1) {
    const isBlank = i === 30, on = chosen(i) || isBlank, wrong = WRONG.has(row);
    const lane = isBlank ? 2 : wrong ? 1 : 0;
    const depth = isBlank ? 0 : PICKED.slice(0, row).filter((p, k) => p >= 0 && WRONG.has(k) === wrong).length;
    const color = isBlank ? '#a9cfc2' : wrong ? '#f08a80' : '#6fd3ac';
    return { cx: 100 + lane * 100, cy: 350 - depth * 47, r: on ? 21 : 0, fill: isBlank ? 'rgba(169,207,194,0)' : color, stroke: color };
  }
  if (step === 2) { const day = i + 1, r = REVIEW[day]; return { cx: 39 + (i % 8) * 46, cy: 110 + Math.floor(i / 8) * 52, r: r ?? 8, fill: r ? '#0c1734' : 'rgba(80,62,24,0.2)', stroke: 'rgba(58,42,0,0)' }; }
  if (i < 3) return { cx: 140 + i * 60, cy: 172, r: 17, fill: '#ffffff', stroke: '#ffffff' };
  // Konuşma balonunun çevresi: yuvarlatılmış dikdörtgen ve sol altta kuyruk.
  const k = i - 3;
  if (k >= 33) return { cx: 110 - (k - 33) * 7, cy: 292 + (k - 33) * 18, r: 8 - (k - 33) * 1.2, fill: '#8db4ff', stroke: '#8db4ff' };
  return { ...onBubble(k / 33), r: 8, fill: '#8db4ff', stroke: '#8db4ff' };
}

/** Aynı 40 nokta her adımda başka bir şeye dönüşür: optik form, sonuç, tekrar takvimi, forum balonu. */
export function Story() {
  const [step, setStep] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step)); }, { rootMargin: '-60% 0px -39% 0px' });
    for (const li of list.current!.children) io.observe(li);
    return () => io.disconnect();
  }, []);
  return (
    <section aria-label="BiSoru nasıl çalışır" className="grid lg:grid-cols-2 lg:gap-20">
      <div className="z-10 max-lg:sticky max-lg:top-18 max-lg:-mx-4 max-lg:bg-linear-to-b max-lg:from-bg max-lg:from-90% max-lg:to-transparent max-lg:px-4 max-lg:pb-6 sm:max-lg:-mx-6 sm:max-lg:px-6">
        <motion.div aria-hidden animate={{ backgroundColor: STEPS[step].panel }} initial={false} transition={{ duration: 0.5 }} className="flex items-center justify-center overflow-hidden rounded-[1.5rem] p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] max-lg:h-[42dvh] lg:sticky lg:top-24 lg:h-[calc(100dvh-8rem)] lg:max-h-[44rem] lg:rounded-[1.75rem]">
          <svg viewBox="0 0 400 400" className="h-full max-h-[34rem] w-full">
            {Array.from({ length: 40 }, (_, i) => <motion.circle key={i} initial={false} animate={dot(step, i)} strokeWidth={2.5} transition={{ type: 'spring', stiffness: 90, damping: 16, delay: (i % 10) * 0.018 }} />)}
            <motion.g initial={false} animate={{ opacity: step === 1 ? 1 : 0, y: step === 1 ? 0 : 12 }} transition={{ delay: step === 1 ? 0.35 : 0 }} fill="#e9f5f0" fontFamily="var(--font-display)"><text x="200" y="76" textAnchor="middle" fontSize="68" fontWeight="540" letterSpacing="-3">4,5 net</text><g fontSize="16" fontWeight="600" fontFamily="var(--font-sans)" textAnchor="middle"><text x="100" y="394">5 doğru</text><text x="200" y="394">2 yanlış</text><text x="300" y="394">1 boş</text></g></motion.g>
            <motion.g initial={false} animate={{ opacity: step === 2 ? 1 : 0, y: step === 2 ? 0 : 12 }} transition={{ delay: step === 2 ? 0.35 : 0 }} textAnchor="middle"><text x="200" y="60" fontSize="32" fontWeight="540" letterSpacing="-1" fill="#2f2510" fontFamily="var(--font-display)">3., 10. ve 24. gün</text>{[[131, 110, '3'], [85, 162, '10'], [361, 214, '24']].map(([x, y, t]) => <text key={t} x={x} y={Number(y) + 5} fontSize="15" fontWeight="600" fill="#f1e9d6">{t}</text>)}</motion.g>
          </svg>
        </motion.div>
      </div>
      <ol ref={list} className="max-lg:pb-[10dvh]">{STEPS.map((s, i) => (
        <li key={s.title} data-step={i} className={cx('flex min-h-[46dvh] flex-col justify-center lg:min-h-[78dvh] [&>h2]:transition-opacity [&>h2]:duration-300', step !== i && 'lg:[&>h2]:opacity-50')}><h2 className="text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.04] tracking-[-0.045em]">{s.title}</h2><p className="mt-5 max-w-[38ch] text-lg text-muted lg:text-xl">{s.text}</p></li>))}</ol>
    </section>
  );
}
