import { DiscussionError } from '../../api/discussions';
import { CheckIcon, PlusIcon } from '../../components/icons';
import { useToast } from '../../toast';
import { ui } from '../../ui';
import type { SessionInfo } from '../../types';
import { useSetGoing } from './api';

// Join / Joined for a study session. Pressing Joined leaves it.
export default function JoinButton({
  threadId,
  title,
  session,
  small = false,
}: {
  threadId: string;
  title: string;
  session: SessionInfo;
  small?: boolean;
}) {
  const going = useSetGoing();
  const toast = useToast();
  const joined = session.goingMine;

  return (
    <button
      type="button"
      aria-pressed={joined}
      aria-label={joined ? `Joined ${title}. Press to leave.` : `Join ${title}`}
      disabled={going.isPending}
      onClick={() =>
        going.mutate(
          { threadId, on: !joined },
          {
            onSuccess: () => toast(joined ? 'You left the session.' : "You've joined. See you there!", joined ? 'info' : 'success'),
            onError: (e) => toast(e instanceof DiscussionError ? e.message : "Couldn't save that. Try again.", 'error'),
          },
        )
      }
      className={`${small ? ui.buttonSmall : ui.button} ${
        joined ? 'border-[1.5px] border-emerald-ink bg-mint text-emerald-ink hover:bg-[#b5ecd1]' : 'bg-ink text-white hover:bg-ink/85'
      }`}
    >
      {joined ? <CheckIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
      {joined ? 'Joined' : 'Join'}
    </button>
  );
}
