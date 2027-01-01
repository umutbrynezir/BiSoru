import { Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { LEAGUES, leagueOutcome, periodDates, shiftDay, type LeagueStatus } from '@bisoru/core';
import { Prisma } from './generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

function weeklyRanks(start: string, end: string) {
  return Prisma.sql`
    WITH weekly AS (
      SELECT u.id, u.league AS tier, sum(p.xp)::int AS xp
      FROM "User" u JOIN "XpTimeline" p ON p."userId" = u.id
      WHERE NOT u."isPrivate" AND u."bannedAt" IS NULL AND p.day >= ${start} AND p.day < ${end}
      GROUP BY u.id
    ), ranked AS (
      SELECT *, (rank() OVER (ORDER BY xp DESC))::int AS rank, (count(*) OVER ())::int AS total FROM weekly
    )`;
}

@Injectable()
export class LeaguesService implements OnApplicationBootstrap, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>;
  private current = '';
  constructor(private readonly db: PrismaService) {}

  async onApplicationBootstrap() {
    await this.db.leagueClock.createMany({ data: [{ id: 1, week: periodDates().week }], skipDuplicates: true });
    await this.advance();
    this.timer = setInterval(() => {
      void this.advance().catch(() => Logger.error('Haftalık lig kapanışı yeniden denenecek.', 'Leagues'));
    }, 30000);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  // Kapanış ve takvim ilerlemesi aynı işlemde. Sunucu kapalı kaldıysa eksik haftaları sırayla tamamla.
  async advance(week = periodDates().week) {
    if (this.current >= week) return;
    do {
      this.current = await this.db.$transaction(
        async (tx) => {
          const [clock] = await tx.$queryRaw<{ week: string }[]>`SELECT week FROM "LeagueClock" WHERE id=1 FOR UPDATE`;
          if (clock.week >= week) return clock.week;
          const next = shiftDay(clock.week, 7);
          const ranked = await tx.$queryRaw<{ id: string; tier: number; xp: number; rank: number; total: number }[]>`
          ${weeklyRanks(clock.week, next)} SELECT * FROM ranked`;
          const data = ranked.map(({ id, tier, xp, rank, total }) => ({
            userId: id,
            week: clock.week,
            tier,
            xp,
            rank,
            total,
            nextTier: leagueOutcome(tier, rank, total),
          }));
          if (data.length) {
            await tx.leagueResult.createMany({ data });
            const moved = data.filter((row) => row.nextTier !== row.tier);
            if (moved.length) {
              await tx.$executeRaw`UPDATE "User" u SET league=r."nextTier" FROM "LeagueResult" r
              WHERE u.id=r."userId" AND r.week=${clock.week} AND r.tier<>r."nextTier"`;
              await tx.notification.createMany({
                data: moved.map((r) => ({
                  userId: r.userId,
                  link: '/liderlik',
                  text:
                    'Haftayı ' +
                    r.rank +
                    '. sırada tamamladın. ' +
                    LEAGUES[r.nextTier] +
                    ' Ligi’ne ' +
                    (r.nextTier > r.tier ? 'yükseldin!' : 'düştün.'),
                })),
              });
            }
          }
          await tx.leagueClock.update({ where: { id: 1 }, data: { week: next } });
          return next;
        },
        { timeout: 30000 },
      );
    } while (this.current < week);
  }

  async status(userId: string, dates: ReturnType<typeof periodDates>): Promise<LeagueStatus> {
    const [[live], history] = await Promise.all([
      this.db.$queryRaw<{ tier: number; rank: number | null; total: number; xp: number; promotionXp: number | null }[]>`
        ${weeklyRanks(dates.week, shiftDay(dates.today, 1))}
        SELECT (SELECT league FROM "User" WHERE id=${userId}) AS tier,
          max(rank) FILTER (WHERE id=${userId}) AS rank, count(*)::int AS total,
          coalesce(max(xp) FILTER (WHERE id=${userId}),0) AS xp,
          min(xp) FILTER (WHERE rank<=greatest(1,total/5)) AS "promotionXp"
        FROM ranked`,
      this.db.leagueResult.findMany({
        where: { userId },
        orderBy: { week: 'desc' },
        take: 4,
        select: { week: true, rank: true, xp: true, total: true, tier: true, nextTier: true },
      }),
    ]);
    return { ...live, projected: leagueOutcome(live.tier, live.rank, live.total), history };
  }
}
