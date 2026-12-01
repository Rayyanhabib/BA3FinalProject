"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, ApiError, errorMessage } from "@/lib/api";
import { discountPct, formatVnd } from "@/lib/format";
import { Button, Card, ErrorMessage } from "@/components/ui";
import { StorePage } from "../_components/StoreNav";
import { toIso, todayAt, useLoad } from "../_components/useLoad";
import styles from "../_components/store.module.css";
import type { Item } from "@/lib/types";

const ADD_NEW = "new";

export default function NewListing() {
  const items = useLoad(() => api.store.items({}));
  const [extra, setExtra] = useState<Item[]>([]);
  const [itemId, setItemId] = useState("");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("bread");
  const [regular, setRegular] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const [start, setStart] = useState(todayAt("19:30"));
  const [end, setEnd] = useState(todayAt("21:00"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string | null>(null);

  const all = useMemo(() => [...(items.data?.items ?? []), ...extra], [items.data, extra]);
  const chosen = all.find((i) => String(i.id) === itemId);
  const adding = itemId === ADD_NEW;
  const chosenRegular = chosen?.regular_price_vnd;

  // Use the item's regular price when an existing item is picked.
  useEffect(() => {
    if (chosenRegular !== undefined) setRegular(String(chosenRegular));
  }, [chosenRegular]);

  const regularNum = Number(regular);
  const priceNum = Number(price);
  const pct = regularNum > 0 && priceNum > 0 && priceNum < regularNum ? discountPct(regularNum, priceNum) : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(null);
    const f: Record<string, string> = {};
    if (!itemId) f.item = "Pick an item or add a new one.";
    if (adding && !newName.trim()) f.name = "Enter the item name.";
    if (!(regularNum > 0)) f.regular = "Enter the regular price in VND.";
    const q = Number(quantity);
    if (!Number.isInteger(q) || q < 1 || q > 200) f.quantity = "Quantity must be a whole number from 1 to 200.";
    if (!(priceNum > 0) || priceNum >= regularNum) f.price = "The discounted price must be below the regular price.";
    if (!start || !end || end <= start) f.window = "Pickup must end after it starts.";
    setFields(f);
    if (Object.keys(f).length) return;

    setBusy(true);
    try {
      let id = Number(itemId);
      let name = chosen?.name ?? "";
      if (adding) {
        const created = await api.store.createItem({ name: newName.trim(), category: newCategory, regular_price_vnd: regularNum });
        setExtra((x) => [...x, created]);
        id = created.id;
        name = created.name;
        setItemId(String(created.id));
      }
      await api.store.createListing({ item_id: id, quantity: q, price_vnd: priceNum, pickup_start: toIso(start), pickup_end: toIso(end) });
      setDone(`Listed ${q} × ${name}. Shoppers can reserve it now.`);
      setQuantity("1");
      setPrice("");
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFields(err.fields);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <StorePage title="New listing" intro="List a leftover item at a lower price. Demo data: nothing here is a real sale.">
      {items.error && <ErrorMessage message={items.error} onRetry={items.reload} />}
      <Card>
        <form onSubmit={submit} noValidate>
          {done && (
            <p className={styles.ok} role="status">
              {done} <Link href="/store/listings">See my listings</Link>
            </p>
          )}
          {error && <ErrorMessage message={error} />}

          <div className="field">
            <label htmlFor="item">Item</label>
            <select id="item" value={itemId} onChange={(e) => setItemId(e.target.value)} aria-invalid={!!fields.item}>
              <option value="">{items.loading ? "Loading items…" : "Choose an item"}</option>
              {all.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
              <option value={ADD_NEW}>Add a new item…</option>
            </select>
            {fields.item && <p className="field-error">{fields.item}</p>}
          </div>

          {adding && (
            <div className={styles.cols}>
              <div className="field">
                <label htmlFor="name">New item name</label>
                <input id="name" type="text" value={newName} onChange={(e) => setNewName(e.target.value)} />
                {fields.name && <p className="field-error">{fields.name}</p>}
              </div>
              <div className="field">
                <label htmlFor="cat">Category</label>
                <select id="cat" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                  <option value="bread">Bread and pastry</option>
                  <option value="meal">Prepared meal</option>
                  <option value="drink">Drink</option>
                  <option value="dessert">Dessert</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          )}

          <div className={styles.cols}>
            <div className="field">
              <label htmlFor="regular">Regular price (VND)</label>
              <input id="regular" type="number" inputMode="numeric" min={1} value={regular} onChange={(e) => setRegular(e.target.value)} readOnly={!!chosen} />
              {fields.regular && <p className="field-error">{fields.regular}</p>}
            </div>
            <div className="field">
              <label htmlFor="qty">Quantity</label>
              <input id="qty" type="number" inputMode="numeric" min={1} max={200} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              {fields.quantity && <p className="field-error">{fields.quantity}</p>}
            </div>
          </div>

          <div className="field">
            <label htmlFor="price">Discounted price (VND)</label>
            <input id="price" type="number" inputMode="numeric" min={1} value={price} onChange={(e) => setPrice(e.target.value)} aria-describedby="pct" />
            <p id="pct" className={styles.meta} aria-live="polite">
              {pct !== null ? `${pct}% off: ${formatVnd(priceNum)} instead of ${formatVnd(regularNum)}` : "The discount percent shows here as you type."}
            </p>
            {fields.price && <p className="field-error">{fields.price}</p>}
          </div>

          <div className={styles.cols}>
            <div className="field">
              <label htmlFor="start">Pickup starts</label>
              <input id="start" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="end">Pickup ends</label>
              <input id="end" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
          {fields.window && <p className="field-error">{fields.window}</p>}
          {(fields.pickup_end || fields.pickup_start) && <p className="field-error">{fields.pickup_end ?? fields.pickup_start}</p>}
          <p className={styles.meta}>Pickup must end before your closing time, in Vietnam time.</p>

          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Publish listing"}</Button>
        </form>
      </Card>
    </StorePage>
  );
}
