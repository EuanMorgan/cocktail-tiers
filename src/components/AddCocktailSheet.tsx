import { useId, useState, type FormEvent } from 'react';
import { SPIRIT_LABEL, SPIRITS, type Spirit } from '../../shared/types';
import { Sheet } from './Sheet';

export function AddCocktailSheet({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (input: {
    name: string;
    spirit: Spirit;
    description: string;
    sweeter: boolean;
    spiritsNote: string;
  }) => Promise<void>;
}) {
  const nameId = useId();
  const descriptionId = useId();
  const noteId = useId();
  const [name, setName] = useState('');
  const [spirit, setSpirit] = useState<Spirit>('gin');
  const [description, setDescription] = useState('');
  const [sweeter, setSweeter] = useState(false);
  const [spiritsNote, setSpiritsNote] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await onCreate({ name, spirit, description, sweeter, spiritsNote });
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not add that flavour.');
      setPending(false);
    }
  }

  return (
    <Sheet label="Add a flavour" onClose={onClose}>
      <h2>Add a flavour</h2>
      <p className="sheet-desc">For a pod the catalogue doesn&apos;t know about yet.</p>
      <form className="join" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor={nameId}>Name</label>
          <input
            id={nameId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={48}
            required
            placeholder="Garden Cup"
            enterKeyHint="next"
          />
        </div>
        <fieldset>
          <legend>Spirit</legend>
          <div className="pills pills-wrap" role="group" aria-label="Spirit">
            {SPIRITS.map((item) => (
              <button
                key={item}
                type="button"
                className="pill"
                aria-pressed={spirit === item}
                onClick={() => setSpirit(item)}
              >
                {SPIRIT_LABEL[item]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor={descriptionId}>Description</label>
          <textarea
            id={descriptionId}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={200}
            rows={3}
            placeholder="How does it taste?"
          />
        </div>
        <div className="field">
          <label htmlFor={noteId}>Base spirits</label>
          <input
            id={noteId}
            value={spiritsNote}
            onChange={(event) => setSpiritsNote(event.target.value)}
            maxLength={60}
            placeholder="Optional, e.g. Gin & vodka"
          />
        </div>
        <label className="toggle">
          <input type="checkbox" checked={sweeter} onChange={(event) => setSweeter(event.target.checked)} />
          <span>Sweeter pour</span>
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button className="btn-primary" type="submit" disabled={pending}>
          {pending ? 'Adding…' : 'Add to the ledger'}
        </button>
      </form>
    </Sheet>
  );
}
