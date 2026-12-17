import type { Member } from '../../shared/types';
import { Avatar } from './Avatar';
import { JoinForm } from './JoinForm';
import { Sheet } from './Sheet';

export function MemberSwitcher({
  members,
  meId,
  onPick,
  onCreate,
  onClose,
}: {
  members: Member[];
  meId: string;
  onPick: (id: string) => void;
  onCreate: (input: { name: string; colour: string; emoji: string }) => Promise<void>;
  onClose: () => void;
}) {
  return (
    <Sheet label="Switch taster" onClose={onClose}>
      <h2>Switch taster</h2>
      <div className="member-list">
        {members.map((member) => {
          const current = member.id === meId;
          return (
            <button
              key={member.id}
              type="button"
              className={current ? 'member-row is-current' : 'member-row'}
              aria-current={current ? 'true' : undefined}
              onClick={() => onPick(member.id)}
            >
              <Avatar member={member} size={42} />
              <span className="member-row__name">{member.name}</span>
              <span className="member-row__go">{current ? 'That\u2019s me' : 'Switch'}</span>
            </button>
          );
        })}
      </div>
      <p className="divider">Someone new</p>
      <JoinForm
        submitLabel="Join the house"
        onCreate={async (input) => {
          await onCreate(input);
        }}
      />
    </Sheet>
  );
}
