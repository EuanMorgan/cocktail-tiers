import { TIER_SCORE } from '../../shared/consensus';
import type { Cocktail, Member, Ranking } from '../../shared/types';
import { CocktailHeading, HouseVerdict, NoteRow } from './CocktailDetails';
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
  const rows = members
    .map((member) => ({
      member,
      ranking: related.find((ranking) => ranking.memberId === member.id),
    }))
    .sort((a, b) => {
      const aScore = a.ranking?.tier ? TIER_SCORE[a.ranking.tier] : -1;
      const bScore = b.ranking?.tier ? TIER_SCORE[b.ranking.tier] : -1;
      if (aScore !== bScore) return bScore - aScore;
      return a.member.name.localeCompare(b.member.name, 'en-GB');
    });

  return (
    <Sheet label={cocktail.name} onClose={onClose}>
      <CocktailHeading cocktail={cocktail} />
      <HouseVerdict rankings={related} />
      <ul className="notes">
        {rows.map(({ member, ranking }) => (
          <NoteRow key={member.id} member={member} ranking={ranking} you={member.id === meId} />
        ))}
      </ul>
      <button type="button" className="btn-primary" onClick={onEditMine}>
        Change my ranking
      </button>
      {onDelete ? <DeleteFlavour name={cocktail.name} onDelete={onDelete} /> : null}
    </Sheet>
  );
}
