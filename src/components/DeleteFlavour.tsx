import { useState } from 'react';

export function DeleteFlavour({ name, onDelete }: { name: string; onDelete: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  if (!confirming) {
    return (
      <button type="button" className="btn-text danger" onClick={() => setConfirming(true)}>
        Remove flavour
      </button>
    );
  }

  return (
    <div className="confirm">
      <p>Remove {name} from the house? Notes and rankings will go with it.</p>
      <div className="confirm__actions">
        <button
          type="button"
          className="btn-danger"
          disabled={pending}
          onClick={() => {
            setPending(true);
            void onDelete().finally(() => setPending(false));
          }}
        >
          {pending ? 'Removing…' : 'Remove'}
        </button>
        <button type="button" className="btn-text" onClick={() => setConfirming(false)} disabled={pending}>
          Keep
        </button>
      </div>
    </div>
  );
}
