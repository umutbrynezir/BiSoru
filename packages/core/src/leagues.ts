export const LEAGUES = ['Bronz', 'Gümüş', 'Altın', 'Elmas'] as const;

export function leagueZones(total: number) {
  const places = total > 0 ? Math.max(1, Math.floor(total / 5)) : 0;
  return { lastUp: places, firstDown: Math.max(places + 1, total - places + 1) };
}

/** Aynı puana sahip üyeler aynı sıradadır. Terfi ve düşüş haftada en fazla bir basamaktır. */
export function leagueOutcome(tier: number, rank: number | null, total: number) {
  const { lastUp, firstDown } = leagueZones(total);
  if (!rank || rank > total) return tier;
  if (rank <= lastUp) return Math.min(tier + 1, LEAGUES.length - 1);
  if (rank >= firstDown) return Math.max(tier - 1, 0);
  return tier;
}

export type LeagueResult = {
  week: string;
  xp: number;
  tier: number;
  nextTier: number;
  rank: number;
  total: number;
};

export type LeagueStatus = {
  tier: number;
  rank: number | null;
  xp: number;
  total: number;
  projected: number;
  promotionXp: number | null;
  history: LeagueResult[];
};
