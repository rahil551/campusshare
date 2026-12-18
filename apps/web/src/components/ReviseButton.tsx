import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { useRevise } from '../revise';
import { useToast } from '../toast';
import { ui } from '../ui';
import type { FileItem } from '../types';
import { BookmarkIcon } from './icons';

// "Add to Revise" / "In Revise" toggle for one file.
export default function ReviseButton({ file }: { file: Pick<FileItem, 'id' | 'title' | 'subject' | 'courseCode'> }) {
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
      className={`${ui.button} border-[1.5px] border-ink ${
        saved ? 'bg-mint text-emerald-ink hover:bg-[#b5ecd1]' : 'bg-white text-ink hover:bg-mist'
      }`}
    >
      <BookmarkIcon filled={saved} className="h-5 w-5" />
      {saved ? 'In Revise' : 'Add to Revise'}
    </button>
  );
}
