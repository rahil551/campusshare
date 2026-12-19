import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { useRevise } from '../revise';
import { useToast } from '../toast';
import { ui } from '../ui';
import type { FileItem } from '../types';
import { BookmarkIcon, CheckIcon, PlusIcon } from './icons';

// "Add to Revise" / "In Revise" toggle for one file. `small` is the compact version on Library cards.
export default function ReviseButton({
  file,
  small = false,
}: {
  file: Pick<FileItem, 'id' | 'title' | 'subject' | 'courseCode'>;
  small?: boolean;
}) {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const revise = useRevise(me.data?.email);
  const toast = useToast();
  const saved = revise.has(file.id);

  return (
    <button
      type="button"
      aria-pressed={saved}
      disabled={!me.data}
      onClick={() => {
        if (saved) {
          revise.remove(file.id);
          toast('Removed from Revise.', 'info');
        } else {
          revise.add(file);
          toast(`Added “${file.title}” to Revise.`);
        }
      }}
      aria-label={small ? (saved ? `In Revise: ${file.title}` : `Add ${file.title} to Revise`) : undefined}
      className={`${small ? ui.buttonSmall : ui.button} border-[1.5px] ${
        saved ? 'border-emerald-ink bg-mint text-emerald-ink hover:bg-[#b5ecd1]' : 'border-ink bg-white text-ink hover:bg-mist'
      }`}
    >
      {small ? (
        saved ? <CheckIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />
      ) : (
        <BookmarkIcon filled={saved} className="h-5 w-5" />
      )}
      {saved ? 'In Revise' : small ? 'Revise' : 'Add to Revise'}
    </button>
  );
}
