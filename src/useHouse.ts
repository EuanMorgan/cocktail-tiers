import { useCallback, useEffect, useRef, useState } from 'react';
import { createCocktail, createMember, deleteCocktail, fetchState, saveRanking } from './api';
import type { Cocktail, HouseState, Member, Ranking, RankingPatch, ServerEvent, Spirit } from '../shared/types';

const STORAGE_KEY = 'housebar.memberId';

export type LiveStatus = 'live' | 'connecting';

function applyEvent(state: HouseState, event: ServerEvent): HouseState {
  if (event.type === 'member') {
    const exists = state.members.some((member) => member.id === event.member.id);
    return {
      ...state,
      members: exists
        ? state.members.map((member) => (member.id === event.member.id ? event.member : member))
        : [...state.members, event.member],
    };
  }
  if (event.type === 'cocktail') {
    const exists = state.cocktails.some((cocktail) => cocktail.id === event.cocktail.id);
    return {
      ...state,
      cocktails: exists
        ? state.cocktails.map((cocktail) => (cocktail.id === event.cocktail.id ? event.cocktail : cocktail))
        : [...state.cocktails, event.cocktail],
    };
  }
  if (event.type === 'cocktail-deleted') {
    return {
      ...state,
      cocktails: state.cocktails.filter((cocktail) => cocktail.id !== event.cocktailId),
      rankings: state.rankings.filter((ranking) => ranking.cocktailId !== event.cocktailId),
    };
  }
  const rest = state.rankings.filter(
    (ranking) => !(ranking.memberId === event.ranking.memberId && ranking.cocktailId === event.ranking.cocktailId),
  );
  return { ...state, rankings: [...rest, event.ranking] };
}

function optimistic(state: HouseState, memberId: string, cocktailId: string, patch: RankingPatch): HouseState {
  const existing = state.rankings.find((ranking) => ranking.memberId === memberId && ranking.cocktailId === cocktailId);
  const ranking: Ranking = {
    memberId,
    cocktailId,
    tier: patch.tier !== undefined ? patch.tier : (existing?.tier ?? null),
    note: patch.note !== undefined ? patch.note : (existing?.note ?? ''),
    updatedAt: new Date().toISOString(),
  };
  return applyEvent(state, { type: 'ranking', ranking });
}

export function useHouse() {
  const [state, setState] = useState<HouseState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<LiveStatus>('connecting');
  const [attempt, setAttempt] = useState(0);
  const [meId, setMeIdState] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const meIdRef = useRef(meId);
  meIdRef.current = meId;
  const queue = useRef(Promise.resolve());

  const setMeId = useCallback((id: string | null) => {
    setMeIdState(id);
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  }, []);

  const reload = useCallback(async () => {
    const next = await fetchState();
    setState(next);
    setError(null);
    return next;
  }, []);

  useEffect(() => {
    if (state && meId && !state.members.some((member) => member.id === meId)) {
      setMeId(null);
    }
  }, [state, meId, setMeId]);

  useEffect(() => {
    let stopped = false;
    let source: EventSource | null = null;
    let opened = false;

    const connect = () => {
      source = new EventSource('/api/events');
      source.onopen = () => {
        if (stopped) return;
        setLive('live');
        if (opened) void reload().catch(() => undefined);
        opened = true;
      };
      source.onmessage = (message) => {
        try {
          const event = JSON.parse(message.data) as ServerEvent | { type: 'hello' };
          if (event.type === 'hello') return;
          setState((prev) => (prev ? applyEvent(prev, event) : prev));
        } catch {
          // Ignore a malformed live event.
        }
      };
      source.onerror = () => {
        if (!stopped) setLive('connecting');
      };
    };

    void (async () => {
      try {
        await reload();
      } catch (loadError) {
        if (!stopped) {
          setError(loadError instanceof Error ? loadError.message : 'The bar is not answering.');
        }
        return;
      }
      if (!stopped) connect();
    })();

    return () => {
      stopped = true;
      source?.close();
    };
  }, [attempt, reload]);

  const saveRankingFor = useCallback(
    (cocktailId: string, patch: RankingPatch) => {
      const memberId = meIdRef.current;
      if (!memberId) return Promise.reject(new Error('Join the house first.'));
      setState((prev) => (prev ? optimistic(prev, memberId, cocktailId, patch) : prev));
      const run = async () => {
        try {
          const ranking = await saveRanking({ memberId, cocktailId, ...patch });
          setState((prev) => (prev ? applyEvent(prev, { type: 'ranking', ranking }) : prev));
        } catch (saveError) {
          await reload().catch(() => undefined);
          throw saveError;
        }
      };
      const next = queue.current.then(run, run);
      queue.current = next.then(
        () => undefined,
        () => undefined,
      );
      return next;
    },
    [reload],
  );

  const addMember = useCallback(async (input: { name: string; colour: string; emoji: string }) => {
    const member: Member = await createMember(input);
    setState((prev) => (prev ? applyEvent(prev, { type: 'member', member }) : prev));
    return member;
  }, []);

  const addCocktail = useCallback(
    async (input: { name: string; spirit: Spirit; description: string; sweeter: boolean; spiritsNote: string }) => {
      const memberId = meIdRef.current;
      if (!memberId) throw new Error('Join the house first.');
      const cocktail: Cocktail = await createCocktail({ ...input, createdBy: memberId });
      setState((prev) => (prev ? applyEvent(prev, { type: 'cocktail', cocktail }) : prev));
      return cocktail;
    },
    [],
  );

  const removeCocktail = useCallback(
    async (cocktailId: string) => {
      setState((prev) =>
        prev
          ? {
              ...prev,
              cocktails: prev.cocktails.filter((cocktail) => cocktail.id !== cocktailId),
              rankings: prev.rankings.filter((ranking) => ranking.cocktailId !== cocktailId),
            }
          : prev,
      );
      try {
        await deleteCocktail(cocktailId);
      } catch (removeError) {
        await reload().catch(() => undefined);
        throw removeError;
      }
    },
    [reload],
  );

  return {
    state,
    error,
    live,
    retry: () => setAttempt((value) => value + 1),
    meId,
    setMeId,
    saveRanking: saveRankingFor,
    addMember,
    addCocktail,
    removeCocktail,
  };
}
