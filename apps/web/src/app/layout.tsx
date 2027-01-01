import '@fontsource-variable/gabarito/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import '@fontsource-variable/mona-sans/wdth.css';
import 'katex/dist/katex.min.css';
import './globals.css';
import { Celebration } from '@/features/celebration';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { site } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(site()),
  title: { default: 'BiSoru: PDF üzerinde soru çöz', template: '%s | BiSoru' },
  description: 'PDF test kitaplarını üzerinde çöz, optik formunu doldur, netini gör. YKS öğrencileri için ücretsiz.',
  openGraph: { siteName: 'BiSoru', locale: 'tr_TR', type: 'website' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f8fafc' }, { media: '(prefers-color-scheme: dark)', color: '#0a0f1b' }] };
// İlk boyamadan önce çalışır, tema geçişinde ekran parlamaz.
const theme = `try{var t=localStorage.getItem('bisoru:tema')}catch(e){}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');try{var m=localStorage.getItem('bisoru:menu')}catch(e){}document.documentElement.dataset.menu=m||(innerWidth<1280?'dar':'genis');try{var h=localStorage.getItem('bisoru:hareket');if(h)document.documentElement.dataset.hareket=h}catch(e){}`;
export default function Root({ children }: { children: ReactNode }) {
  return <html lang="tr" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }} /></head><body>{children}<Celebration /></body></html>;
}
