import type { Ranking, Tier } from './types';
import { TIERS } from './types';

export const TIER_SCORE: Record<Tier, number> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
};

export const TIER_LABEL: Record<Tier, string> = {
  S: 'Must buy again',
  A: 'Love it',
  B: 'Solid',
  C: 'Meh',
  D: 'Skip / never again',
};

export interface Consensus {
  tier: Tier | null;
  divisive: boolean;
  average: number | null;
  memberIds: string[];
}

export interface Placement {
  tier: Tier | null;
  note: string;
  divisive: boolean;
  pipIds: string[];
}

export type ViewMode = { type: 'member'; memberId: string } | { type: 'consensus' };

export function scoreToTier(average: number): Tier {
  if (average >= 4.5) return 'S';
  if (average >= 3.5) return 'A';
  if (average >= 2.5) return 'B';
  if (average >= 1.5) return 'C';
  return 'D';
}

export function isDivisive(tiers: Tier[]): boolean {
  if (tiers.length < 2) return false;
  const scores = tiers.map((tier) => TIER_SCORE[tier]);
  return Math.max(...scores) - Math.min(...scores) >= 3;
}

export function consensusFor(rankings: Pick<Ranking, 'memberId' | 'tier'>[]): Consensus {
  const ranked = rankings.filter((ranking): ranking is { memberId: string; tier: Tier } => ranking.tier !== null);
  if (ranked.length === 0) {
    return { tier: null, divisive: false, average: null, memberIds: [] };
  }
  const scores = ranked.map((ranking) => TIER_SCORE[ranking.tier]);
  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return {
    tier: scoreToTier(average),
    divisive: isDivisive(ranked.map((ranking) => ranking.tier)),
    average,
    memberIds: ranked.map((ranking) => ranking.memberId),
  };
}

export function placementFor(cocktailId: string, rankings: Ranking[], mode: ViewMode): Placement {
  const related = rankings.filter((ranking) => ranking.cocktailId === cocktailId);
  if (mode.type === 'member') {
    const ranking = related.find((item) => item.memberId === mode.memberId);
    return {
      tier: ranking?.tier ?? null,
      note: ranking?.note ?? '',
      divisive: false,
      pipIds: [],
    };
  }
  const consensus = consensusFor(related);
  return {
    tier: consensus.tier,
    note: '',
    divisive: consensus.divisive,
    pipIds: consensus.memberIds,
  };
}

export function tierFromDropId(id: string): Tier | null | undefined {
  if (!id.startsWith('drop:')) return undefined;
  const value = id.slice('drop:'.length);
  if (value === 'unranked') return null;
  if ((TIERS as readonly string[]).includes(value)) return value as Tier;
  return undefined;
}

export function dropIdForTier(tier: Tier | null): string {
  return tier === null ? 'drop:unranked' : `drop:${tier}`;
}
