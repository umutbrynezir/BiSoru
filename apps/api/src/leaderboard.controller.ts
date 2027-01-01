import { Controller, Post, Get, Header, HttpCode, Query } from '@nestjs/common';
import { z } from 'zod';
import { levelFor, periodDates } from '@bisoru/core';
import { Auth, Me, parse } from './http.js';
import { PrismaService } from './prisma.service.js';
import { LeaguesService } from './leagues.service.js';
import { MissionsService } from './missions.service.js';
import type { User } from './generated/prisma/client.js';

type Row = {
  league: number;
  username: string;
  avatarKey: string | null;
  xp: number;
  allXp: number;
  count: number;
  rank: number;
  total: number;
};

@Controller()
@Auth()
export class LeaderboardController {
  constructor(
    private readonly db: PrismaService,
    private readonly missions: MissionsService,
    private readonly leagues: LeaguesService,
  ) {}

  @Header('Cache-Control', 'private, no-store')
  @Get('missions')
  async goals(@Me() u: User) {
    const { tasks, dates } = await this.missions.update(u.id);
    const [badges, activity] = await Promise.all([
      this.db.badgeAward.aggregate({ where: { userId: u.id }, _sum: { xp: true } }),
      this.db.activityXp.groupBy({ by: ['kind'], where: { userId: u.id }, _sum: { xp: true } }),
    ]);
    const badgeXp = badges._sum.xp ?? 0;
    const answerXp = activity.find((a) => a.kind === 'answer')?._sum.xp ?? 0;
    const taskXp = activity.reduce((n, a) => n + (a._sum.xp ?? 0), 0) - answerXp;
    return { tasks, dates, badgeXp, answerXp, taskXp, experience: levelFor(badgeXp + answerXp + taskXp) };
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('progress/claim')
  @HttpCode(200)
  async claim(@Me() u: User) {
    const [unlocks, activity, badges, other] = await this.db.$transaction([
      this.db.$queryRaw<{ badgeId: string; xp: number }[]>`
    UPDATE "BadgeAward" SET announced=true WHERE "userId"=${u.id} AND NOT announced RETURNING "badgeId",xp`,
      this.db.$queryRaw<{ kind: string; xp: number }[]>`
    UPDATE "ActivityXp" SET announced=true WHERE "userId"=${u.id} AND NOT announced RETURNING kind,xp`,
      this.db.badgeAward.aggregate({ where: { userId: u.id }, _sum: { xp: true } }),
      this.db.activityXp.aggregate({ where: { userId: u.id }, _sum: { xp: true } }),
    ]);
    return { unlocks, activity, ...levelFor((badges._sum.xp ?? 0) + (other._sum.xp ?? 0)) };
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('leaderboard')
  async leaderboard(@Me() u: User, @Query('period') query?: string) {
    const period = parse(z.enum(['week', 'month', 'all']), query ?? 'all');
    const dates = periodDates();
    await this.leagues.advance(dates.week);
    const start = period === 'all' ? '' : dates[period];
    const rows = await this.db.$queryRaw<Row[]>`
    WITH scores AS (
     SELECT u.id,u.username,u.league,u."avatarKey",SUM(a.xp)::int AS "allXp",SUM(a.badge)::int AS count,
         COALESCE(SUM(a.xp) FILTER (WHERE a.day>=${start} AND a.day<=${dates.today}),0)::int AS xp
     FROM "User" u JOIN "XpTimeline" a ON a."userId"=u.id
     WHERE NOT u."isPrivate" AND u."bannedAt" IS NULL GROUP BY u.id
    ), ranked AS (
     SELECT *, (RANK() OVER (ORDER BY xp DESC))::int AS rank,
      (COUNT(*) OVER ())::int AS total,ROW_NUMBER() OVER (ORDER BY xp DESC,username) AS pos
     FROM scores WHERE xp>0
    )
    SELECT username,league,"avatarKey",xp,"allXp",count,rank,total FROM ranked WHERE pos<=50 OR id=${u.id} ORDER BY pos
  `;
    const items = rows.map(({ username, league, avatarKey, xp, allXp, count, rank }) => ({
      league,
      username,
      avatar: avatarKey ? '/api/images/' + avatarKey.slice(4) : null,
      xp,
      count,
      rank,
      level: levelFor(allXp).level,
    }));
    let own = rows.find((item) => item.username === u.username);
    if (!own) {
      const [personal] = await this.db.$queryRaw<Row[]>`
      SELECT COALESCE(SUM(xp),0)::int AS "allXp",COALESCE(SUM(badge),0)::int AS count,
        COALESCE(SUM(xp) FILTER (WHERE day>=${start} AND day<=${dates.today}),0)::int AS xp FROM "XpTimeline" WHERE "userId"=${u.id}`;
      own = personal;
    }
    return {
      total: rows[0]?.total ?? 0,
      league: await this.leagues.status(u.id, dates),
      period,
      dates,
      items: items.slice(0, 50),
      mine: { ...levelFor(own.allXp), periodXp: own.xp, count: own.count, rank: own.rank ?? null, isPrivate: u.isPrivate },
    };
  }
}
