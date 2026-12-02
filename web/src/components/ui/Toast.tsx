"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

type Tone = "default" | "success" | "error";
interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
  leaving?: boolean;
}
interface ToastApi {
  /** Short confirmation, gone after about 3 seconds. */
  show: (message: string, options?: { tone?: Tone; ms?: number }) => void;
}

const ToastContext = createContext<ToastApi>({ show: () => undefined });

/** Mounted once in the root layout. Use `useToast()` anywhere below it. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const show = useCallback<ToastApi["show"]>((message, options) => {
    const id = nextId.current++;
    setItems((list) => [...list.slice(-2), { id, message, tone: options?.tone ?? "default" }]);
    const ms = options?.ms ?? 3000;
    // Fade out (200 ms) before removal.
    window.setTimeout(() => setItems((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t))), Math.max(0, ms - 200));
    window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), ms);
  }, []);

  const api = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {items.map((t) => (
          <Toast key={t.id} tone={t.tone} leaving={t.leaving}>
            {t.message}
          </Toast>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function Toast({ tone = "default", leaving, children }: { tone?: Tone; leaving?: boolean; children: React.ReactNode }) {
  return <div className={`toast${tone === "default" ? "" : ` toast-${tone}`}${leaving ? " is-leaving" : ""}`}>{children}</div>;
}

export function useToast(): ToastApi {
  return useContext(ToastContext);
}
