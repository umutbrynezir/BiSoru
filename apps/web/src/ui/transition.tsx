/// <reference types="react/experimental" />
import { ViewTransition, type ReactNode } from 'react';

/** Sayfa değişirken içerik kısa bir geçişle gelir. Kenar çubuğu ve üst çubuk yerinde kalır. */
export const PageTransition = ({ id, children }: { id: string; children: ReactNode }) => <ViewTransition key={id} default="none" enter="sayfa" exit="sayfa">{children}</ViewTransition>;
/** Listedeki kitap, ayrıntı sayfasındaki büyük kapağa dönüşür. Aynı ekranda her id bir kez kullanılmalıdır. */
export const CoverTransition = ({ id, children }: { id: string; children: ReactNode }) => <ViewTransition name={`kapak-${id}`} share="kapak" default="none">{children}</ViewTransition>;
