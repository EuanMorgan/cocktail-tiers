import type { Member } from '../../shared/types';
import { Avatar } from './Avatar';
import { JoinForm } from './JoinForm';

export function Welcome({
  members,
  onPick,
  onCreate,
}: {
  members: Member[];
  onPick: (id: string) => void;
  onCreate: (input: { name: string; colour: string; emoji: string }) => Promise<void>;
}) {
  return (
    <main className="welcome">
      <div className="welcome__card">
        <p className="eyebrow">Bartesian · the household</p>
        <h1>The House Bar</h1>
        <p className="lede">
          Rank every pod, leave a tasting note, and keep a shared memory of what to buy again.
        </p>
        {members.length > 0 ? (
          <>
            <h2>Who&apos;s tasting?</h2>
            <div className="member-list">
              {members.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  className="member-row"
                  data-testid={`member-${member.id}`}
                  onClick={() => onPick(member.id)}
                >
                  <Avatar member={member} size={42} />
                  <span className="member-row__name">{member.name}</span>
                  <span className="member-row__go">That&apos;s me</span>
                </button>
              ))}
            </div>
            <p className="divider">Someone new</p>
          </>
        ) : (
          <p className="lede lede-tight">You&apos;re the first. Claim a seat at the bar.</p>
        )}
        <JoinForm submitLabel="Join the house" onCreate={onCreate} />
        <p className="fine-print">Your name stays on this phone. Rankings are shared with the house.</p>
      </div>
    </main>
  );
}
