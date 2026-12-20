import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { isTeacher } from '../roles';
import { UserIcon } from './icons';

// Marks material a teacher uploaded. Students read "From your teacher"; for a teacher,
// "your teacher" would be odd, so they read "From a teacher".
export default function OfficialBadge({ onColour = false }: { onColour?: boolean }) {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const label = isTeacher(me.data?.role) ? 'From a teacher' : 'From your teacher';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border-[1.5px] px-2 py-px text-[11px] font-bold whitespace-nowrap ${
        onColour ? 'border-ink bg-white text-ink' : 'border-emerald-ink bg-mint text-emerald-ink'
      }`}
    >
      <UserIcon className="h-3 w-3" />
      {label}
    </span>
  );
}
