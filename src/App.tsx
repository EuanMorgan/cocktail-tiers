import { useEffect, useMemo, useState } from 'react';
import type { RankingPatch, Tier } from '../shared/types';
import { AddCocktailSheet } from './components/AddCocktailSheet';
import { Avatar } from './components/Avatar';
import { HouseSheet } from './components/HouseSheet';
import { MemberSwitcher } from './components/MemberSwitcher';
import { RankSheet } from './components/RankSheet';
import { ShoppingStrip } from './components/ShoppingStrip';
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
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3400);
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
    setToast(error instanceof Error ? error.message : 'Something went wrong.');
  }

  if (house.error && !house.state) {
    return (
      <main className="error-screen">
        <div>
          <p className="eyebrow">The House Bar</p>
          <h1>The bar isn&apos;t answering</h1>
          <p className="lede">{house.error}</p>
          <button type="button" className="btn-primary btn-inline" onClick={house.retry}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!house.state) {
    return (
      <main className="boot">
        <div>
          <div className="boot__mark" aria-hidden="true">
            🍸
          </div>
          <p>Pouring the ledger…</p>
        </div>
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
  const watched = members.find((member) => member.id === houseView);

  async function save(cocktailId: string, patch: RankingPatch) {
    try {
      await house.saveRanking(cocktailId, patch);
    } catch (error) {
      notify(error);
      throw error;
    }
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
    <div className="shell">
      <header className="top">
        <div className="brand-row">
          <div>
            <p className="eyebrow">
              <span className={`live-dot is-${house.live}`} data-testid="live-status" data-live={house.live}>
                <span className="sr-only">{house.live === 'live' ? 'Live' : 'Reconnecting'}</span>
              </span>
              Bartesian ledger
            </p>
            <h1>The House Bar</h1>
          </div>
          <button type="button" className="me-chip" onClick={() => setSwitching(true)} data-testid="switch-member">
            <Avatar member={me} size={32} />
            <span className="me-chip__name">{me.name}</span>
            <span aria-hidden="true">▾</span>
          </button>
        </div>
        <div className="tabs" role="tablist" aria-label="Whose list">
          <button
            type="button"
            role="tab"
            id="tab-mine"
            aria-selected={tab === 'mine'}
            data-testid="tab-mine"
            onClick={() => setTab('mine')}
          >
            My list
          </button>
          <button
            type="button"
            role="tab"
            id="tab-house"
            aria-selected={tab === 'house'}
            data-testid="tab-house"
            onClick={() => setTab('house')}
          >
            House
          </button>
        </div>
        {tab === 'house' ? (
          <div className="pills house-pills" role="group" aria-label="Whose rankings">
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
      </header>

      <p className="hint">
        {editable
          ? 'Tap a cocktail to rank it, or hold and drag it into a tier.'
          : houseView === 'consensus'
            ? 'Tap a cocktail to read every tasting note.'
            : `${watched?.name ?? 'This'} list, with their notes.`}
      </p>
      {tab === 'house' && members.length < 2 ? (
        <p className="invite">Open this page on another phone and pick a name. Their rankings will show up here.</p>
      ) : null}
      {tab === 'house' && view.type === 'consensus' ? (
        <ShoppingStrip cocktails={cocktails} rankings={house.state.rankings} onOpen={setOpenId} />
      ) : null}
      <TierBoard
        cocktails={cocktails}
        rankings={house.state.rankings}
        members={members}
        view={view}
        editable={editable}
        onOpen={setOpenId}
        onAdd={editable ? () => setAdding(true) : undefined}
        onMove={(cocktailId, tier: Tier | null) => {
          void save(cocktailId, { tier }).catch(() => undefined);
        }}
      />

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
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
