'use client';
import { useMe } from '@/lib/api';
import { Skeleton } from '@/ui';
import { Dashboard } from './home';
import { Landing } from './landing';

export function HomeSwitch({ hint }: { hint: boolean }) {
  const { me, loading } = useMe();
  if (me) return <Dashboard />;
  return loading && hint ? <Skeleton kind="page" /> : <Landing />;
}
