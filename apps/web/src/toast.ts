// Small pop-up messages ("Saved", "Deleted"). Show one with:
//   const toast = useToast();
//   toast('Saved.');                    // green
//   toast('Download failed.', 'error'); // red
// The <Toaster> in components/Toaster.tsx draws them.
import { createContext, useContext } from 'react';

export type ToastTone = 'success' | 'error' | 'info';
export type ShowToast = (message: string, tone?: ToastTone) => void;

export const ToastContext = createContext<ShowToast | null>(null);

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast must be used inside <Toaster>');
  return show;
}
