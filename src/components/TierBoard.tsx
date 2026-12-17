import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type Modifier,
} from '@dnd-kit/core';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  TIER_LABEL,
  TIER_SCORE,
  dropIdForTier,
  placementFor,
  tierFromDropId,
  type Placement,
  type ViewMode,
} from '../../shared/consensus';
import { SPIRIT_LABEL, SPIRITS, TIERS, type Cocktail, type Member, type Ranking, type Spirit, type Tier } from '../../shared/types';
import { CocktailTile, DraggableTile, type Vote } from './CocktailTile';
import { Glass } from './Glass';

interface Item {
  cocktail: Cocktail;
  placement: Placement;
  votes: Vote[];
}

interface Point {
  x: number;
  y: number;
}

const DOCK_PREFIX = 'dock-';

// Asking the browser what is under the pointer stays right for the fixed dock and while the page scrolls.
// dnd-kit's cached rectangles drift in both cases.
const underPointer: CollisionDetection = ({ pointerCoordinates }) => {
  if (!pointerCoordinates) return [];
  const id = document
    .elementFromPoint(pointerCoordinates.x, pointerCoordinates.y)
    ?.closest<HTMLElement>('[data-drop]')?.dataset.drop;
  return id ? [{ id }] : [];
};

function pointOf(event: Event): Point {
  const source = 'touches' in event ? (event as TouchEvent).touches[0] : (event as MouseEvent);
  return { x: source?.clientX ?? 0, y: source?.clientY ?? 0 };
}

// Below this width the pool sits under the tiers and the dock replaces edge scrolling. Matches index.css.
const isStacked = () => window.matchMedia('(max-width: 899px)').matches;

/** Keeps the pool still on screen when tiers above it grow, so the next cocktail lands under the same thumb. */
function useSteadyPool(pool: RefObject<HTMLElement | null>, viewKey: string) {
  const before = pool.current?.getBoundingClientRect().top;
  const lastView = useRef(viewKey);
  useLayoutEffect(() => {
    const sameView = lastView.current === viewKey;
    lastView.current = viewKey;
    if (!sameView || before === undefined || !pool.current) return;
    if (before > window.innerHeight / 2) return;
    const shift = pool.current.getBoundingClientRect().top - before;
    if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' });
  });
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
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [stacked, setStacked] = useState(isStacked);
  const [spirit, setSpirit] = useState<Spirit | 'all'>('all');
  const [query, setQuery] = useState('');
  const poolRef = useRef<HTMLElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const grab = useRef<{ start: Point; offset: Point }>({ start: { x: 0, y: 0 }, offset: { x: 0, y: 0 } });
  const landing = useRef<{ id: string; at: Point } | null>(null);
  const lastQuickRank = useRef(0);

  useSteadyPool(poolRef, view.type === 'member' ? view.memberId : view.type);

  useLayoutEffect(() => {
    const landed = landing.current;
    landing.current = null;
    if (!landed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = document.querySelector<HTMLElement>(`[data-card="${CSS.escape(landed.id)}"]`);
    if (!card) return;
    const box = card.getBoundingClientRect();
    const x = landed.at.x - (box.left + box.width / 2);
    const y = landed.at.y - (box.top + box.height / 2);
    card.animate(
      [
        { transform: `translate(${x}px, ${y}px)`, position: 'relative', zIndex: 5 },
        { transform: 'none', position: 'relative', zIndex: 5 },
      ],
      { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }, [activeId]);

  useEffect(() => () => document.body.classList.remove('is-dragging'), []);

  const items: Item[] = cocktails.map((cocktail) => ({
    cocktail,
    placement: placementFor(cocktail.id, rankings, view),
    votes: view.type === 'consensus' ? votesFor(cocktail.id, rankings, members) : [],
  }));
  const ranked = items
    .filter((item) => item.placement.tier !== null)
    .sort((a, b) => a.cocktail.name.localeCompare(b.cocktail.name, 'en-GB'));
  const unranked = items.filter((item) => item.placement.tier === null);
  const needle = query.trim().toLowerCase();
  const visible = unranked.filter(({ cocktail }) => {
    if (spirit !== 'all' && cocktail.spirit !== spirit) return false;
    return `${cocktail.name} ${cocktail.description} ${cocktail.spiritsNote ?? ''}`.toLowerCase().includes(needle);
  });
  const active = items.find((item) => item.cocktail.id === activeId) ?? null;
  const nameOf = (id: string | number) => cocktails.find((cocktail) => cocktail.id === id)?.name ?? 'Cocktail';

  const underFinger: Modifier = ({ transform }) => {
    const margin = (labelRef.current?.offsetWidth ?? 0) / 2 + 8;
    const { start, offset } = grab.current;
    const x = Math.min(Math.max(start.x + transform.x, margin), document.documentElement.clientWidth - margin);
    return { ...transform, x: x - start.x + offset.x, y: transform.y + offset.y };
  };

  function onDragStart({ active: dragged, activatorEvent }: DragStartEvent) {
    const point = pointOf(activatorEvent);
    const card = document.querySelector(`[data-card="${CSS.escape(String(dragged.id))}"]`);
    const box = card?.getBoundingClientRect();
    grab.current = { start: point, offset: { x: point.x - (box?.left ?? 0), y: point.y - (box?.top ?? 0) } };
    setStacked(isStacked());
    setActiveId(String(dragged.id));
    document.body.classList.add('is-dragging');
  }

  function endDrag() {
    setActiveId(null);
    document.body.classList.remove('is-dragging');
  }

  function onDragEnd({ active: dragged, delta, over }: DragEndEvent) {
    endDrag();
    const id = String(dragged.id);
    const tier = over ? tierFromDropId(String(over.id).replace(DOCK_PREFIX, '')) : undefined;
    const fromDock = over ? String(over.id).startsWith(DOCK_PREFIX) : false;
    if (!fromDock) {
      const { start } = grab.current;
      landing.current = { id, at: { x: start.x + delta.x, y: start.y + delta.y } };
    }
    if (tier === undefined || tier === placementFor(id, rankings, view).tier) return;
    onMove(id, tier);
  }

  function quickRank(id: string, tier: Tier) {
    // The next cocktail slides under the same thumb, so a double tap would rank it too.
    if (Date.now() - lastQuickRank.current < 350) return;
    lastQuickRank.current = Date.now();
    onMove(id, tier);
  }

  const tile = (item: Item) =>
    editable ? (
      <DraggableTile
        key={item.cocktail.id}
        {...item}
        onOpen={onOpen}
        onRank={item.placement.tier === null ? quickRank : undefined}
      />
    ) : (
      <CocktailTile key={item.cocktail.id} {...item} onOpen={onOpen} />
    );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={underPointer}
      autoScroll={
        stacked
          ? false
          : { threshold: { x: 0, y: 0.12 }, canScroll: (element) => element === document.scrollingElement }
      }
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={endDrag}
      accessibility={{
        announcements: {
          onDragStart: ({ active: dragged }) => `Picked up ${nameOf(dragged.id)}.`,
          onDragOver: ({ over }) => (over ? `Over ${dropLabel(String(over.id))}.` : 'Not over a tier.'),
          onDragEnd: ({ active: dragged, over }) =>
            over ? `${nameOf(dragged.id)} moved to ${dropLabel(String(over.id))}.` : `${nameOf(dragged.id)} put back.`,
          onDragCancel: ({ active: dragged }) => `${nameOf(dragged.id)} put back.`,
        },
      }}
    >
      {editable && unranked.length > 0 ? (
        <p className="progress">
          {ranked.length} of {items.length} ranked
          <button
            type="button"
            className="btn-text"
            onClick={() => poolRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            Rank the other {unranked.length}
          </button>
        </p>
      ) : null}
      <div className="board" data-view={view.type}>
        <div className="tiers">
          {TIERS.map((tier) => {
            const inTier = ranked.filter((item) => item.placement.tier === tier);
            return (
              <TierRow key={tier} tier={tier} count={inTier.length}>
                {inTier.map(tile)}
              </TierRow>
            );
          })}
        </div>
        <Pool poolRef={poolRef}>
          <header className="pool__head">
            <h2>Unranked</h2>
            <span className="count">
              {visible.length === unranked.length ? unranked.length : `${visible.length} of ${unranked.length}`}
            </span>
            {onAdd ? (
              <button type="button" className="btn-text" data-testid="add-flavour" onClick={onAdd}>
                Add flavour
              </button>
            ) : null}
          </header>
          {unranked.length > 0 ? (
            <div className="filters">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search flavours"
                aria-label="Search flavours"
                enterKeyHint="search"
              />
              <select
                value={spirit}
                onChange={(event) => setSpirit(event.target.value as Spirit | 'all')}
                aria-label="Filter by spirit"
              >
                <option value="all">All spirits</option>
                {SPIRITS.map((option) => (
                  <option key={option} value={option}>
                    {SPIRIT_LABEL[option]}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {visible.length > 0 ? (
            <div className="tiles">{visible.map(tile)}</div>
          ) : (
            <p className="empty">{unranked.length === 0 ? 'Every cocktail has a tier.' : 'No unranked cocktails match.'}</p>
          )}
        </Pool>
      </div>
      {editable ? (
        <div className="dock" aria-hidden="true">
          {[...TIERS, null].map((tier) => (
            <DockTarget key={tier ?? 'unranked'} tier={tier} />
          ))}
        </div>
      ) : null}
      <DragOverlay dropAnimation={null} modifiers={[underFinger]} className="drag-layer">
        {active ? (
          <div className="dragged" ref={labelRef}>
            <Glass cocktail={active.cocktail} />
            <span className="tile__name">{active.cocktail.name}</span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function votesFor(cocktailId: string, rankings: Ranking[], members: Member[]): Vote[] {
  return members
    .flatMap((member) => {
      const tier = rankings.find((item) => item.cocktailId === cocktailId && item.memberId === member.id)?.tier;
      return tier ? [{ member, tier }] : [];
    })
    .sort((a, b) => TIER_SCORE[b.tier] - TIER_SCORE[a.tier]);
}

function dropLabel(id: string): string {
  const tier = tierFromDropId(id.replace(DOCK_PREFIX, ''));
  return tier ? `${tier}, ${TIER_LABEL[tier]}` : 'Unranked';
}

function TierRow({ tier, count, children }: { tier: Tier; count: number; children: ReactNode }) {
  const id = dropIdForTier(tier);
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section
      ref={setNodeRef}
      className={isOver ? 'tier is-over' : 'tier'}
      data-tier={tier}
      data-drop={id}
      data-testid={`tier-${tier}`}
      aria-label={`${tier}, ${TIER_LABEL[tier]}`}
    >
      <span className="tier__letter" aria-hidden="true">
        {tier}
      </span>
      <div className="tier__body">
        <p className="tier__label">
          {TIER_LABEL[tier]}
          {count > 0 ? <span className="count">{count}</span> : null}
        </p>
        {count > 0 ? <div className="tiles">{children}</div> : null}
      </div>
    </section>
  );
}

function Pool({ poolRef, children }: { poolRef: RefObject<HTMLElement | null>; children: ReactNode }) {
  const id = dropIdForTier(null);
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section
      ref={(node) => {
        poolRef.current = node;
        setNodeRef(node);
      }}
      className={isOver ? 'pool is-over' : 'pool'}
      data-drop={id}
      data-testid="tier-unranked"
      aria-label="Unranked"
    >
      {children}
    </section>
  );
}

function DockTarget({ tier }: { tier: Tier | null }) {
  const id = `${DOCK_PREFIX}${dropIdForTier(tier)}`;
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={isOver ? 'dock__target is-over' : 'dock__target'}
      data-tier={tier ?? 'none'}
      data-drop={id}
      data-testid={`dock-${tier ?? 'unranked'}`}
    >
      <strong>{tier ?? '–'}</strong>
      <small>{tier ? TIER_LABEL[tier].split(' / ')[0] : 'Unrank'}</small>
    </div>
  );
}
