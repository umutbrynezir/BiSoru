'use client';
import { useRef, type ReactNode } from 'react';
import { MotionToggle } from './motion-toggle';

/** Sayfa başlığı: saten zemin ve çerçeveden taşan üç boyutlu nesne. Görseller scripts/gorsel ile üretilir. */
export function Banner({ title, text, art, children }: { title: string; text?: ReactNode; art: 'kutuphane' | 'coz' | 'istatistik' | 'yanlislar' | 'asistan'; children?: ReactNode }) {
  const img = useRef<HTMLImageElement>(null);
  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || !img.current) return;
    const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    img.current.style.transform = `perspective(900px) translate3d(${x * 16}px, ${y * 10}px, 0) rotateY(${x * 9}deg) rotateX(${-y * 7}deg)`;
  };
  return (
    <header onPointerMove={tilt} onPointerLeave={() => { if (img.current) img.current.style.transform = ''; }} className="relative mt-4 sm:mt-7">
      <div className="absolute inset-0"><div className="night h-full rounded-[1.75rem]" /></div>
      <div className="cam relative flex min-h-52 flex-col justify-center gap-5 p-6 sm:min-h-60 sm:p-10 md:pr-[46%]">
        <div className="max-sm:pr-28"><h1 className="parlak sm:!text-[clamp(2.4rem,4.4vw,3.4rem)]">{title}</h1>{text && <p className="mt-2 max-w-[46ch] text-[#c9d6f2] sm:text-lg">{text}</p>}</div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
      <MotionToggle className="absolute right-3 bottom-3" />
      <div aria-hidden className="suzul pointer-events-none absolute -top-3 -right-3 w-40 sm:-top-9 sm:right-2 sm:w-72 md:-top-14 md:right-6 md:w-[26rem]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} src={`/gorsel/${art}.webp`} alt="" width={1120} height={900} fetchPriority="high" className="h-auto w-full transition-transform duration-500 ease-out [filter:drop-shadow(0_26px_24px_rgb(2_8_30/0.5))]" />
      </div>
    </header>
  );
}
