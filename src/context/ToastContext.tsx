import { useCallback } from 'react';
import { toast } from 'sonner';

type ToastKind = 'success' | 'error';
type Notify = (message: string, kind?: ToastKind) => void;

/**
 * Qisqa bildirishnoma (shadcn/ui Sonner).
 * Muvaffaqiyat oʻzi yopiladi; xato foydalanuvchi yopguncha turadi.
 * <Toaster /> main.tsx da bir marta joylashgan.
 */
export function useToast(): Notify {
  return useCallback<Notify>((message, kind = 'success') => {
    if (kind === 'error') toast.error(message, { id: message, duration: Infinity, closeButton: true });
    else toast.success(message, { id: message });
  }, []);
}
