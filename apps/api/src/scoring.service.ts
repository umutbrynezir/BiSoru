import { Injectable } from '@nestjs/common';
import { scoreAttempt } from '@bisoru/core';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class ScoringService {
  constructor(private readonly db: PrismaService) {}

  async score(attemptId: string, includeBlank: boolean) {
    const a = await this.db.attempt.findUniqueOrThrow({ where: { id: attemptId }, include: { answers: true, resource: { include: { questions: { orderBy: { number: 'asc' } } } } } });
    const { questions, choiceCount } = a.resource;
    const s = scoreAttempt(questions, a.answers, choiceCount);
    const scored = questions.some((q) => q.answer);
    await this.db.attempt.update({ where: { id: attemptId }, data: { correct: s.correct, wrong: s.wrong, blank: s.blank, net: s.net, scored } });
    // Yeniden puanlamada aynı yanlış ikinci kez sayılmaz.
    if (!scored || a.scored) return;
    const byNumber = new Map(a.answers.map((x) => [x.number, x]));
    let page: number | null = null;
    for (const q of questions) {
      const given = byNumber.get(q.number);
      page = q.page ?? given?.page ?? page;
      const outcome = s.outcomes[q.number];
      if (outcome !== 'wrong' && !(outcome === 'blank' && includeBlank)) continue;
      const lastChoice = given?.choice ?? null;
      await this.db.mistake.upsert({
        where: { userId_resourceId_number: { userId: a.userId, resourceId: a.resourceId, number: q.number } },
        create: { userId: a.userId, resourceId: a.resourceId, number: q.number, page, subject: q.subject, topic: q.topic, lastChoice, dueAt: new Date() },
        update: { wrongCount: { increment: 1 }, box: 0, dueAt: new Date(), learnedAt: null, lastChoice, page, subject: q.subject, topic: q.topic },
      });
    }
  }
}
