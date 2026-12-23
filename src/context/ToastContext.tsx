import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { cn } from '../utils/format';

type ToastKind = 'success' | 'error';
type Notify = (message: string, kind?: ToastKind) => void;

const ToastContext = createContext<Notify>(() => {});

/**
 * Ekran pastidagi qisqa bildirishnoma.
 * Muvaffaqiyat — 3,5 soniya; xato — 9 soniya va yopish tugmasi bilan (oʻqishga ulgurish uchun).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; kind: ToastKind; key: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const notify = useCallback<Notify>((message, kind = 'success') => {
    setToast({ message, kind, key: Date.now() });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), kind === 'error' ? 9000 : 3500);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4" aria-live="polite">
        {toast && (
          <div
            key={toast.key}
            role={toast.kind === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex max-w-md items-center gap-3 rounded-[12px] py-3 pr-2 pl-4 text-[15px] font-medium text-white shadow-[0_16px_40px_-12px_rgb(11_14_26/0.5)]',
              toast.kind === 'success' ? 'bg-night' : 'bg-[#c42f2f]',
            )}
          >
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Bildirishnomani yopish"
              className="grid size-9 shrink-0 place-items-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = (): Notify => useContext(ToastContext);
