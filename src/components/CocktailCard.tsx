import { useDraggable } from '@dnd-kit/core';
import type { Cocktail, Member, Tier } from '../../shared/types';
import { SPIRIT_LABEL } from '../../shared/types';
import { Avatar } from './Avatar';

let blockClicksUntil = 0;

export function suppressCardClick(): void {
  blockClicksUntil = Date.now() + 400;
}

function CardBody({
  cocktail,
  tier,
  note,
  divisive,
  pips,
}: {
  cocktail: Cocktail;
  tier: Tier | null;
  note: string;
  divisive: boolean;
  pips: Member[];
}) {
  const shown = pips.slice(0, 4);
  const extra = pips.length - shown.length;
  return (
    <>
      <span className="card__top">
        <span className="card__spirit">{SPIRIT_LABEL[cocktail.spirit]}</span>
        {cocktail.sweeter ? <span className="card__tag">Sweeter</span> : null}
        {cocktail.custom ? <span className="card__tag">Added</span> : null}
      </span>
      <span className="card__name">{cocktail.name}</span>
      {note ? <span className="card__note">{note}</span> : null}
      {divisive || pips.length > 0 ? (
        <span className="card__foot">
          {divisive ? <span className="badge">Divisive</span> : null}
          {pips.length > 0 ? (
            <span className="pips">
              {shown.map((member) => (
                <Avatar key={member.id} member={member} size={22} />
              ))}
              {extra > 0 ? <span className="pip-more">+{extra}</span> : null}
            </span>
          ) : null}
        </span>
      ) : null}
      <span className="sr-only">
        {tier ? `Tier ${tier}` : 'Unranked'}
        {divisive ? ', divisive' : ''}
        {pips.length > 0 ? `, ranked by ${pips.map((member) => member.name).join(', ')}` : ''}
      </span>
    </>
  );
}

export function CocktailCard({
  cocktail,
  tier,
  note,
  divisive,
  pips,
  mode,
  onOpen,
}: {
  cocktail: Cocktail;
  tier: Tier | null;
  note: string;
  divisive: boolean;
  pips: Member[];
  mode: 'static' | 'drag' | 'overlay';
  onOpen: (id: string) => void;
}) {
  if (mode === 'drag') {
    return (
      <DraggableCard
        cocktail={cocktail}
        tier={tier}
        note={note}
        divisive={divisive}
        pips={pips}
        onOpen={onOpen}
      />
    );
  }
  const className = mode === 'overlay' ? 'card is-overlay' : 'card';
  if (mode === 'overlay') {
    return (
      <div className={className} data-spirit={cocktail.spirit}>
        <CardBody cocktail={cocktail} tier={tier} note={note} divisive={divisive} pips={pips} />
      </div>
    );
  }
  return (
    <button
      type="button"
      className={className}
      data-spirit={cocktail.spirit}
      data-testid={`card-${cocktail.id}`}
      onClick={() => onOpen(cocktail.id)}
    >
      <CardBody cocktail={cocktail} tier={tier} note={note} divisive={divisive} pips={pips} />
    </button>
  );
}

function DraggableCard({
  cocktail,
  tier,
  note,
  divisive,
  pips,
  onOpen,
}: {
  cocktail: Cocktail;
  tier: Tier | null;
  note: string;
  divisive: boolean;
  pips: Member[];
  onOpen: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: cocktail.id });
  return (
    <button
      type="button"
      ref={setNodeRef}
      className={isDragging ? 'card is-editable is-dragging' : 'card is-editable'}
      data-spirit={cocktail.spirit}
      data-testid={`card-${cocktail.id}`}
      onClick={() => {
        if (Date.now() < blockClicksUntil) return;
        onOpen(cocktail.id);
      }}
      {...listeners}
      {...attributes}
    >
      <CardBody cocktail={cocktail} tier={tier} note={note} divisive={divisive} pips={pips} />
    </button>
  );
}
