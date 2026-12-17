import { TIER_LABEL, TIER_SCORE, consensusFor } from '../../shared/consensus';
import { SPIRIT_LABEL, type Cocktail, type Member, type Ranking, type Tier } from '../../shared/types';
import { Avatar } from './Avatar';
import { DeleteFlavour } from './DeleteFlavour';
import { Sheet } from './Sheet';

export function HouseSheet({
  cocktail,
  meId,
  members,
  rankings,
  onClose,
  onEditMine,
  onDelete,
}: {
  cocktail: Cocktail;
  meId: string;
  members: Member[];
  rankings: Ranking[];
  onClose: () => void;
  onEditMine: () => void;
  onDelete?: () => Promise<void>;
}) {
  const related = rankings.filter((ranking) => ranking.cocktailId === cocktail.id);
  const consensus = consensusFor(related);
  const rows = members
    .map((member) => ({
      member,
      ranking: related.find((ranking) => ranking.memberId === member.id) ?? null,
    }))
    .sort((a, b) => {
      const aScore = a.ranking?.tier ? TIER_SCORE[a.ranking.tier] : -1;
      const bScore = b.ranking?.tier ? TIER_SCORE[b.ranking.tier] : -1;
      if (aScore !== bScore) return bScore - aScore;
      return a.member.name.localeCompare(b.member.name, 'en-GB');
    });

  return (
    <Sheet label={cocktail.name} onClose={onClose}>
      <p className="sheet-kicker">
        <span>{SPIRIT_LABEL[cocktail.spirit]}</span>
        {cocktail.sweeter ? <span>Sweeter</span> : null}
        {cocktail.custom ? <span>Added</span> : null}
        {cocktail.spiritsNote ? <span>{cocktail.spiritsNote}</span> : null}
      </p>
      <h2>{cocktail.name}</h2>
      {cocktail.description ? <p className="sheet-desc">{cocktail.description}</p> : null}
      <p className="consensus-line">
        {consensus.tier ? (
          <>
            House consensus <strong className={`tier-pill tier-${consensus.tier}`}>{consensus.tier}</strong>
            <span className="consensus-hint">{TIER_LABEL[consensus.tier]}</span>
          </>
        ) : (
          'No house ranking yet'
        )}
        {consensus.divisive ? <span className="badge">Divisive</span> : null}
      </p>
      {consensus.divisive ? (
        <p className="split-note">The house is spread across very different tiers.</p>
      ) : null}
      <ul className="notes">
        {rows.map((row) => {
          const tier: Tier | null = row.ranking?.tier ?? null;
          const text = row.ranking?.note.trim() ?? '';
          const you = row.member.id === meId;
          return (
            <li key={row.member.id} className={you ? 'is-you' : undefined}>
              <Avatar member={row.member} size={36} />
              <div>
                <div className="who">
                  <strong>{row.member.name}</strong>
                  {you ? <em className="you-tag">You</em> : null}
                </div>
                <p className={text ? undefined : 'is-empty'}>{text || 'No tasting note'}</p>
              </div>
              <span className={`tier-pill tier-${tier ?? 'none'}`}>{tier ?? '–'}</span>
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn-text" onClick={onEditMine}>
        Change my ranking
      </button>
      {onDelete ? <DeleteFlavour name={cocktail.name} onDelete={onDelete} /> : null}
    </Sheet>
  );
}
