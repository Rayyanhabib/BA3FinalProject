"use client";

import { useState } from "react";
import { api, errorMessage, USE_SAMPLES } from "@/lib/api";
import { centsToDollars, dollarsToCents, formatMoney, formatWindow } from "@/lib/format";
import { altFor } from "@/lib/images";
import type { ListingPatch, StoreListing } from "@/lib/types";
import { Button, Drawer, ErrorMessage, Price, Stepper, StatusChip, useToast } from "@/components/ui";
import { DescriptionField, IncludesEditor } from "./ListingExtras";
import { photoFor } from "./pickPhoto";
import styles from "./store.module.css";

/** Side panel for one listing: details, and Edit, Pause and Remove for a live listing. */
export function ListingPanel({
  listing,
  onClose,
  onChange,
}: {
  listing: StoreListing;
  onClose: () => void;
  onChange: (l: StoreListing) => void;
}) {
  const toast = useToast();
  const [mode, setMode] = useState<"view" | "edit" | "remove">("view");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(listing.quantity);
  const [price, setPrice] = useState(String(centsToDollars(listing.price_vnd)));
  const [description, setDescription] = useState(listing.description ?? "");
  const [includes, setIncludes] = useState<string[]>(listing.includes ?? []);

  const photo = photoFor(listing.item_name, "other", listing.item_id);
  const live = listing.status === "active" || listing.status === "paused";
  const minQty = Math.max(1, listing.reserved_units);

  async function apply(patch: ListingPatch, message: string): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const res = await api.store.updateListing(listing.id, patch);
      // Sample mode answers with a fixed listing, so keep this one and apply the change to it.
      const next = (USE_SAMPLES ? { ...listing, ...patch } : { ...listing, ...res }) as StoreListing;
      onChange(next);
      toast.show(message);
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const cents = dollarsToCents(Number(price));
    if (!(cents > 0) || cents >= listing.regular_price_vnd) {
      setError(`The price must be above $0.00 and below the regular price, ${formatMoney(listing.regular_price_vnd)}.`);
      return;
    }
    const ok = await apply(
      { quantity: qty, price_vnd: cents, description: description.trim(), includes },
      "Listing saved",
    );
    if (ok) setMode("view");
  }

  async function remove() {
    if (await apply({ status: "cancelled" }, "Listing removed")) onClose();
  }

  let footer: React.ReactNode = null;
  if (live && mode === "view") {
    footer = (
      <div className={styles.footerRow} data-role="store">
        <Button size="sm" variant="secondary" onClick={() => { setError(null); setMode("edit"); }}>Edit</Button>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => apply({ status: listing.status === "paused" ? "active" : "paused" }, listing.status === "paused" ? "Listing resumed" : "Listing paused")}>
          {listing.status === "paused" ? "Resume" : "Pause"}
        </Button>
        <Button size="sm" variant="danger" onClick={() => { setError(null); setMode("remove"); }}>Remove</Button>
      </div>
    );
  } else if (mode === "edit") {
    footer = (
      <div className={styles.footerRow} data-role="store">
        <Button size="sm" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
        <Button size="sm" variant="secondary" onClick={() => { setMode("view"); setError(null); }} disabled={busy}>Cancel</Button>
      </div>
    );
  } else if (mode === "remove") {
    footer = (
      <div className={styles.footerRow} data-role="store">
        <Button size="sm" variant="danger" onClick={remove} disabled={busy}>{busy ? "Removing…" : "Yes, remove"}</Button>
        <Button size="sm" variant="secondary" onClick={() => setMode("view")} disabled={busy}>Keep it</Button>
      </div>
    );
  }

  return (
    <Drawer open onClose={() => !busy && onClose()} title={listing.item_name} width="480px" footer={footer}>
      <div className={styles.panel} data-role="store">
        {error && <ErrorMessage message={error} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.panelPhoto} src={photo.path} alt={altFor(photo)} loading="lazy" />

        {mode === "edit" ? (
          <>
            <div className={styles.qtyRow}>
              <span style={{ fontWeight: 700 }}>How many are left?</span>
              <Stepper value={qty} onChange={setQty} min={minQty} max={200} label="Quantity" />
            </div>
            <div className="field">
              <label htmlFor="edit-price">Price ($)</label>
              <input id="edit-price" type="number" inputMode="decimal" min={0.01} step={0.01} value={price} onChange={(e) => setPrice(e.target.value)} />
              <p className={styles.meta}>Regular price {formatMoney(listing.regular_price_vnd)}</p>
            </div>
            <DescriptionField id="edit-desc" value={description} onChange={setDescription} />
            <IncludesEditor id="edit-includes" value={includes} onChange={setIncludes} />
          </>
        ) : mode === "remove" ? (
          <p>
            {listing.item_name} will no longer be available to shoppers.
            {listing.reserved_units > 0 ? ` ${listing.reserved_units} units are already reserved, so check your orders first.` : ""}
          </p>
        ) : (
          <>
            <div className={styles.panelTop}>
              <Price price={listing.price_vnd} regular={listing.regular_price_vnd} />
              <StatusChip status={listing.status} />
            </div>
            <dl className={styles.facts}>
              <div><dt>Pickup</dt><dd>{formatWindow(listing.pickup_start, listing.pickup_end)}</dd></div>
              <div><dt>Left</dt><dd>{listing.quantity}</dd></div>
              <div><dt>Reserved</dt><dd>{listing.reserved_units}</dd></div>
            </dl>
            {listing.description && <p>{listing.description}</p>}
            {listing.includes && listing.includes.length > 0 && (
              <>
                <h3 className={styles.panelH}>Included</h3>
                <ul className={styles.includeList}>
                  {listing.includes.map((v, i) => (
                    <li key={`${v}-${i}`}><span>{v}</span></li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}
