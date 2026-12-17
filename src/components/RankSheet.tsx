import { useEffect, useRef, useState } from 'react';
import { TIER_LABEL } from '../../shared/consensus';
import { TIERS, type Cocktail, type Member, type Ranking, type RankingPatch, type Tier } from '../../shared/types';
import { CocktailHeading, HouseVerdict, NoteRow } from './CocktailDetails';
import { DeleteFlavour } from './DeleteFlavour';
import { Sheet } from './Sheet';

const SHORT_LABEL: Record<Tier, string> = { S: 'Buy again', A: 'Love it', B: 'Solid', C: 'Meh', D: 'Skip' };

export function RankSheet({
  cocktail,
  meId,
  members,
  rankings,
  onClose,
  onSave,
  onDelete,
}: {
  cocktail: Cocktail;
  meId: string;
  members: Member[];
  rankings: Ranking[];
  onClose: () => void;
  onSave: (patch: RankingPatch) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const mine = rankings.find((ranking) => ranking.memberId === meId && ranking.cocktailId === cocktail.id);
  const [note, setNote] = useState(mine?.note ?? '');
  const [phase, setPhase] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const saved = useRef((mine?.note ?? '').trim());
  const noteRef = useRef(note);
  const onSaveRef = useRef(onSave);
  const timer = useRef<number | null>(null);
  noteRef.current = note;
  onSaveRef.current = onSave;

  async function persist(value: string) {
    const trimmed = value.trim();
    if (trimmed === saved.current) {
      if (noteRef.current.trim() === trimmed) setPhase('saved');
      return;
    }
    setPhase('saving');
    try {
      await onSaveRef.current({ note: trimmed });
      saved.current = trimmed;
      if (noteRef.current.trim() === trimmed) setPhase('saved');
    } catch {
      setPhase('dirty');
    }
  }

  function schedule(value: string) {
    setNote(value);
    setPhase('dirty');
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void persist(value);
    }, 450);
  }

  async function close() {
    if (timer.current) window.clearTimeout(timer.current);
    await persist(noteRef.current);
    onClose();
  }

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
      const trimmed = noteRef.current.trim();
      if (trimmed !== saved.current) void onSaveRef.current({ note: trimmed }).catch(() => undefined);
    };
  }, []);

  const others = members.filter((member) => member.id !== meId);
  const related = rankings.filter((ranking) => ranking.cocktailId === cocktail.id);
  const currentTier = mine?.tier ?? null;

  function rank(tier: Tier | null) {
    void onSave({ tier }).catch(() => undefined);
  }

  return (
    <Sheet label={cocktail.name} onClose={() => void close()}>
      <CocktailHeading cocktail={cocktail} />
      <div className="tier-picks" role="group" aria-label="Your tier">
        {TIERS.map((tier) => (
          <button
            key={tier}
            type="button"
            data-tier={tier}
            data-testid={`tier-pick-${tier}`}
            aria-pressed={currentTier === tier}
            aria-label={`${tier}, ${TIER_LABEL[tier]}`}
            onClick={() => rank(tier)}
          >
            <strong>{tier}</strong>
            <small>{SHORT_LABEL[tier]}</small>
          </button>
        ))}
      </div>
      {currentTier ? (
        <button type="button" className="btn-text" data-testid="tier-pick-unranked" onClick={() => rank(null)}>
          Move back to unranked
        </button>
      ) : null}
      <label className="field note-field">
        <span className="note-label">
          Tasting note
          <em>{phase === 'saving' ? 'Saving…' : phase === 'dirty' ? 'Unsaved' : 'Saved'}</em>
        </span>
        <textarea
          data-testid="note"
          value={note}
          onChange={(event) => schedule(event.target.value)}
          onBlur={() => void persist(noteRef.current)}
          maxLength={400}
          rows={3}
          placeholder="Bright, too sweet, perfect after dinner…"
        />
      </label>
      <section className="house-notes" aria-label="The house">
        <HouseVerdict rankings={related} />
        {others.length === 0 ? (
          <p className="muted">No one else has joined yet.</p>
        ) : (
          <ul className="notes">
            {others.map((member) => (
              <NoteRow
                key={member.id}
                member={member}
                ranking={related.find((ranking) => ranking.memberId === member.id)}
              />
            ))}
          </ul>
        )}
      </section>
      {onDelete ? <DeleteFlavour name={cocktail.name} onDelete={onDelete} /> : null}
    </Sheet>
  );
}
