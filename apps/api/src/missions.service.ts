import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { missionProgress, periodDates, dayKey } from '@bisoru/core';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class MissionsService implements OnApplicationBootstrap {
  constructor(private readonly db: PrismaService) {}

  async onApplicationBootstrap() {
    const { week } = periodDates();
    const users = await this.db.$queryRaw<{ userId: string }[]>`
     SELECT DISTINCT "userId" FROM "StudyDay" WHERE date>=${week}
     UNION SELECT "userId" FROM "Attempt" WHERE "finishedAt">=${new Date(week + 'T00:00:00+03:00')}`;
    for (const u of users) await this.update(u.userId, true);
  }

  async update(userId: string, announced = false) {
    const dates = periodDates();
    const { today, week } = dates;
    const [study, daily, attempts, rewards] = await Promise.all([
      this.db.studyDay.findMany({ where: { userId, date: { gte: week, lte: today } } }),
      this.db.dailyAnswer.findUnique({ where: { userId_date: { userId, date: today } }, select: { date: true } }),
      this.db.attempt.findMany({
        where: {
          userId,
          status: 'FINISHED',
          finishedAt: { gte: new Date(week + 'T00:00:00+03:00') },
          answers: { some: { choice: { not: null } } },
        },
        select: { resourceId: true, finishedAt: true },
      }),
      this.db.activityXp.findMany({
        where: { userId, date: { gte: week }, kind: { not: 'answer' } },
        select: { kind: true, key: true },
      }),
    ]);
    const day = study.find((d) => d.date === today);
    const saved = new Map(rewards.map((r) => [r.key, r.kind]));
    const tasks = missionProgress(
      {
        daily: daily ? 1 : 0,
        ten: day?.answered ?? 0,
        focus: Math.floor((day?.seconds ?? 0) / 60),
        finish: attempts.some((a) => a.finishedAt && dayKey(a.finishedAt) === today) ? 1 : 0,
        sources: new Set(attempts.map((a) => a.resourceId)).size,
        marathon: study.reduce((n, d) => n + d.answered, 0),
        time: Math.floor(study.reduce((n, d) => n + d.seconds, 0) / 60),
        days: study.filter((d) => d.answered > 0).length,
      },
      new Set(
        [...saved]
          .filter(([key]) => key.startsWith('day:' + today + ':') || key.startsWith('week:' + week + ':'))
          .map(([, kind]) => kind),
      ),
    );
    const data = tasks
      .filter((m) => m.done)
      .map((m) => ({
        userId,
        kind: m.id,
        date: today,
        xp: m.xp,
        announced,
        key: m.period + ':' + (m.period === 'day' ? today : week) + ':' + m.id,
      }))
      .filter((r) => !saved.has(r.key));
    const added = data.length ? (await this.db.activityXp.createMany({ data, skipDuplicates: true })).count : 0;
    return { tasks, dates, added };
  }
}
