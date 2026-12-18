import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { useRevise } from '../revise';
import { useToast } from '../toast';
import type { FileItem } from '../types';

const base = 'rounded-md border px-4 py-2 text-sm font-medium disabled:opacity-60';

// "Add to Revise" / "✓ In Revise" toggle for one file.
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
      className={`${base} ${
        saved ? 'border-green-300 bg-green-50 text-green-800 hover:bg-green-100' : 'border-gray-300 bg-white hover:bg-gray-100'
      }`}
    >
      {saved ? '✓ In Revise' : 'Add to Revise'}
    </button>
  );
}
