import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ToastContext } from '../toast';
import type { ToastTone } from '../toast';
import { AlertIcon, CheckIcon, XIcon } from './icons';

type Toast = { id: number; message: string; tone: ToastTone };

const SHOW_FOR_MS = 4000;
const MAX_TOASTS = 3;

const TONES: Record<ToastTone, string> = {
  success: 'border-ink bg-ink text-white',
  error: 'border-pink-ink bg-pink text-pink-ink',
  info: 'border-ink bg-white text-ink',
};

export default function Toaster({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = nextId.current++;
      setToasts((list) => [...list, { id, message, tone }].slice(-MAX_TOASTS));
      timers.current.set(id, setTimeout(() => dismiss(id), SHOW_FOR_MS));
    },
    [dismiss],
  );

  // Stop pending timers if the whole app unmounts.
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-[20px] border-[1.5px] py-2.5 pr-2 pl-3 text-sm font-medium shadow-[4px_4px_0_0_rgba(10,10,10,0.18)] ${TONES[t.tone]}`}
          >
            {t.tone === 'error' && <AlertIcon className="h-5 w-5 shrink-0" />}
            {t.tone === 'success' && (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald text-emerald-ink">
                <CheckIcon className="h-4 w-4" />
              </span>
            )}
            <p className="flex-1">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-current"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
