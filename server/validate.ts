import { isHouseEmoji, isPaletteColour } from '../shared/palette';
import { isSpirit, isTier, type RankingPatch, type Spirit } from '../shared/types';

const NOTE_LIMIT = 400;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim().replace(/\s+/g, ' ');
  if (!text || text.length > max) return null;
  return text;
}

export interface MemberInput {
  name: string;
  colour: string;
  emoji: string;
}

export interface CocktailInput {
  name: string;
  spirit: Spirit;
  description: string;
  sweeter: boolean;
  spiritsNote: string | null;
  createdBy: string;
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseMember(body: unknown): Parsed<MemberInput> {
  if (!isRecord(body)) return { ok: false, error: 'Send a name, colour, and emoji.' };
  const name = cleanText(body.name, 24);
  if (!name) return { ok: false, error: 'Enter a name (up to 24 characters).' };
  if (typeof body.colour !== 'string' || !isPaletteColour(body.colour)) {
    return { ok: false, error: 'Pick a colour from the house palette.' };
  }
  if (typeof body.emoji !== 'string' || !isHouseEmoji(body.emoji)) {
    return { ok: false, error: 'Pick an emoji from the set.' };
  }
  return { ok: true, value: { name, colour: body.colour, emoji: body.emoji } };
}

export function parseRanking(body: unknown): Parsed<{ memberId: string; cocktailId: string; patch: RankingPatch }> {
  if (!isRecord(body)) return { ok: false, error: 'Send a ranking.' };
  const memberId = cleanText(body.memberId, 80);
  const cocktailId = cleanText(body.cocktailId, 80);
  if (!memberId || !cocktailId) return { ok: false, error: 'Choose a taster and a cocktail.' };

  const patch: RankingPatch = {};
  if ('tier' in body) {
    if (body.tier === null) {
      patch.tier = null;
    } else if (typeof body.tier === 'string' && isTier(body.tier)) {
      patch.tier = body.tier;
    } else {
      return { ok: false, error: 'Tier must be S, A, B, C, D, or unranked.' };
    }
  }
  if ('note' in body) {
    if (typeof body.note !== 'string') return { ok: false, error: 'The tasting note needs to be text.' };
    const note = body.note.trim();
    if (note.length > NOTE_LIMIT) {
      return { ok: false, error: `Keep the tasting note under ${NOTE_LIMIT} characters.` };
    }
    patch.note = note;
  }
  if (patch.tier === undefined && patch.note === undefined) {
    return { ok: false, error: 'Change a tier or a tasting note.' };
  }
  return { ok: true, value: { memberId, cocktailId, patch } };
}

export function parseCocktail(body: unknown): Parsed<CocktailInput> {
  if (!isRecord(body)) return { ok: false, error: 'Send the new flavour.' };
  const name = cleanText(body.name, 48);
  if (!name) return { ok: false, error: 'Name the flavour (up to 48 characters).' };
  if (typeof body.spirit !== 'string' || !isSpirit(body.spirit)) {
    return { ok: false, error: 'Pick a spirit.' };
  }
  let description = '';
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== 'string') return { ok: false, error: 'The description needs to be text.' };
    description = body.description.trim().replace(/\s+/g, ' ');
    if (description.length > 200) return { ok: false, error: 'Keep the description under 200 characters.' };
  }
  if (body.sweeter !== undefined && typeof body.sweeter !== 'boolean') {
    return { ok: false, error: 'Sweeter needs to be yes or no.' };
  }
  let spiritsNote: string | null = null;
  if (typeof body.spiritsNote === 'string' && body.spiritsNote.trim()) {
    spiritsNote = body.spiritsNote.trim().replace(/\s+/g, ' ');
    if (spiritsNote.length > 60) return { ok: false, error: 'Keep the base spirits under 60 characters.' };
  }
  const createdBy = cleanText(body.createdBy, 80);
  if (!createdBy) return { ok: false, error: 'Join the house before adding a flavour.' };
  return {
    ok: true,
    value: {
      name,
      spirit: body.spirit,
      description,
      sweeter: body.sweeter === true,
      spiritsNote,
      createdBy,
    },
  };
}
