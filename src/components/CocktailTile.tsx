import { useDraggable } from '@dnd-kit/core';
import { TIER_LABEL, type Placement } from '../../shared/consensus';
import { SPIRIT_LABEL, TIERS, type Cocktail, type Member, type Tier } from '../../shared/types';
import { Avatar } from './Avatar';
import { Glass } from './Glass';

export interface Vote {
  member: Member;
  tier: Tier;
}

interface TileProps {
  cocktail: Cocktail;
  placement: Placement;
  votes: Vote[];
  onOpen: (id: string) => void;
}

export function CocktailTile({ cocktail, placement, votes, onOpen }: TileProps) {
  return (
    <div className="tile" data-card={cocktail.id}>
      <TileButton cocktail={cocktail} placement={placement} votes={votes} onOpen={onOpen} />
    </div>
  );
}

export function DraggableTile({ onRank, ...props }: TileProps & { onRank?: (id: string, tier: Tier) => void }) {
  const { cocktail } = props;
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: cocktail.id });
  return (
    <div
      ref={setNodeRef}
      className={isDragging ? 'tile is-editable is-dragging' : 'tile is-editable'}
      data-card={cocktail.id}
      {...listeners}
    >
      <TileButton {...props} describe={Boolean(onRank)} />
      {onRank ? (
        <div className="quick" role="group" aria-label={`Rank ${cocktail.name}`}>
          {TIERS.map((tier) => (
            <button
              key={tier}
              type="button"
              data-tier={tier}
              data-testid={`quick-${cocktail.id}-${tier}`}
              aria-label={`${tier}, ${TIER_LABEL[tier]}`}
              title={TIER_LABEL[tier]}
              onClick={() => onRank(cocktail.id, tier)}
            >
              {tier}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function TileButton({ cocktail, placement, votes, onOpen, describe = false }: TileProps & { describe?: boolean }) {
  return (
    <button
      type="button"
      className="tile__main"
      data-testid={`card-${cocktail.id}`}
      onClick={() => onOpen(cocktail.id)}
    >
      <Glass cocktail={cocktail} />
      <span className="tile__text">
        <span className="tile__name">{cocktail.name}</span>
        {describe ? (
          <span className="tile__sub">{cocktail.description || SPIRIT_LABEL[cocktail.spirit]}</span>
        ) : null}
        {placement.note ? <span className="tile__note">{placement.note}</span> : null}
        {placement.divisive ? <span className="tag">Divisive</span> : null}
      </span>
      {votes.length > 0 ? (
        <span className="votes">
          {votes.map(({ member, tier }) => (
            <span key={member.id} className="vote">
              <Avatar member={member} size={22} />
              <span className="vote__name">{member.name}</span>
              <span className="vote__tier" data-tier={tier}>
                <span className="sr-only">ranked it </span>
                {tier}
              </span>
            </span>
          ))}
        </span>
      ) : null}
    </button>
  );
}
