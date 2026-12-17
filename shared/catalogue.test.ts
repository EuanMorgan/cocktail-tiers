import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './catalogue';
import { SPIRITS } from './types';

describe('catalogue', () => {
  it('seeds the full UK Bartesian list once each', () => {
    expect(CATALOGUE).toHaveLength(22);
    const ids = new Set(CATALOGUE.map((item) => item.id));
    expect(ids.size).toBe(22);
    const names = CATALOGUE.map((item) => item.name);
    expect(names).toContain('Uptown Rocks');
    expect(names).toContain('Long Island Iced Tea');
    expect(names).toContain('Whiskey Sour');
  });

  it('keeps spirits, sweeter flags, and base-spirit notes', () => {
    for (const item of CATALOGUE) {
      expect(SPIRITS).toContain(item.spirit);
      expect(item.description).not.toMatch(/\bflavor\b/i);
      expect(item.description).not.toMatch(/\bfavorite\b/i);
      expect(item.name.length).toBeGreaterThan(0);
    }
    expect(CATALOGUE.filter((item) => item.sweeter).map((item) => item.id)).toEqual([
      'raspberry-ginger-gimlet',
      'lemon-drop',
      'midnight-passion-martini',
      'amaretto-sour',
      'pineapple-margarita',
      'hurricane',
    ]);
    expect(CATALOGUE.find((item) => item.id === 'vesper')?.spiritsNote).toBe('Gin & vodka');
    expect(CATALOGUE.find((item) => item.id === 'long-island-iced-tea')?.spiritsNote).toBe(
      'Vodka, tequila & rum',
    );
    const counts = Object.fromEntries(SPIRITS.map((spirit) => [spirit, 0])) as Record<string, number>;
    for (const item of CATALOGUE) counts[item.spirit] += 1;
    expect(counts).toEqual({ gin: 6, vodka: 5, tequila: 4, rum: 2, whisky: 4, mixed: 1 });
  });
});
