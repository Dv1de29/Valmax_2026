import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';

import { WindowOverlay } from '@/components/WindowOverlay';

import { ToastView, type Toast } from './ToastView';

export type ToastInput = Omit<Toast, 'id'>;

const ToastContext = createContext<(toast: ToastInput) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((input: ToastInput) => setToast({ ...input, id: Date.now() }), []);
  const hide = useCallback((id: number) => setToast((current) => (current?.id === id ? null : current)), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? (
        <WindowOverlay>
          <ToastView key={toast.id} toast={toast} onDone={hide} />
        </WindowOverlay>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): (toast: ToastInput) => void {
  return useContext(ToastContext);
}
