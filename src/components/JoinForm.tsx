import { useId, useState, type FormEvent } from 'react';
import { EMOJIS, PALETTE } from '../../shared/palette';

export function JoinForm({
  submitLabel,
  onCreate,
}: {
  submitLabel: string;
  onCreate: (input: { name: string; colour: string; emoji: string }) => Promise<void>;
}) {
  const nameId = useId();
  const [name, setName] = useState('');
  const [colour, setColour] = useState<string>(PALETTE[0]);
  const [emoji, setEmoji] = useState<string>(EMOJIS[0].emoji);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await onCreate({ name, colour, emoji });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not join the house.');
      setPending(false);
    }
  }

  return (
    <form className="join" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor={nameId}>Your name</label>
        <input
          id={nameId}
          data-testid="join-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={24}
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="done"
          required
          placeholder="Alex"
        />
      </div>
      <fieldset>
        <legend>Colour</legend>
        <div className="swatches">
          {PALETTE.map((swatch) => (
            <button
              key={swatch}
              type="button"
              className="swatch"
              style={{ background: swatch }}
              aria-label={`Colour ${swatch}`}
              aria-pressed={colour === swatch}
              onClick={() => setColour(swatch)}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Emoji</legend>
        <div className="emoji-grid">
          {EMOJIS.map((item) => (
            <button
              key={item.emoji}
              type="button"
              className="emoji-btn"
              aria-label={item.label}
              aria-pressed={emoji === item.emoji}
              onClick={() => setEmoji(item.emoji)}
            >
              {item.emoji}
            </button>
          ))}
        </div>
      </fieldset>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="btn-primary" type="submit" data-testid="join-submit" disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}
