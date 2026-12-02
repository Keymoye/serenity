"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export type ToastKind = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  kind: ToastKind;
  message: string;
}

export type PushToast = (kind: ToastKind, message: string) => void;

const ToastContext = createContext<PushToast | null>(null);

const TOAST_DURATION_MS = 4000;

let counter = 0;
function nextToastId(): string {
  counter += 1;
  return `toast-${Date.now().toString(36)}-${counter}`;
}

/**
 * Mount once near the app root. Renders toasts into a portal so they are
 * fixed-positioned above everything, regardless of where the provider sits
 * in the tree. SSR-safe: nothing renders until the first client-side toast.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback<PushToast>(
    (kind, message) => {
      const id = nextToastId();
      setToasts((t) => [...t, { id, kind, message }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), TOAST_DURATION_MS),
      );
    },
    [dismiss],
  );

  // Clear any pending timers on unmount.
  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      {toasts.length > 0 &&
        createPortal(
          <div className="fixed bottom-4 right-4 top-auto z-[100] flex w-full max-w-xs flex-col gap-2 sm:top-4 sm:bottom-auto">
            {toasts.map((t) => (
              <div
                key={t.id}
                role={t.kind === "error" ? "alert" : "status"}
                aria-live={t.kind === "error" ? "assertive" : "polite"}
                className={`flex items-start justify-between gap-3 rounded-md px-4 py-2 shadow-lg ${
                  t.kind === "error"
                    ? "bg-red-50 text-red-800 border border-red-200"
                    : t.kind === "success"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : t.kind === "warning"
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-white text-slate-800 border border-slate-200"
                }`}
              >
                <span className="text-sm">{t.message}</span>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="shrink-0 rounded text-xs font-medium opacity-60 hover:opacity-100"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

/**
 * Access the toast system from any client component under <ToastProvider>.
 * Falls back to a no-op (with a dev warning) if the provider is missing,
 * so a missed wrapper degrades gracefully instead of crashing.
 */
export function useToast(): PushToast {
  const push = useContext(ToastContext);
  if (push === null) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "[Toast] useToast() called outside <ToastProvider> — toast will be ignored.",
      );
    }
    return () => {};
  }
  return push;
}
