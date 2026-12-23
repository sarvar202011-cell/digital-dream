import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { cn } from '../utils/format';

type ToastKind = 'success' | 'error';
type Notify = (message: string, kind?: ToastKind) => void;

const ToastContext = createContext<Notify>(() => {});

/** Ekran pastida qisqa bildirishnoma koʻrsatadi. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; kind: ToastKind } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const notify = useCallback<Notify>((message, kind = 'success') => {
    setToast({ message, kind });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
        {toast && (
          <div
            role="status"
            className={cn(
              'pointer-events-auto max-w-md rounded-xl px-5 py-3 text-sm font-medium text-white shadow-lg',
              toast.kind === 'success' ? 'bg-night' : 'bg-red-600',
            )}
          >
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = (): Notify => useContext(ToastContext);
