"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, DiscountSticker, ErrorMessage, PageHeader, Skeleton, Stepper, StickyActionBar, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { discountPct, formatMoney, formatWindow } from "@/lib/format";
import { addListingToCart } from "../../cart/_shared";
import { loadListing } from "../../browse/_data";
import { photoForListing, styles, useAsync } from "../../browse/_parts";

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
      await addListingToCart(l, qty);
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
  const pct = l && l.regular_price_vnd > l.price_vnd ? discountPct(l.regular_price_vnd, l.price_vnd) : 0;

  return (
    <>
      <PageHeader
        title={l ? l.item_name : "Listing"}
        backHref="/shop"
        actions={
          pct > 0 ? (
            <span className={styles.stickerSlot}>
              <DiscountSticker label={`-${pct}%`} size={76} />
            </span>
          ) : undefined
        }
      />
      {loading && (
        <div aria-busy="true" aria-label="Loading">
          <Skeleton height={260} radius={22} />
          <div style={{ height: 16 }} />
          <Skeleton lines={3} />
        </div>
      )}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {l && photo && (
        <div className={styles.detailWide}>
          <div className={styles.heroPhoto}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt={photo.alt} />
          </div>

          <div className={styles.detailBody}>
            <p className={styles.detailLine}>
              <Link href={`/shop/stores/${l.store.id}`} className={styles.storeLink}>
                {l.store.name}
              </Link>
              , {l.store.district}
            </p>
            <div className={styles.facts}>
              <span className={styles.fact}>Pick up {formatWindow(l.pickup_start, l.pickup_end)}</span>
              {soldOut ? (
                <span className={`${styles.fact} ${styles.factWarn}`}>Sold out</span>
              ) : (
                l.quantity <= 3 && <span className={`${styles.fact} ${styles.factWarn}`}>Only {l.quantity} left</span>
              )}
              {l.store.rating_count > 0 && (
                <span className={styles.fact}>
                  <span aria-hidden="true">★&nbsp;</span>
                  {l.store.rating_avg.toFixed(1)}
                  <span className="sr-only"> out of 5</span>
                </span>
              )}
            </div>

            {!soldOut && (
              <div className={styles.qtyRow}>
                <strong>How many?</strong>
                <Stepper value={qty} onChange={setQty} min={1} max={l.quantity} label="Quantity" />
              </div>
            )}
            {addError && <ErrorMessage message={addError} onRetry={addToCart} />}
            {added && (
              <p role="status" style={{ margin: 0 }}>
                <Link href="/shop/cart" className={styles.cartLink}>
                  View your cart
                </Link>
              </p>
            )}
          </div>
        </div>
      )}

      {l && (
        <>
          <div className="action-spacer" />
          <StickyActionBar
            price={
              <span className="price">
                <span className="price-now">{formatMoney(l.price_vnd * qty, l.currency)}</span>
                {pct > 0 && <s className="price-was">{formatMoney(l.regular_price_vnd * qty, l.currency)}</s>}
              </span>
            }
          >
            <Button onClick={addToCart} disabled={busy || soldOut}>
              {soldOut ? "Sold out" : busy ? "Adding..." : added ? "Update cart" : "Add to cart"}
            </Button>
          </StickyActionBar>
        </>
      )}
    </>
  );
}
