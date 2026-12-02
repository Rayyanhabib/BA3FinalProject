"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ItemView } from "./ItemView";
import { OrderView } from "./OrderView";
import { StoreView } from "./StoreView";
import { useClosePanel } from "./open";

/** Opens the item, store or order panel named in the URL (`?item=92`, `?store=4`, `?order=501`). */
export function PanelHost() {
  const params = useSearchParams();
  const close = useClosePanel();
  // Drawers render in a portal, so wait for the browser to avoid a hydration mismatch on a shared link.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  const item = Number(params.get("item"));
  const store = Number(params.get("store"));
  const order = Number(params.get("order"));
  if (item) return <ItemView key={`i${item}`} id={item} mode="panel" onClose={close} />;
  if (store) return <StoreView key={`s${store}`} id={store} mode="panel" onClose={close} />;
  if (order) return <OrderView key={`o${order}`} id={order} mode="panel" onClose={close} />;
  return null;
}
