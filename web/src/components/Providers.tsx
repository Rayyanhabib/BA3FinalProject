"use client";

import { ToastProvider } from "./ui/Toast";

/** Client-side providers for the whole app (toasts). Mounted once in the root layout. */
export function Providers({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
