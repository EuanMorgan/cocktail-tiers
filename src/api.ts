import type { Cocktail, HouseState, Member, Ranking, RankingPatch, Spirit } from '../shared/types';

async function send<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error('Could not reach the bar. Check your connection.');
  }
  if (!response.ok) {
    let message = 'The bar could not save that.';
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // The response had no JSON body.
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export function fetchState(): Promise<HouseState> {
  return send<HouseState>('/api/state');
}

export function createMember(input: { name: string; colour: string; emoji: string }): Promise<Member> {
  return send<Member>('/api/members', { method: 'POST', body: JSON.stringify(input) });
}

export function saveRanking(input: { memberId: string; cocktailId: string } & RankingPatch): Promise<Ranking> {
  return send<Ranking>('/api/rankings', { method: 'PUT', body: JSON.stringify(input) });
}

export function createCocktail(input: {
  name: string;
  spirit: Spirit;
  description: string;
  sweeter: boolean;
  spiritsNote: string;
  createdBy: string;
}): Promise<Cocktail> {
  return send<Cocktail>('/api/cocktails', { method: 'POST', body: JSON.stringify(input) });
}

export function deleteCocktail(id: string): Promise<{ ok: boolean }> {
  return send<{ ok: boolean }>(`/api/cocktails/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
