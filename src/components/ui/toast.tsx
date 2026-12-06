"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Check, X } from "lucide-react";

const ToastContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string }>();
  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(undefined), 6000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  return (
    <ToastContext.Provider value={(message) => setToast({ message })}>
      {children}
      <div className="toast-region">
        <div role="status" aria-atomic="true">
          {toast && (
            <div className="toast">
              <Check size={17} />
              {toast.message}
              <button
                className="icon-button"
                aria-label="Dismiss notification"
                onClick={() => setToast(undefined)}
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
