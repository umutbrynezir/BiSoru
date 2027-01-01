export const REPUTATION = { threadUp: 5, commentUp: 10, down: -2, accepted: 15 } as const;
export const voteReputation = (target: 'thread' | 'comment', value: number) =>
  value > 0 ? (target === 'thread' ? REPUTATION.threadUp : REPUTATION.commentUp) : value < 0 ? REPUTATION.down : 0;

export * from './badges.js';

export const extractMentions = (text: string) =>
  [...new Set([...text.matchAll(/(?:^|[^\w@])@([a-z0-9_]{3,20})\b/g)].map((m) => m[1]))].slice(0, 10);
