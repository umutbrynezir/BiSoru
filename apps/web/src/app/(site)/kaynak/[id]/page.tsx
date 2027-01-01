import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RESOURCE_KINDS } from '@bisoru/core';
import { ResourcePage } from '@/features/resource';
import { brief, hidden, open, site } from '@/lib/seo';
import { load } from '@/lib/server';
import type { ResourceDetail } from '@/lib/types';
import { JsonLd } from '@/ui/json-ld';
import { Seed } from '@/ui/seed';

type Props = { params: Promise<{ id: string }> };
const read = (id: string) => load<ResourceDetail>(`/resources/${encodeURIComponent(id)}`);
const about = (r: ResourceDetail) => brief(`${r.description ? `${r.description} ` : ''}${r.exam} ${r.subject}${r.topic ? `, ${r.topic}` : ''}. ${r.pageCount} sayfa${r.questionCount ? `, ${r.questionCount} soru` : ''}. PDF üzerinde çöz, netini gör.`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, { data: r, missing } = await read(id);
  if (!r) return { ...hidden, title: missing ? 'Sayfa bulunamadı' : 'Kaynak' };
  // Özel veya onay bekleyen kaynağı yalnızca sahibi görür, arama sonuçlarında işi yoktur.
  return r.visibility === 'PUBLIC' ? open(`/kaynak/${r.id}`, r.title, about(r)) : { ...hidden, title: r.title };
}

export default async function Page({ params }: Props) {
  const { id } = await params, { data: r, missing } = await read(id);
  if (missing) notFound();
  return (
    <>
      {r?.visibility === 'PUBLIC' && <JsonLd data={{ '@graph': [
        { '@type': 'LearningResource', name: r.title, description: about(r), url: `${site()}/kaynak/${r.id}`, inLanguage: 'tr', isAccessibleForFree: true, learningResourceType: RESOURCE_KINDS[r.kind], educationalLevel: r.exam, about: r.topics.length ? r.topics : r.subject, datePublished: r.createdAt, ...(r.license && { usageInfo: `${site()}/telif` }) },
        { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Kütüphane', item: `${site()}/kutuphane` }, { '@type': 'ListItem', position: 2, name: r.title }] },
      ] }} />}
      <Seed data={{ [`/resources/${id}`]: r }}><ResourcePage key={id} id={id} /></Seed>
    </>
  );
}
