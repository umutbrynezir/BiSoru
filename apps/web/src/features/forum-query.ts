import { FORUM_CATEGORIES } from '@bisoru/core';

/** Forum filtrelerinin adres çubuğundaki karşılığı. Sunucu ve tarayıcı aynı kuralları kullanır. */
export const statuses = { unanswered: 'Yanıtsız', solved: 'Çözüldü', unsolved: 'Çözüm bekliyor' };
export const scopes = { following: 'Takip ettiklerim', mine: 'Konularım' };
export type Filters = { category?: string; sort?: string; status?: string; scope?: string; q?: string; page?: string; image?: string };
export function normalize(params: URLSearchParams): Filters {
  const f: Filters = {};
  const category = params.get('category'), sort = params.get('sort'), q = params.get('q')?.trim();
  const status = params.get('status') || (sort === 'unsolved' ? sort : '');
  const scope = params.get('scope') || (sort === 'following' ? sort : '');
  const page = Number(params.get('page'));
  if (category && Object.hasOwn(FORUM_CATEGORIES, category)) f.category = category;
  if (sort === 'top' || sort === 'new') f.sort = sort;
  if (Object.hasOwn(statuses, status)) f.status = status;
  if (Object.hasOwn(scopes, scope)) f.scope = scope;
  if (params.get('image') === '1') f.image = '1';
  if (q) f.q = q.slice(0, 100);
  if (page > 1 && Number.isInteger(page) && page <= 1000000) f.page = String(page);
  return f;
}
export const threadsPath = (params: URLSearchParams) => `/forum/threads?${new URLSearchParams(normalize(params))}`;
