import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useMemo, useState } from 'react';
import { TIER_LABEL, dropIdForTier, placementFor, tierFromDropId, type ViewMode } from '../../shared/consensus';
import { SPIRIT_LABEL, SPIRITS, TIERS, type Cocktail, type Member, type Ranking, type Spirit, type Tier } from '../../shared/types';
import { CocktailCard, suppressCardClick } from './CocktailCard';

const collisionDetection: CollisionDetection = (args) => {
  const pointerHits = pointerWithin(args);
  if (pointerHits.length > 0) return pointerHits;
  return rectIntersection(args);
};

const FILTERS: Array<{ id: Spirit | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  ...SPIRITS.map((spirit) => ({ id: spirit, label: SPIRIT_LABEL[spirit] })),
];

function dropLabel(id: string): string {
  const tier = tierFromDropId(id);
  if (tier === undefined) return 'the list';
  if (tier === null) return 'Unranked';
  return `${tier}, ${TIER_LABEL[tier]}`;
}

export function TierBoard({
  cocktails,
  rankings,
  members,
  view,
  editable,
  onMove,
  onOpen,
  onAdd,
}: {
  cocktails: Cocktail[];
  rankings: Ranking[];
  members: Member[];
  view: ViewMode;
  editable: boolean;
  onMove: (cocktailId: string, tier: Tier | null) => void;
  onOpen: (cocktailId: string) => void;
  onAdd?: () => void;
}) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [spirit, setSpirit] = useState<Spirit | 'all'>('all');
  const [query, setQuery] = useState('');

  const placed = useMemo(
    () =>
      cocktails.map((cocktail) => ({
        cocktail,
        placement: placementFor(cocktail.id, rankings, view),
      })),
    [cocktails, rankings, view],
  );

  const byTier = (tier: Tier | null) =>
    placed
      .filter((item) => item.placement.tier === tier)
      .sort((a, b) => a.cocktail.name.localeCompare(b.cocktail.name, 'en-GB'));

  const unranked = placed
    .filter((item) => item.placement.tier === null)
    .sort((a, b) => a.cocktail.sortOrder - b.cocktail.sortOrder || a.cocktail.name.localeCompare(b.cocktail.name, 'en-GB'));

  const needle = query.trim().toLowerCase();
  const visibleUnranked = unranked.filter((item) => {
    if (spirit !== 'all' && item.cocktail.spirit !== spirit) return false;
    if (!needle) return true;
    const haystack = `${item.cocktail.name} ${item.cocktail.description} ${item.cocktail.spiritsNote ?? ''}`.toLowerCase();
    return haystack.includes(needle);
  });

  const active = placed.find((item) => item.cocktail.id === activeId) ?? null;
  const nameOf = (id: string | number) => cocktails.find((cocktail) => cocktail.id === String(id))?.name ?? 'Cocktail';

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
    document.body.classList.add('is-dragging');
  }

  function finishDrag(event: DragEndEvent, commit: boolean) {
    const moved = Math.hypot(event.delta.x, event.delta.y) > 8;
    if (moved) suppressCardClick();
    setActiveId(null);
    document.body.classList.remove('is-dragging');
    if (!commit || !editable || !event.over) return;
    const nextTier = tierFromDropId(String(event.over.id));
    if (nextTier === undefined) return;
    const cocktailId = String(event.active.id);
    const current = placementFor(cocktailId, rankings, view).tier;
    if (current === nextTier) return;
    onMove(cocktailId, nextTier);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragEnd={(event) => finishDrag(event, true)}
      onDragCancel={(event) => finishDrag(event, false)}
      accessibility={{
        announcements: {
          onDragStart({ active: dragged }) {
            return `Picked up ${nameOf(dragged.id)}.`;
          },
          onDragOver({ over }) {
            if (!over) return 'Moving.';
            return `Over ${dropLabel(String(over.id))}.`;
          },
          onDragEnd({ active: dragged, over }) {
            const name = nameOf(dragged.id);
            if (!over) return `${name} dropped.`;
            return `${name} moved to ${dropLabel(String(over.id))}.`;
          },
          onDragCancel({ active: dragged }) {
            return `Cancelled moving ${nameOf(dragged.id)}.`;
          },
        },
      }}
    >
      <div className="ledger">
        {TIERS.map((tier) => (
          <TierRow
            key={tier}
            tier={tier}
            items={byTier(tier)}
            members={members}
            editable={editable}
            onOpen={onOpen}
          />
        ))}
        <UnrankedPool
          items={visibleUnranked}
          total={unranked.length}
          members={members}
          editable={editable}
          spirit={spirit}
          query={query}
          onSpirit={setSpirit}
          onQuery={setQuery}
          onOpen={onOpen}
          onAdd={onAdd}
        />
      </div>
      <DragOverlay>
        {active ? (
          <div className="overlay-card">
            <CocktailCard
              mode="overlay"
              cocktail={active.cocktail}
              tier={active.placement.tier}
              note={active.placement.note}
              divisive={active.placement.divisive}
              pips={members.filter((member) => active.placement.pipIds.includes(member.id))}
              onOpen={onOpen}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function TierRow({
  tier,
  items,
  members,
  editable,
  onOpen,
}: {
  tier: Tier;
  items: Array<{ cocktail: Cocktail; placement: ReturnType<typeof placementFor> }>;
  members: Member[];
  editable: boolean;
  onOpen: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dropIdForTier(tier) });
  return (
    <section
      ref={setNodeRef}
      className={isOver ? 'tier-row is-over' : 'tier-row'}
      data-tier={tier}
      data-testid={`tier-${tier}`}
      aria-label={`${tier}, ${TIER_LABEL[tier]}`}
    >
      <header className="tier-row__head">
        <span className="tier-letter">{tier}</span>
        <span className="tier-row__label">{TIER_LABEL[tier]}</span>
        <span className="tier-row__count">{items.length > 0 ? items.length : ''}</span>
      </header>
      {items.length === 0 ? (
        <p className="tier-empty">{editable ? 'Drop here' : 'None yet'}</p>
      ) : (
        <div className="tier-row__scroller">
          {items.map((item) => (
            <CocktailCard
              key={item.cocktail.id}
              mode={editable ? 'drag' : 'static'}
              cocktail={item.cocktail}
              tier={item.placement.tier}
              note={item.placement.note}
              divisive={item.placement.divisive}
              pips={members.filter((member) => item.placement.pipIds.includes(member.id))}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function UnrankedPool({
  items,
  total,
  members,
  editable,
  spirit,
  query,
  onSpirit,
  onQuery,
  onOpen,
  onAdd,
}: {
  items: Array<{ cocktail: Cocktail; placement: ReturnType<typeof placementFor> }>;
  total: number;
  members: Member[];
  editable: boolean;
  spirit: Spirit | 'all';
  query: string;
  onSpirit: (spirit: Spirit | 'all') => void;
  onQuery: (query: string) => void;
  onOpen: (id: string) => void;
  onAdd?: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dropIdForTier(null) });
  const filtered = spirit !== 'all' || query.trim().length > 0;
  return (
    <section ref={setNodeRef} className={isOver ? 'pool is-over' : 'pool'} data-testid="tier-unranked" aria-label="Unranked">
      <header className="pool__head">
        <h2>
          Unranked <span>{filtered ? `${items.length} of ${total}` : total}</span>
        </h2>
        {onAdd ? (
          <button type="button" className="text-add" data-testid="add-flavour" onClick={onAdd}>
            Add flavour
          </button>
        ) : null}
      </header>
      <div className="pills" role="group" aria-label="Filter by spirit">
        {FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            className="pill"
            aria-pressed={spirit === filter.id}
            onClick={() => onSpirit(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <div className="search">
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search flavours"
          aria-label="Search flavours"
          enterKeyHint="search"
        />
        {query ? (
          <button type="button" className="search__clear" onClick={() => onQuery('')} aria-label="Clear search">
            Clear
          </button>
        ) : null}
      </div>
      {items.length === 0 ? (
        <p className="tier-empty">{total === 0 ? 'Nothing waiting in the pool.' : 'No unranked cocktails match.'}</p>
      ) : (
        <div className="pool__grid">
          {items.map((item) => (
            <CocktailCard
              key={item.cocktail.id}
              mode={editable ? 'drag' : 'static'}
              cocktail={item.cocktail}
              tier={null}
              note={item.placement.note}
              divisive={false}
              pips={members.filter((member) => item.placement.pipIds.includes(member.id))}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
    </section>
  );
}
