import { placementFor } from '../../shared/consensus';
import type { Cocktail, Ranking } from '../../shared/types';

export function HouseSummary({
  cocktails,
  rankings,
  onOpen,
}: {
  cocktails: Cocktail[];
  rankings: Ranking[];
  onOpen: (id: string) => void;
}) {
  const placed = cocktails
    .map((cocktail) => ({ cocktail, placement: placementFor(cocktail.id, rankings, { type: 'consensus' }) }))
    .sort((a, b) => a.cocktail.name.localeCompare(b.cocktail.name, 'en-GB'));
  const groups = [
    { title: 'Buy again', items: placed.filter((item) => item.placement.tier === 'S') },
    { title: 'Skip', items: placed.filter((item) => item.placement.tier === 'D') },
    { title: 'Divisive', items: placed.filter((item) => item.placement.divisive) },
  ].filter((group) => group.items.length > 0);
  if (groups.length === 0) return null;

  return (
    <dl className="summary" aria-label="House shopping list">
      {groups.map((group) => (
        <div key={group.title}>
          <dt>{group.title}</dt>
          <dd>
            {group.items.map(({ cocktail }) => (
              <button key={cocktail.id} type="button" onClick={() => onOpen(cocktail.id)}>
                {cocktail.name}
              </button>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
