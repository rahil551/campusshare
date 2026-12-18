import { ui } from '../ui';
import { AlertIcon } from './icons';

export default function LoadError({
  onRetry,
  message = 'Something went wrong while loading.',
}: {
  onRetry: () => void;
  message?: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-[1.5px] border-pink-ink bg-pink p-4 text-pink-ink sm:p-5"
    >
      <p className="flex items-start gap-3">
        <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
        <span>
          <span className="font-bold">{message}</span> Check your connection and try again.
        </span>
      </p>
      <button
        type="button"
        onClick={onRetry}
        className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] border-pink-ink bg-white px-5 text-[15px] font-bold text-pink-ink hover:bg-pink/40 ${ui.focus}`}
      >
        Try again
      </button>
    </div>
  );
}
