import type { Choice, Outcome, ResourceKind, Role, Shape } from '@bisoru/core';

export interface Me {
  id: string; email: string; username: string; name: string; role: Role; emailVerified: boolean; examType: string;
  targetUniversity: string | null; targetDepartment: string | null; targetRank: number | null; dailyGoal: number; isPrivate: boolean; reputation: number; avatar: string | null;
}
export interface Resource {
  author?: string|null; saved?:boolean; attemptsCount?:number;
  id: string; title: string; description: string; kind: ResourceKind; exam: string; subject: string; topic: string | null; difficulty: 'KOLAY' | 'ORTA' | 'ZOR';
  publisher: string | null; year: number | null; visibility: 'PRIVATE' | 'PENDING' | 'PUBLIC'; license: string | null; questionCount: number; choiceCount: number;
  pageCount: number; fileSize: number; createdAt: string; mine: boolean;
}
export type Continuing = Resource & { lastPage: number; activeAnswered: number | null };
export interface KeyRow { number: number; answer: Choice | null; subject: string; topic: string | null }
export interface AttemptSummary { id: string; status: string; scored: boolean; net: number; correct: number; wrong: number; blank: number; startedAt: string; elapsedSec: number }
export interface ResourceDetail extends Resource { attempts: AttemptSummary[]; solverCount: number; hasKey: boolean; topics: string[]; questions?: KeyRow[] }
export interface Answer { number: number; choice: Choice | null; flagged: boolean; seconds: number; page: number | null }
export interface ActiveAttempt { id: string; limitSec: number | null; elapsedSec: number; answers: Answer[] }
export interface LinkedThread { id: string; title: string; page: number | null; questionNumber: number | null; solved: boolean; replies: number; mine: boolean }
export interface SolveData {
  resource: Resource; workspace: { lastPage: number; bookmarks: number[] }; annotations: { page: number; shapes: Shape[] }[]; attempt: ActiveAttempt | null;
  hasKey: boolean; questions: { number: number; subject: string; page: number | null }[]; threads: LinkedThread[];
}
export interface Tally { name: string; correct: number; wrong: number; blank: number; net: number }
export interface Result {
  id: string; finishedAt: string; elapsedSec: number; limitSec: number | null; scored: boolean; resource: Resource; correct: number; wrong: number; blank: number; net: number;
  subjects: Tally[]; topics: (Tally & { subject: string })[]; items: (Answer & { explanation?:string|null; subject: string; topic: string | null; answer: Choice | null; outcome: Outcome })[];
}
export interface Mistake {
  id: string; resourceId: string; number: number; page: number | null; subject: string; topic: string | null; lastChoice: Choice | null; note: string; wrongCount: number; box: number;
  dueAt: string; learnedAt: string | null; due: boolean; resource: { title: string; choiceCount: number };
}
export interface ThreadRow { official: boolean; following: boolean; lastActivityAt: string; id: string; title: string; excerpt: string; category: string; score: number; solved: boolean; hasImage: boolean; replies: number; createdAt: string; author: Author | null }
export interface Author { username: string; role: Role; reputation: number; avatar: string | null }
export interface CommentRow { id: string; parentId: string | null; removed: boolean; body: string; score: number; createdAt: string; author: Author | null; mine: boolean; myVote: number }
export interface ThreadDetail {
  official: boolean;
  id: string; title: string; body: string; category: string; score: number; createdAt: string; image: string | null; author: Author | null; mine: boolean; canModerate: boolean;
  acceptedCommentId: string | null; following: boolean; myVote: number; source: { id: string; title: string; page: number | null; questionNumber: number | null } | null; comments: CommentRow[];
}
export interface Home {
  popular: Resource[]; exams: Resource[]; threads: { id: string; title: string; category: string; solved: boolean; replies: number; lastActivityAt: string }[]; announcement: string | null;
  daily: { id: number; subject: string; topic: string; body: string; options: string[]; result: DailyResult | null } | null; continuing: Continuing[]; dueMistakes: number;
  today: { seconds: number; answered: number; streak: number; goal: number } | null;
}
export interface DailyResult { choice: Choice; correct: boolean; answer: Choice; explanation: string }
export interface Stats {
  goal: number; today: { seconds: number; answered: number; streak: number }; days: { date: string; seconds: number; answered: number }[]; continuing: Continuing[];
  finished: { id: string; title: string; exam: string; subject: string; scored: boolean; net: number; correct: number; wrong: number; blank: number; elapsedSec: number; finishedAt: string }[];
  subjects: { subject: string; correct: number; wrong: number; blank: number }[]; weakTopics: { subject: string; name: string; correct: number; wrong: number; blank: number }[];
  mistakes: { open: number; due: number };
}
