"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Button, ErrorMessage, Price } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatWindow } from "@/lib/format";
import { loadListing } from "../../browse/_data";
import { Illustration, SkeletonGrid, SubNav, useAsync } from "../../browse/_parts";

export default function ListingPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { data: l, error, loading, reload } = useAsync(() => loadListing(id), [id]);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<number | null>(null);
  const [addError, setAddError] = useState<string | null>(null);

  async function addToCart() {
    if (!l) return;
    setBusy(true);
    setAddError(null);
    try {
      await api.shop.setCartQuantity(l.id, qty);
      setAdded(qty);
    } catch (e) {
      setAddError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SubNav />
      <p>
        <Link href="/shop/browse">Back to browse</Link>
      </p>
      {loading && <SkeletonGrid count={1} />}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {l && (
        <div className="sb-detail">
          <Illustration name={l.image} label={`Illustration of ${l.item_name}`} />
          <div>
            <h1>{l.item_name}</h1>
            <p>
              From <Link href={`/shop/stores/${l.store.id}`}>{l.store.name}</Link>, {l.store.district}
            </p>
            <p>
              <Price price={l.price_vnd} regular={l.regular_price_vnd} />
            </p>
            <ul>
              <li>Pickup window: {formatWindow(l.pickup_start, l.pickup_end)}</li>
              <li>{l.quantity > 0 ? `${l.quantity} left` : "Sold out"}</li>
              <li>Demo listing. Payment in this prototype is a demo and no money moves.</li>
            </ul>
            {l.quantity > 0 ? (
              <div className="field">
                <label htmlFor="qty">Quantity</label>
                <div className="sb-qty">
                  <input
                    id="qty"
                    type="number"
                    min={1}
                    max={l.quantity}
                    value={qty}
                    onChange={(e) => setQty(Math.min(l.quantity, Math.max(1, Number(e.target.value) || 1)))}
                  />
                  <Button onClick={addToCart} disabled={busy}>
                    {busy ? "Adding..." : "Add to cart"}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="chip chip-warn">Sold out</p>
            )}
            {addError && <ErrorMessage message={addError} />}
            {added !== null && (
              <p role="status" className="chip chip-good">
                Added {added} to your cart. <Link href="/shop/cart">View cart</Link>
              </p>
            )}
            <p>
              <Link href={`/shop/stores/${l.store.id}`}>See all from {l.store.name}</Link>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
