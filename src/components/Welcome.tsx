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
        <h1>The House Bar</h1>
        <p className="lede">
          Rank every Bartesian cocktail and see what the house wants to buy again.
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
          <p className="lede">You&apos;re the first one here. Add your name to start.</p>
        )}
        <JoinForm submitLabel="Join the house" onCreate={onCreate} />
        <p className="fine-print">This device remembers who you are. Everyone in the house can see your rankings.</p>
      </div>
    </main>
  );
}
