'use client';
import type { ReactNode } from 'react';
import { SWRConfig } from 'swr';

/** Sunucuda okunan yanıtları aynı adresi isteyen `useApi` çağrılarına ilk değer olarak verir. */
export function Seed({ data, children }: { data: Record<string, unknown>; children: ReactNode }) {
  return <SWRConfig value={(parent) => ({ ...parent, fallback: { ...parent?.fallback, ...data } })}>{children}</SWRConfig>;
}
