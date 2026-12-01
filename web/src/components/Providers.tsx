"use client";

import { CartDrawerProvider } from "./CartDrawer";
import { NotificationDrawerProvider } from "./NotificationDrawer";
import { ToastProvider } from "./ui/Toast";

/** Client-side providers for the whole app (toasts and the cart drawer state). Mounted once in the root layout. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <CartDrawerProvider>
        <NotificationDrawerProvider>{children}</NotificationDrawerProvider>
      </CartDrawerProvider>
    </ToastProvider>
  );
}
