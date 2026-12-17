import { useEffect, useMemo, useState } from 'react';
import { placementFor } from '../shared/consensus';
import type { RankingPatch, Tier } from '../shared/types';
import { AddCocktailSheet } from './components/AddCocktailSheet';
import { Avatar } from './components/Avatar';
import { HouseSheet } from './components/HouseSheet';
import { HouseSummary } from './components/HouseSummary';
import { MemberSwitcher } from './components/MemberSwitcher';
import { RankSheet } from './components/RankSheet';
import { TierBoard } from './components/TierBoard';
import { Welcome } from './components/Welcome';
import { useHouse } from './useHouse';

export function App() {
  const house = useHouse();
  const [tab, setTab] = useState<'mine' | 'house'>('mine');
  const [houseView, setHouseView] = useState<string>('consensus');
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const members = useMemo(() => {
    if (!house.state) return [];
    return [...house.state.members].sort(
      (a, b) => a.createdAt.localeCompare(b.createdAt) || a.name.localeCompare(b.name, 'en-GB'),
    );
  }, [house.state]);

  const cocktails = useMemo(() => {
    if (!house.state) return [];
    return [...house.state.cocktails].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'en-GB'),
    );
  }, [house.state]);

  useEffect(() => {
    if (houseView !== 'consensus' && !members.some((member) => member.id === houseView)) {
      setHouseView('consensus');
    }
  }, [houseView, members]);

  useEffect(() => {
    if (openId && house.state && !house.state.cocktails.some((cocktail) => cocktail.id === openId)) {
      setOpenId(null);
    }
  }, [openId, house.state]);

  function notify(error: unknown) {
    setToast({ text: error instanceof Error ? error.message : 'Something went wrong.' });
  }

  if (house.error && !house.state) {
    return (
      <main className="error-screen">
        <div>
          <h1>The bar isn&apos;t answering</h1>
          <p className="lede">{house.error}</p>
          <button type="button" className="btn-primary" onClick={house.retry}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!house.state) {
    return (
      <main className="boot">
        <p className="muted">Loading the bar…</p>
      </main>
    );
  }

  const me = members.find((member) => member.id === house.meId) ?? null;
  if (!me) {
    return (
      <Welcome
        members={members}
        onPick={house.setMeId}
        onCreate={async (input) => {
          const member = await house.addMember(input);
          house.setMeId(member.id);
        }}
      />
    );
  }

  const view =
    tab === 'mine'
      ? { type: 'member' as const, memberId: me.id }
      : houseView === 'consensus'
        ? { type: 'consensus' as const }
        : { type: 'member' as const, memberId: houseView };
  const editable = tab === 'mine';
  const openCocktail = cocktails.find((cocktail) => cocktail.id === openId) ?? null;
  const sheetOpen = Boolean(openCocktail) || adding || switching;

  function showTab(next: 'mine' | 'house') {
    setTab(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function save(cocktailId: string, patch: RankingPatch) {
    try {
      await house.saveRanking(cocktailId, patch);
    } catch (error) {
      notify(error);
      throw error;
    }
  }

  function move(cocktailId: string, tier: Tier | null) {
    const previous = placementFor(cocktailId, house.state?.rankings ?? [], view).tier;
    const name = cocktails.find((cocktail) => cocktail.id === cocktailId)?.name;
    setToast({
      text: tier ? `${name} is in ${tier}` : `${name} is unranked`,
      undo: () => {
        setToast(null);
        void save(cocktailId, { tier: previous }).catch(() => undefined);
      },
    });
    void save(cocktailId, { tier }).catch(() => undefined);
  }

  async function remove(cocktailId: string) {
    try {
      await house.removeCocktail(cocktailId);
      setOpenId(null);
    } catch (error) {
      notify(error);
    }
  }

  return (
    <>
      <div className="shell" inert={sheetOpen}>
        <header className="top">
          <h1>The House Bar</h1>
          <div className="segmented" role="group" aria-label="Whose list">
            <button type="button" aria-pressed={tab === 'mine'} data-testid="tab-mine" onClick={() => showTab('mine')}>
              My list
            </button>
            <button type="button" aria-pressed={tab === 'house'} data-testid="tab-house" onClick={() => showTab('house')}>
              House
            </button>
          </div>
          <button
            type="button"
            className="me-chip"
            onClick={() => setSwitching(true)}
            data-testid="switch-member"
            aria-label={`${me.name}, switch taster`}
          >
            <Avatar member={me} size={30} />
            <span>{me.name}</span>
          </button>
        </header>
        <p className="offline" role="status" data-testid="live-status" data-live={house.live}>
          {house.live === 'live' ? '' : 'Reconnecting. Rankings from other people may be out of date.'}
        </p>
        {tab === 'house' ? (
          <div className="people" role="group" aria-label="Whose rankings">
            <button
              type="button"
              className="pill"
              aria-pressed={houseView === 'consensus'}
              onClick={() => setHouseView('consensus')}
            >
              Consensus
            </button>
            {members.map((member) => (
              <button
                key={member.id}
                type="button"
                className="pill"
                aria-pressed={houseView === member.id}
                onClick={() => setHouseView(member.id)}
              >
                <span aria-hidden="true">{member.emoji}</span> {member.name}
                {member.id === me.id ? ' (you)' : ''}
              </button>
            ))}
          </div>
        ) : null}
        {tab === 'house' && members.length < 2 ? (
          <p className="muted">Open this page on another phone and pick a name. Their rankings will show up here.</p>
        ) : null}
        {view.type === 'consensus' ? (
          <HouseSummary cocktails={cocktails} rankings={house.state.rankings} onOpen={setOpenId} />
        ) : null}
        <TierBoard
          cocktails={cocktails}
          rankings={house.state.rankings}
          members={members}
          view={view}
          editable={editable}
          onOpen={setOpenId}
          onAdd={editable ? () => setAdding(true) : undefined}
          onMove={move}
        />
      </div>

      {openCocktail && tab === 'mine' ? (
        <RankSheet
          key={openCocktail.id}
          cocktail={openCocktail}
          meId={me.id}
          members={members}
          rankings={house.state.rankings}
          onClose={() => setOpenId(null)}
          onSave={(patch) => save(openCocktail.id, patch)}
          onDelete={openCocktail.custom ? () => remove(openCocktail.id) : undefined}
        />
      ) : null}
      {openCocktail && tab === 'house' ? (
        <HouseSheet
          key={openCocktail.id}
          cocktail={openCocktail}
          meId={me.id}
          members={members}
          rankings={house.state.rankings}
          onClose={() => setOpenId(null)}
          onEditMine={() => setTab('mine')}
          onDelete={openCocktail.custom ? () => remove(openCocktail.id) : undefined}
        />
      ) : null}
      {adding ? (
        <AddCocktailSheet
          onClose={() => setAdding(false)}
          onCreate={async (input) => {
            const cocktail = await house.addCocktail(input);
            setOpenId(cocktail.id);
          }}
        />
      ) : null}
      {switching ? (
        <MemberSwitcher
          members={members}
          meId={me.id}
          onClose={() => setSwitching(false)}
          onPick={(id) => {
            house.setMeId(id);
            setSwitching(false);
          }}
          onCreate={async (input) => {
            const member = await house.addMember(input);
            house.setMeId(member.id);
            setSwitching(false);
          }}
        />
      ) : null}
      {toast && !(toast.undo && sheetOpen) ? (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          {toast.undo ? (
            <button type="button" className="btn-text" onClick={toast.undo}>
              Undo
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
