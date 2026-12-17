export const SPIRITS = ['gin', 'vodka', 'tequila', 'rum', 'whisky', 'mixed'] as const;
export type Spirit = (typeof SPIRITS)[number];

export const SPIRIT_LABEL: Record<Spirit, string> = {
  gin: 'Gin',
  vodka: 'Vodka',
  tequila: 'Tequila',
  rum: 'Rum',
  whisky: 'Whisky',
  mixed: 'Mixed',
};

export const TIERS = ['S', 'A', 'B', 'C', 'D'] as const;
export type Tier = (typeof TIERS)[number];

export interface Member {
  id: string;
  name: string;
  colour: string;
  emoji: string;
  createdAt: string;
}

export interface Cocktail {
  id: string;
  name: string;
  spirit: Spirit;
  description: string;
  sweeter: boolean;
  spiritsNote: string | null;
  custom: boolean;
  createdBy: string | null;
  createdAt: string;
  sortOrder: number;
}

export interface Ranking {
  memberId: string;
  cocktailId: string;
  tier: Tier | null;
  note: string;
  updatedAt: string;
}

export interface RankingPatch {
  tier?: Tier | null;
  note?: string;
}

export interface HouseState {
  members: Member[];
  cocktails: Cocktail[];
  rankings: Ranking[];
}

export type ServerEvent =
  | { type: 'member'; member: Member }
  | { type: 'cocktail'; cocktail: Cocktail }
  | { type: 'cocktail-deleted'; cocktailId: string }
  | { type: 'ranking'; ranking: Ranking };

export function isTier(value: string): value is Tier {
  return (TIERS as readonly string[]).includes(value);
}

export function isSpirit(value: string): value is Spirit {
  return (SPIRITS as readonly string[]).includes(value);
}
