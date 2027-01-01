import { Lightning } from '@phosphor-icons/react';
import type { levelFor } from '@bisoru/core';
const fmt = (n: number) => n.toLocaleString('tr-TR');
export function LevelMeter({ value: v }: { value: ReturnType<typeof levelFor> }) {
  return (
    <div className="grid gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="font-display text-xl">Seviye {v.level}</strong>
        <span className="inline-flex items-center gap-1 font-bold text-amber-200">
          <Lightning weight="fill" />
          {fmt(v.xp)} XP
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Seviye ilerlemesi"
        aria-valuenow={v.progress}
        aria-valuemax={v.needed}
        className="h-2 overflow-hidden rounded-full bg-white/20"
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-orange-400 to-amber-200"
          style={{ width: (v.progress / v.needed) * 100 + '%' }}
        />
      </div>
      <p className="text-sm text-blue-100">
        {v.level + 1}. seviyeye {fmt(v.remaining)} XP kaldı
      </p>
    </div>
  );
}
