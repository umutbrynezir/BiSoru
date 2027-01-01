import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Thread } from '@/features/forum';
import { brief, hidden, open, site } from '@/lib/seo';
import { load } from '@/lib/server';
import type { Author, ThreadDetail } from '@/lib/types';
import { JsonLd } from '@/ui/json-ld';
import { Seed } from '@/ui/seed';

type Props = { params: Promise<{ id: string }> };
const read = (id: string) => load<ThreadDetail>(`/forum/threads/${encodeURIComponent(id)}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, { data: t, missing } = await read(id);
  return t ? open(`/forum/${t.id}`, t.title, brief(t.body)) : { ...hidden, title: missing ? 'Sayfa bulunamadı' : 'Forum konusu' };
}

/** En iyi yanıtı seçilmiş konu soru-cevap, diğerleri tartışma olarak tanımlanır. */
function describe(t: ThreadDetail) {
  const url = `${site()}/forum/${t.id}`;
  const by = (a: Author | null, official = false) => ({ '@type': official ? 'Organization' : 'Person', name: official ? 'BiSoru' : a?.username ?? 'Silinmiş kullanıcı' });
  const live = t.comments.filter((c) => !c.removed), base = { text: t.body, datePublished: t.createdAt, author: by(t.author, t.official), upvoteCount: Math.max(0, t.score) };
  const reply = (c: (typeof live)[number]) => ({ text: c.body, datePublished: c.createdAt, url: `${url}#${c.id}`, author: by(c.author), upvoteCount: Math.max(0, c.score) });
  const best = live.find((c) => c.id === t.acceptedCommentId);
  return best
    ? { '@type': 'QAPage', mainEntity: { '@type': 'Question', name: t.title, ...base, answerCount: live.filter((c) => !c.parentId).length, acceptedAnswer: { '@type': 'Answer', ...reply(best) }, suggestedAnswer: live.filter((c) => c !== best && !c.parentId).map((c) => ({ '@type': 'Answer', ...reply(c) })) } }
    : { '@type': 'DiscussionForumPosting', headline: t.title, url, ...base, commentCount: live.length, comment: live.map((c) => ({ '@type': 'Comment', ...reply(c) })) };
}

export default async function Page({ params }: Props) {
  const { id } = await params, { data: t, missing } = await read(id);
  if (missing) notFound();
  return <>{t && <JsonLd data={describe(t)} />}<Seed data={{ [`/forum/threads/${id}`]: t }}><Thread key={id} id={id} /></Seed></>;
}
