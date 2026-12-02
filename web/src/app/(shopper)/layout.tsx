"use client";

import { AppShell } from "@/components/AppShell";
import { useCartDrawer } from "@/components/CartDrawer";
import { RoleGuard } from "@/components/RoleGuard";
import { Drawer } from "@/components/ui";
import { Suspense } from "react";
import { PanelHost } from "./shop/_panels/PanelHost";
import { ShopSearch } from "./shop/_home/ShopSearch";
import { CartFooter, CartList, useCartModel } from "./shop/cart/CartPanel";

function CartDrawerBody({ hide }: { hide: () => void }) {
  const m = useCartModel();
  return (
    <Drawer open onClose={hide} title="Cart" footer={<CartFooter m={m} onCheckout={hide} />}>
      <CartList m={m} onNavigate={hide} />
    </Drawer>
  );
}

function CartDrawer() {
  const { isOpen, hide } = useCartDrawer();
  return isOpen ? <CartDrawerBody hide={hide} /> : null;
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="shopper" search={<ShopSearch />}>
      <RoleGuard role="shopper">{children}</RoleGuard>
      <CartDrawer />
      <Suspense fallback={null}>
        <PanelHost />
      </Suspense>
    </AppShell>
  );
}
