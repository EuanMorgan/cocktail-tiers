import type { ReactNode } from 'react';
import { consensusFor } from '../../shared/consensus';
import { SPIRIT_LABEL, type Cocktail, type Member, type Ranking } from '../../shared/types';
import { Avatar } from './Avatar';
import { Glass } from './Glass';

export function CocktailHeading({ cocktail }: { cocktail: Cocktail }) {
  const facts = [
    cocktail.spiritsNote ?? SPIRIT_LABEL[cocktail.spirit],
    cocktail.sweeter ? 'sweeter' : null,
    cocktail.custom ? 'added by the house' : null,
  ].filter(Boolean);
  return (
    <header className="sheet__head">
      <Glass cocktail={cocktail} />
      <div>
        <h2>{cocktail.name}</h2>
        <p className="muted">{facts.join(', ')}</p>
      </div>
      {cocktail.description ? <p className="sheet__desc">{cocktail.description}</p> : null}
    </header>
  );
}

export function HouseVerdict({ rankings }: { rankings: Ranking[] }) {
  const consensus = consensusFor(rankings);
  return (
    <p className="verdict">
      {consensus.tier ? (
        <>
          House consensus <TierBadge tier={consensus.tier} />
        </>
      ) : (
        'Nobody has ranked this yet'
      )}
      {consensus.divisive ? <span className="tag">Divisive</span> : null}
    </p>
  );
}

export function NoteRow({ member, ranking, you }: { member: Member; ranking?: Ranking; you?: boolean }) {
  const note = ranking?.note.trim();
  return (
    <li>
      <Avatar member={member} size={34} />
      <div>
        <strong>
          {member.name}
          {you ? ' (you)' : ''}
        </strong>
        <p className={note ? undefined : 'muted'}>{note || 'No tasting note'}</p>
      </div>
      <TierBadge tier={ranking?.tier ?? null} />
    </li>
  );
}

function TierBadge({ tier }: { tier: Ranking['tier'] }): ReactNode {
  return (
    <span className="tier-badge" data-tier={tier ?? 'none'}>
      {tier ?? '–'}
      {tier ? null : <span className="sr-only">Not ranked</span>}
    </span>
  );
}
