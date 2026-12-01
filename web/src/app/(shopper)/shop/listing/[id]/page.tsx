"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, ErrorMessage, Price, Skeleton, Stepper, StickyActionBar, useToast } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { altFor } from "@/lib/images";
import { loadListing } from "../../browse/_data";
import { TimeChip, clock, photoForListing, styles, useAsync } from "../../browse/_parts";

export default function ListingPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { data: l, error, loading, reload } = useAsync(() => loadListing(id), [id]);
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    if (l?.in_cart) setQty(Math.min(l.in_cart, l.quantity));
  }, [l]);

  async function addToCart() {
    if (!l) return;
    setBusy(true);
    setAddError(null);
    try {
      await api.shop.setCartQuantity(l.id, qty);
      setAdded(true);
      toast.show("Added to cart", { tone: "success" });
    } catch (e) {
      setAddError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const photo = l ? photoForListing(l) : null;
  const soldOut = l ? l.quantity <= 0 : false;

  return (
    <>
      {loading && (
        <div aria-busy="true" aria-label="Loading">
          <Skeleton height={260} radius={32} />
          <div style={{ height: 16 }} />
          <Skeleton height={32} width="70%" />
          <div style={{ height: 12 }} />
          <Skeleton lines={3} />
        </div>
      )}
      {error && (
        <>
          <p style={{ margin: 0 }}>
            <Link href="/shop/browse" className={styles.storeLink}>
              ← Back to browse
            </Link>
          </p>
          <ErrorMessage message={error} onRetry={reload} />
        </>
      )}
      {l && photo && (
        <div className={styles.detailWide}>
          <div className={`${styles.hero} enter`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.heroPhoto} src={photo.path} alt={altFor(photo)} width={photo.width} height={photo.height} />
            <Link href="/shop/browse" className={styles.floatBack} aria-label="Back to browse">
              <Icon name="back" />
            </Link>
          </div>

          <div className={`${styles.detail} enter`}>
            <TimeChip>Pickup until {clock(l.pickup_end)}</TimeChip>
            <h1>{l.item_name}</h1>
            <Link href={`/shop/stores/${l.store.id}`} className={styles.storeLink}>
              {l.store.name}, {l.store.district} →
            </Link>
            <p className={styles.about}>
              Made fresh today and still good to eat. The store lists it at a lower price because it is left near closing. Pick it up
              between {clock(l.pickup_start)} and {clock(l.pickup_end)}.
            </p>
            <div className={styles.facts}>
              <span className={styles.fact}>{soldOut ? "Sold out" : l.quantity <= 3 ? `Only ${l.quantity} left` : `${l.quantity} left`}</span>
              {l.store.rating_count > 0 && (
                <span className={styles.fact}>
                  <span aria-hidden="true">★</span> {l.store.rating_avg.toFixed(1)}
                  <span className="sr-only"> out of 5</span>
                </span>
              )}
            </div>

            {!soldOut && (
              <div className={styles.qtyRow}>
                <strong id="qty-label">How many?</strong>
                <Stepper value={qty} onChange={setQty} min={1} max={l.quantity} label="Quantity" />
              </div>
            )}
            {addError && <ErrorMessage message={addError} onRetry={addToCart} />}
            {added && (
              <p role="status" style={{ margin: 0 }}>
                <Link href="/shop/cart" className={styles.cartLink}>
                  Added. View your cart →
                </Link>
              </p>
            )}
            <p className={styles.small}>Prices here are made up for the prototype, and no real payment happens.</p>
          </div>
        </div>
      )}

      {l && (
        <>
          <div className="action-spacer" />
          <StickyActionBar price={<Price price={l.price_vnd * qty} regular={l.regular_price_vnd * qty} />} note={qty > 1 ? `${qty} items` : undefined}>
            <Button className={styles.addBtn} onClick={addToCart} disabled={busy || soldOut}>
              {soldOut ? "Sold out" : busy ? "Adding..." : added ? "Update cart" : "Add to cart"}
            </Button>
          </StickyActionBar>
        </>
      )}
    </>
  );
}
