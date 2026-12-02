"use client";

import { useEffect, useState } from "react";
import { Button, DiscountSticker, Drawer, ErrorMessage, PageHeader, Skeleton, Stepper, StickyActionBar, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { discountPct, formatMoney, formatWindow } from "@/lib/format";
import { loadListing } from "../browse/_data";
import { photoForListing, styles, useAsync } from "../browse/_parts";
import { addListingToCart } from "../cart/_shared";
import { useOpenPanel } from "./open";
import p from "./panels.module.css";

/** One item: in a right-side panel (`mode="panel"`) or as a full page (`mode="page"`). */
export function ItemView({ id, mode, onClose }: { id: number; mode: "panel" | "page"; onClose?: () => void }) {
  const { data: l, error, loading, reload } = useAsync(() => loadListing(id), [id]);
  const toast = useToast();
  const openPanel = useOpenPanel();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    setQty(l?.in_cart ? Math.min(l.in_cart, l.quantity) : 1);
    setAdded(false);
  }, [l]);

  async function add() {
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

  const body = (
    <div className={p.item}>
      {loading && <Skeleton height={240} radius={22} />}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {l && photo && (
        <>
          <div className={p.photo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt={photo.alt} />
          </div>
          <div className={p.priceRow}>
            <div>
              <h3 className={p.name}>{l.item_name}</h3>
              <p className={p.line}>
                <button type="button" className={p.linkBtn} onClick={() => openPanel("store", l.store.id)}>
                  {l.store.name}
                </button>
                , {l.store.district}
              </p>
            </div>
            {pct > 0 && (
              <span className={styles.stickerSlot}>
                <DiscountSticker label={`-${pct}%`} size={76} />
              </span>
            )}
          </div>
          <p className={p.price}>
            <b>{formatMoney(l.price_vnd, l.currency)}</b>
            {pct > 0 && <s>{formatMoney(l.regular_price_vnd, l.currency)}</s>}
          </p>
          <div className={styles.facts}>
            <span className={styles.fact}>Pick up {formatWindow(l.pickup_start, l.pickup_end)}</span>
            {soldOut ? (
              <span className={`${styles.fact} ${styles.factWarn}`}>Sold out</span>
            ) : (
              l.quantity <= 3 && <span className={`${styles.fact} ${styles.factWarn}`}>Only {l.quantity} left</span>
            )}
          </div>
          {l.description && <p className={p.desc}>{l.description}</p>}
          {l.includes && l.includes.length > 0 && (
            <div>
              <h4 className={p.sub}>Combo includes</h4>
              <ul className={p.includes}>
                {l.includes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {!soldOut && (
            <div className={styles.qtyRow}>
              <strong>How many?</strong>
              <Stepper value={qty} onChange={setQty} min={1} max={l.quantity} label="Quantity" />
            </div>
          )}
          {addError && <ErrorMessage message={addError} onRetry={add} />}
        </>
      )}
    </div>
  );

  const action = l && (
    <Button onClick={add} disabled={busy || soldOut}>
      {soldOut ? "Sold out" : busy ? "Adding..." : added ? "Update cart" : "Add to cart"}
    </Button>
  );

  if (mode === "panel") {
    return (
      <Drawer open onClose={onClose ?? (() => undefined)} title={l ? l.item_name : "Item"} width="480px" footer={action ? <div className={p.footer}>{action}</div> : undefined}>
        {body}
      </Drawer>
    );
  }
  return (
    <>
      <PageHeader title={l ? l.item_name : "Item"} backHref="/shop" />
      {body}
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
            {action}
          </StickyActionBar>
        </>
      )}
    </>
  );
}
