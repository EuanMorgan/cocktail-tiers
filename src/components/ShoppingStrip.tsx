import { placementFor } from '../../shared/consensus';
import type { Cocktail, Ranking, Tier } from '../../shared/types';

export function ShoppingStrip({
  cocktails,
  rankings,
  onOpen,
}: {
  cocktails: Cocktail[];
  rankings: Ranking[];
  onOpen: (id: string) => void;
}) {
  const placed = cocktails.map((cocktail) => ({
    cocktail,
    placement: placementFor(cocktail.id, rankings, { type: 'consensus' }),
  }));
  const buy = placed.filter((item) => item.placement.tier === 'S').sort(byName);
  const skip = placed.filter((item) => item.placement.tier === 'D').sort(byName);
  const split = placed.filter((item) => item.placement.divisive);
  const tally = [
    buy.length ? `${buy.length} to buy again` : null,
    skip.length ? `${skip.length} to skip` : null,
    split.length ? `${split.length} divisive` : null,
  ].filter(Boolean);

  return (
    <section className="shopping" aria-label="House shopping list">
      <h2>The house list</h2>
      {tally.length === 0 ? (
        <p>Rank a few cocktails and the pods to buy again — or leave on the shelf — will settle here.</p>
      ) : (
        <>
          <p className="tally">{tally.join(' · ')}</p>
          <PodGroup title="Pods to buy again" tier="S" items={buy} onOpen={onOpen} />
          <PodGroup title="Pods to leave on the shelf" tier="D" items={skip} onOpen={onOpen} />
        </>
      )}
    </section>
  );
}

function byName(a: { cocktail: Cocktail }, b: { cocktail: Cocktail }) {
  return a.cocktail.name.localeCompare(b.cocktail.name, 'en-GB');
}

function PodGroup({
  title,
  tier,
  items,
  onOpen,
}: {
  title: string;
  tier: Tier;
  items: Array<{ cocktail: Cocktail }>;
  onOpen: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div className="pod-group">
      <h3>{title}</h3>
      <div className="pod-row">
        {items.map((item) => (
          <button key={item.cocktail.id} type="button" className="pod-chip" onClick={() => onOpen(item.cocktail.id)}>
            <span className="tier-letter tier-letter-tiny" data-tier={tier}>
              {tier}
            </span>
            {item.cocktail.name}
          </button>
        ))}
      </div>
    </div>
  );
}
