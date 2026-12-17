import { useEffect, useRef, useState } from 'react';
import { TIER_LABEL, consensusFor } from '../../shared/consensus';
import { SPIRIT_LABEL, type Cocktail, type Member, type Ranking, type RankingPatch, type Tier } from '../../shared/types';
import { Avatar } from './Avatar';
import { DeleteFlavour } from './DeleteFlavour';
import { Sheet } from './Sheet';

const PICKS: Array<{ id: Tier | 'unranked'; title: string; hint: string }> = [
  { id: 'S', title: 'S', hint: 'Buy again' },
  { id: 'A', title: 'A', hint: 'Love it' },
  { id: 'B', title: 'B', hint: 'Solid' },
  { id: 'C', title: 'C', hint: 'Meh' },
  { id: 'D', title: 'D', hint: 'Skip' },
  { id: 'unranked', title: '–', hint: 'Not yet' },
];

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
  const consensus = consensusFor(related);
  const currentTier = mine?.tier ?? null;

  return (
    <Sheet label={cocktail.name} onClose={() => void close()}>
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
      <div className="tier-picks" role="group" aria-label="Your tier">
        {PICKS.map((pick) => {
          const selected = pick.id === 'unranked' ? currentTier === null : currentTier === pick.id;
          return (
            <button
              key={pick.id}
              type="button"
              className="tier-pick"
              data-tier={pick.id}
              data-testid={`tier-pick-${pick.id}`}
              aria-pressed={selected}
              onClick={() => {
                void onSave({ tier: pick.id === 'unranked' ? null : pick.id }).catch(() => undefined);
              }}
            >
              <strong>{pick.title}</strong>
              <small>{pick.hint}</small>
            </button>
          );
        })}
      </div>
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
          rows={4}
          placeholder="Bright, too sweet, perfect after dinner…"
        />
      </label>
      <section className="house-notes" aria-label="The house">
        <h3>The house</h3>
        {others.length === 0 ? (
          <p className="sheet-desc">No one else has joined yet.</p>
        ) : (
          <ul className="notes">
            {others.map((member) => {
              const ranking = related.find((item) => item.memberId === member.id);
              const tier = ranking?.tier ?? null;
              const text = ranking?.note.trim() ?? '';
              return (
                <li key={member.id}>
                  <Avatar member={member} size={36} />
                  <div>
                    <div className="who">
                      <strong>{member.name}</strong>
                    </div>
                    <p className={text ? undefined : 'is-empty'}>{text || 'No tasting note'}</p>
                  </div>
                  <span className={`tier-pill tier-${tier ?? 'none'}`}>{tier ?? '–'}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {onDelete ? <DeleteFlavour name={cocktail.name} onDelete={onDelete} /> : null}
    </Sheet>
  );
}
