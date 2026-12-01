"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

interface NotificationDrawerApi {
  isOpen: boolean;
  /** Open the notifications drawer. */
  show: () => void;
  /** Close the notifications drawer. */
  hide: () => void;
}

const NotificationDrawerContext = createContext<NotificationDrawerApi>({ isOpen: false, show: () => undefined, hide: () => undefined });

/**
 * Holds only the open/closed state of the notifications drawer (opened by the top bar bell). Each role layout mounts
 * `<Drawer open={isOpen} onClose={hide} title="Notifications">` with its own content.
 */
export function NotificationDrawerProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);
  const api = useMemo(() => ({ isOpen, show, hide }), [isOpen, show, hide]);
  return <NotificationDrawerContext.Provider value={api}>{children}</NotificationDrawerContext.Provider>;
}

export function useNotificationDrawer(): NotificationDrawerApi {
  return useContext(NotificationDrawerContext);
}
