"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

interface CartDrawerApi {
  isOpen: boolean;
  /** Open the cart drawer. */
  show: () => void;
  /** Close the cart drawer. */
  hide: () => void;
}

const CartDrawerContext = createContext<CartDrawerApi>({ isOpen: false, show: () => undefined, hide: () => undefined });

/**
 * Holds only the open/closed state of the shopper cart drawer. It does not render the drawer: the shopper layout mounts
 * `<Drawer open={isOpen} onClose={hide} title="Cart">` with the cart contents.
 */
export function CartDrawerProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);
  const api = useMemo(() => ({ isOpen, show, hide }), [isOpen, show, hide]);
  return <CartDrawerContext.Provider value={api}>{children}</CartDrawerContext.Provider>;
}

export function useCartDrawer(): CartDrawerApi {
  return useContext(CartDrawerContext);
}
