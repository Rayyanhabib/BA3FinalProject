"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

type Tone = "default" | "success" | "error";
interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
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
    window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), options?.ms ?? 3000);
  }, []);

  const api = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {items.map((t) => (
          <Toast key={t.id} tone={t.tone}>
            {t.message}
          </Toast>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function Toast({ tone = "default", children }: { tone?: Tone; children: React.ReactNode }) {
  return <div className={`toast${tone === "default" ? "" : ` toast-${tone}`}`}>{children}</div>;
}

export function useToast(): ToastApi {
  return useContext(ToastContext);
}
