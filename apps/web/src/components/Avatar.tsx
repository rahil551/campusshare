import { initials } from '../styles';

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-xl',
};

// Round initials badge. Decorative: show the name as text next to it.
export default function Avatar({ name, size = 'md' }: { name: string; size?: keyof typeof SIZES }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-mint font-extrabold text-emerald-ink ${SIZES[size]}`}
    >
      {initials(name)}
    </span>
  );
}
