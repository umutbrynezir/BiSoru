'use client';
import { useEffect, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';
import { IconButton } from './index';

const EVENT = 'bisoru:hareket';
export const isPaused = () => document.documentElement.dataset.hareket === 'dur';
export function onMotion(run: () => void) {
  window.addEventListener(EVENT, run);
  return () => window.removeEventListener(EVENT, run);
}

/** Sürekli oynayan süslemeleri durdurur. Seçim tarayıcıda saklanır, bütün sayfalarda geçerlidir. */
export function MotionToggle({ className }: { className?: string }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => { const read = () => setPaused(isPaused()); read(); return onMotion(read); }, []);
  const flip = () => {
    const next = paused ? 'oynat' : 'dur';
    document.documentElement.dataset.hareket = next;
    try { localStorage.setItem('bisoru:hareket', next); } catch { /* özel pencere */ }
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <div className={`z-10 motion-reduce:hidden ${className ?? ''}`}>
      <IconButton label={paused ? 'Arka plan hareketini başlat' : 'Arka plan hareketini durdur'} onClick={flip} className="text-white/60 hover:bg-white/12 hover:text-white">
        {paused ? <Play size={16} weight="fill" /> : <Pause size={16} weight="fill" />}
      </IconButton>
    </div>
  );
}
