"use client";

import { PageHeader } from "@/components/ui";
import { CartPanel } from "./CartPanel";

export default function CartPage() {
  return (
    <>
      <PageHeader title="Cart" />
      <div style={{ maxWidth: 560 }}>
        <CartPanel />
      </div>
    </>
  );
}
