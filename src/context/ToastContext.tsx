import { useCallback } from 'react';
import { useToast as useAstryxToast } from '@astryxdesign/core/Toast';

type ToastKind = 'success' | 'error';
type Notify = (message: string, kind?: ToastKind) => void;

/**
 * Qisqa bildirishnoma (Astryx Toast).
 * Muvaffaqiyat — oddiy "info" toast, oʻzi yopiladi; xato — "error" toast,
 * Astryx uni foydalanuvchi oʻzi yopguncha ushlab turadi.
 * Provider kerak emas: Astryx birinchi toast bilan oʻz koʻrinish maydonini ochadi.
 */
export function useToast(): Notify {
  const show = useAstryxToast();
  return useCallback<Notify>(
    (message, kind = 'success') => {
      show({ body: message, type: kind === 'error' ? 'error' : 'info', uniqueID: message });
    },
    [show],
  );
}
