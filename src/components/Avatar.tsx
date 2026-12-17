import type { Member } from '../../shared/types';

export function Avatar({ member, size = 32 }: { member: Member; size?: number }) {
  return (
    <span
      className="avatar"
      style={{ background: member.colour, width: size, height: size, fontSize: Math.round(size * 0.52) }}
      aria-hidden="true"
    >
      {member.emoji}
    </span>
  );
}
