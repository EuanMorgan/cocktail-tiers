import { describe, expect, it } from 'vitest';
import { consensusFor, isDivisive, placementFor, scoreToTier } from './consensus';
import type { Ranking } from './types';

function ranking(memberId: string, tier: Ranking['tier'], note = ''): Ranking {
  return {
    memberId,
    cocktailId: 'espresso-martini',
    tier,
    note,
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
}

describe('scoreToTier', () => {
  it('maps averages onto the household tiers', () => {
    expect(scoreToTier(5)).toBe('S');
    expect(scoreToTier(4.5)).toBe('S');
    expect(scoreToTier(4.49)).toBe('A');
    expect(scoreToTier(3.5)).toBe('A');
    expect(scoreToTier(3.49)).toBe('B');
    expect(scoreToTier(2.5)).toBe('B');
    expect(scoreToTier(2.49)).toBe('C');
    expect(scoreToTier(1.5)).toBe('C');
    expect(scoreToTier(1.49)).toBe('D');
    expect(scoreToTier(1)).toBe('D');
  });
});

describe('isDivisive', () => {
  it('flags a wide spread and ignores a close one', () => {
    expect(isDivisive(['S', 'D'])).toBe(true);
    expect(isDivisive(['S', 'C'])).toBe(true);
    expect(isDivisive(['A', 'D'])).toBe(true);
    expect(isDivisive(['S', 'B'])).toBe(false);
    expect(isDivisive(['A', 'C'])).toBe(false);
    expect(isDivisive(['S'])).toBe(false);
    expect(isDivisive([])).toBe(false);
  });
});

describe('consensusFor', () => {
  it('averages only the people who actually ranked', () => {
    const result = consensusFor([
      { memberId: 'a', tier: 'S' },
      { memberId: 'b', tier: 'S' },
      { memberId: 'c', tier: 'D' },
      { memberId: 'd', tier: null },
    ]);
    expect(result.tier).toBe('A');
    expect(result.divisive).toBe(true);
    expect(result.memberIds).toEqual(['a', 'b', 'c']);
    expect(result.average).toBeCloseTo(11 / 3);
  });

  it('stays unranked until someone picks a tier', () => {
    expect(consensusFor([{ memberId: 'a', tier: null }])).toEqual({
      tier: null,
      divisive: false,
      average: null,
      memberIds: [],
    });
  });
});

describe('placementFor', () => {
  it('returns one person\'s tier and note', () => {
    const placement = placementFor(
      'espresso-martini',
      [ranking('alex', 'S', 'Friday drink')],
      { type: 'member', memberId: 'alex' },
    );
    expect(placement).toEqual({
      tier: 'S',
      note: 'Friday drink',
      divisive: false,
      pipIds: [],
    });
  });

  it('builds the house consensus placement', () => {
    const placement = placementFor(
      'espresso-martini',
      [ranking('alex', 'S'), ranking('sam', 'D')],
      { type: 'consensus' },
    );
    expect(placement.tier).toBe('B');
    expect(placement.divisive).toBe(true);
    expect(placement.pipIds).toEqual(['alex', 'sam']);
  });
});
