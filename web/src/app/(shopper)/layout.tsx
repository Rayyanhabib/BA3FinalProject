"use client";

import { AppShell } from "@/components/AppShell";
import { useCartDrawer } from "@/components/CartDrawer";
import { RoleGuard } from "@/components/RoleGuard";
import { Drawer } from "@/components/ui";
import { CartPanel } from "./shop/cart/CartPanel";

function CartDrawer() {
  const { isOpen, hide } = useCartDrawer();
  return (
    <Drawer open={isOpen} onClose={hide} title="Cart">
      <CartPanel onCheckout={hide} />
    </Drawer>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="shopper">
      <RoleGuard role="shopper">{children}</RoleGuard>
      <CartDrawer />
    </AppShell>
  );
}
