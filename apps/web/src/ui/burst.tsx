'use client';
import { motion } from 'motion/react';

const COLORS = ['#2563eb', '#8db4ff', '#10b981', '#c9d8f7'];
/** Doğru cevapta bir kez saçılan optik yuvarlaklar. */
export const Burst = () => (
  <span aria-hidden className="pointer-events-none absolute top-0 left-10 motion-reduce:hidden">{Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2, d = 70 + (i % 3) * 38;
    return <motion.span key={i} className="absolute size-3 rounded-full" style={{ background: COLORS[i % 4] }} initial={{ x: 0, y: 0, scale: 0 }} animate={{ x: Math.cos(a) * d * 1.5, y: Math.sin(a) * d, scale: [0, 1.2, 0] }} transition={{ duration: 0.9, ease: 'easeOut' }} />;
  })}</span>
);
