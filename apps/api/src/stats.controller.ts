import { Awards, AwardsService } from './awards.service.js';
import { Body, Controller, Get, HttpCode, NotFoundException, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { CHOICES, dayKey, scoreAttempt, shiftDay } from '@bisoru/core';
import { Auth, Limit, Me, parse } from './http.js';
import { PrismaService } from './prisma.service.js';
import { resourceCard } from './resources.controller.js';
import { SharedService } from './shared.service.js';
import type { User } from './generated/prisma/client.js';

@Controller()
export class StatsController {
  constructor(private readonly db: PrismaService, private readonly shared: SharedService, private readonly awards: AwardsService) {}

  private async continuing(userId: string, take: number) {
    const rows = await this.db.workspace.findMany({
      where: { userId,resource:{OR:[{ownerId:userId},{visibility:'PUBLIC'}]} }, orderBy: { updatedAt: 'desc' }, take,
      include: { resource: { include: { attempts: { where: { userId, status: 'ACTIVE' }, include: { answers: { where: { choice: { not: null } }, select: { number: true } } }, take: 1 } } } },
    });
    return rows.map((w) => ({ ...resourceCard(w.resource, userId), lastPage: w.lastPage, activeAnswered: w.resource.attempts[0]?.answers.length ?? null }));
  }

  private async today(userId: string) {
    const d = await this.db.studyDay.findUnique({ where: { userId_date: { userId, date: dayKey() } } });
    return { seconds: d?.seconds ?? 0, answered: d?.answered ?? 0, streak: await this.shared.streakOf(userId) };
  }

  private async dailyQuestion() {
    const count = await this.db.dailyQuestion.count();
    if (!count) return null;
    const index = Math.floor(Date.parse(dayKey()) / 86_400_000) % count;
    return this.db.dailyQuestion.findFirst({ orderBy: { id: 'asc' }, skip: index });
  }

  @Get('home')
  async home(@Me() u?: User) {
    const pub = { visibility: 'PUBLIC' };
    const threadSelect = { id: true, title: true, category: true, score: true, acceptedCommentId: true, lastActivityAt: true, _count: { select: { comments: { where: { removedAt: null } } } } };
    const [popular, exams, threads, q, announcement] = await Promise.all([
      this.db.resource.findMany({ where: { ...pub, kind: { in: ['SORU_BANKASI', 'KONU_ANLATIMI', 'DERS_NOTU'] } }, orderBy: [{ attempts: { _count: 'desc' } }, { createdAt: 'desc' }], take: 6 }),
      this.db.resource.findMany({ where: { ...pub, kind: { in: ['BRANS_DENEMESI', 'GENEL_DENEME'] } }, orderBy: { createdAt: 'desc' }, take: 6 }),
      this.db.thread.findMany({ where: { removedAt: null }, orderBy: { lastActivityAt: 'desc' }, take: 5, select: threadSelect }),
      this.dailyQuestion(),
      this.db.announcement.findFirst({ where: { active: true }, orderBy: { createdAt: 'desc' } }),
    ]);
    const mine = u && q ? await this.db.dailyAnswer.findUnique({ where: { userId_date: { userId: u.id, date: dayKey() } } }) : null;
    return {
      popular: popular.map((r) => resourceCard(r, u?.id)), exams: exams.map((r) => resourceCard(r, u?.id)),
      threads: threads.map((t) => ({ id: t.id, title: t.title, category: t.category, solved: !!t.acceptedCommentId, replies: t._count.comments, lastActivityAt: t.lastActivityAt })),
      announcement: announcement?.text ?? null,
      daily: q && { id: q.id, subject: q.subject, topic: q.topic, body: q.body, options: q.options, result: mine?.questionId === q.id ? { choice: mine.choice, correct: mine.choice === q.answer, answer: q.answer, explanation: q.explanation } : null },
      continuing: u ? await this.continuing(u.id, 4) : [],
      dueMistakes: u ? await this.db.mistake.count({ where: { userId: u.id, learnedAt: null, dueAt: { lte: new Date() } } }) : 0,
      today: u ? { ...(await this.today(u.id)), goal: u.dailyGoal } : null,
    };
  }

  @Awards() @Post('daily') @HttpCode(200) @Limit(30, 60)
  async answerDaily(@Body() body: unknown, @Me() u?: User) {
    let { choice } = parse(z.object({ choice: z.enum(CHOICES) }), body);
    const q = await this.dailyQuestion();
    if (!q) throw new NotFoundException('Bugün için soru yok.');
    let answerXp=0;
    if (u) {
      const key = { userId: u.id, date: dayKey() };
      await this.db.$transaction(async tx=>{
      const { count } = await tx.dailyAnswer.createMany({ data: [{ ...key, questionId: q.id, choice }], skipDuplicates: true });
      if (count) answerXp=await this.shared.addStudy(u.id,0,['daily:'+key.date],tx,key.date);
      else choice = (await tx.dailyAnswer.findUniqueOrThrow({ where: { userId_date: key } })).choice as typeof choice;
      });
    }
    return { answerXp,choice, correct: choice === q.answer, answer: q.answer, explanation: q.explanation };
  }

  @Awards() @Post('pomodoro') @HttpCode(200) @Auth() @Limit(12, 3600)
  async pomodoro(@Me() u: User, @Body() body: unknown) {
    const { minutes } = parse(z.object({ minutes: z.number().int().min(1).max(60) }), body);
    await this.shared.addStudy(u.id, minutes * 60);
    return { ok: true };
  }

  @Get('stats') @Auth()
  async stats(@Me() u: User) {
    const from = shiftDay(dayKey(), -181);
    const [days, attempts, continuing, today, mistakes] = await Promise.all([
      this.db.studyDay.findMany({ where: { userId: u.id, date: { gte: from } }, orderBy: { date: 'asc' }, select: { date: true, seconds: true, answered: true } }),
      this.db.attempt.findMany({
        where: { userId: u.id, status: 'FINISHED' }, orderBy: { finishedAt: 'desc' }, take: 100,
        include: { answers: { select: { number: true, choice: true } }, resource: { select: { title: true, exam: true, subject: true, choiceCount: true, questions: true } } },
      }),
      this.continuing(u.id, 6), this.today(u.id),
      this.db.mistake.findMany({ where: { userId: u.id, learnedAt: null }, select: { dueAt: true } }),
    ]);
    const totals = new Map<string, { subject: string; name: string | null; correct: number; wrong: number; blank: number }>();
    for (const a of attempts.filter((x) => x.scored)) {
      const s = scoreAttempt(a.resource.questions, a.answers, a.resource.choiceCount);
      const rows = [...s.subjects.map((x) => ({ ...x, subject: x.name, topic: null })), ...s.topics.map((x) => ({ ...x, topic: x.name }))];
      for (const r of rows) {
        const id = `${r.subject}\u0000${r.topic ?? ''}`;
        const t = totals.get(id) ?? { subject: r.subject, name: r.topic, correct: 0, wrong: 0, blank: 0 };
        t.correct += r.correct; t.wrong += r.wrong; t.blank += r.blank;
        totals.set(id, t);
      }
    }
    const all = [...totals.values()];
    const rate = (t: { correct: number; wrong: number; blank: number }) => t.correct / Math.max(1, t.correct + t.wrong + t.blank);
    return {
      goal: u.dailyGoal, today, days, continuing,
      finished: attempts.map((a) => ({ id: a.id, title: a.resource.title, exam: a.resource.exam, subject: a.resource.subject, scored: a.scored, net: a.net, correct: a.correct, wrong: a.wrong, blank: a.blank, elapsedSec: a.elapsedSec, finishedAt: a.finishedAt })),
      subjects: all.filter((t) => !t.name).sort((a, b) => b.correct + b.wrong + b.blank - (a.correct + a.wrong + a.blank)),
      weakTopics: all.filter((t) => t.name && t.wrong + t.blank > 0).sort((a, b) => rate(a) - rate(b)).slice(0, 8),
      mistakes: { open: mistakes.length, due: mistakes.filter((m) => m.dueAt <= new Date()).length },
    };
  }

  /** Arama motorlarına verilen adresler: yalnızca yayındaki kaynaklar ve kaldırılmamış konular. */
  @Get('sitemap')
  async sitemap() {
    const [resources, threads] = await Promise.all([
      this.db.resource.findMany({ where: { visibility: 'PUBLIC' }, orderBy: { createdAt: 'desc' }, take: 20_000, select: { id: true, createdAt: true } }),
      this.db.thread.findMany({ where: { removedAt: null }, orderBy: { lastActivityAt: 'desc' }, take: 20_000, select: { id: true, lastActivityAt: true } }),
    ]);
    return { resources: resources.map((r) => ({ id: r.id, at: r.createdAt })), threads: threads.map((t) => ({ id: t.id, at: t.lastActivityAt })) };
  }

  @Get('users/:username')
  async profile(@Param('username') username: string, @Me() me?: User) {
    const u = await this.db.user.findUnique({ where: { username } });
    if (!u || u.bannedAt) throw new NotFoundException('Kullanıcı bulunamadı.');
    const head = { username: u.username, role: u.role, reputation: u.reputation, avatar: u.avatarKey ? `/api/images/${u.avatarKey.slice(4)}` : null, mine: me?.id === u.id, isPrivate: u.isPrivate };
    if (u.isPrivate && me?.id !== u.id) return head;
    const [{profile}, threads] = await Promise.all([
      this.awards.collection(u.id,head.mine),
      this.db.thread.findMany({ where: { authorId: u.id, removedAt: null }, orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, title: true, category: true, createdAt: true, acceptedCommentId: true } }),
    ]);
    return {
      ...head, name: u.name, examType: u.examType, targetUniversity: u.targetUniversity, targetDepartment: u.targetDepartment, targetRank: u.targetRank, createdAt: u.createdAt,
      ...profile,
      threads: threads.map((t) => ({ id: t.id, title: t.title, category: t.category, createdAt: t.createdAt, solved: !!t.acceptedCommentId })),
    };
  }
}
