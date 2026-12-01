"use client";

import { useMemo, useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { discountPct, formatVnd } from "@/lib/format";
import { Button, Card, ErrorMessage, Skeleton, Stepper, StepHeader, SuccessCheck, useToast } from "@/components/ui";
import { ItemPhoto } from "../_components/ItemPhoto";
import { photoFor } from "../_components/pickPhoto";
import { StorePage } from "../_components/StorePage";
import { toIso, todayAt, useLoad } from "../_components/useLoad";
import styles from "../_components/store.module.css";
import type { Item } from "@/lib/types";

const ADD_NEW = "new";
const STEPS = ["Item", "Price", "Pickup", "Review"];
const CATEGORIES = [
  { value: "bread", label: "Bread and pastry" },
  { value: "meal", label: "Prepared meal" },
  { value: "drink", label: "Drink" },
  { value: "dessert", label: "Dessert" },
  { value: "other", label: "Other" },
];
const DISCOUNTS = [20, 30, 40, 50];
const WINDOWS = [
  { start: "19:00", end: "20:30" },
  { start: "19:30", end: "21:00" },
  { start: "20:30", end: "22:00" },
];

/** Price after a percent off, rounded to the nearest 500 VND. */
function priceAfter(regular: number, pct: number): number {
  return Math.max(500, Math.round((regular * (1 - pct / 100)) / 500) * 500);
}

export default function NewListing() {
  const toast = useToast();
  const items = useLoad(() => api.store.items({}));
  const [extra, setExtra] = useState<Item[]>([]);
  const [step, setStep] = useState(0);
  const [itemId, setItemId] = useState("");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("bread");
  const [regular, setRegular] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState("");
  const [start, setStart] = useState("19:30");
  const [end, setEnd] = useState("21:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ qty: number; name: string } | null>(null);

  const all = useMemo(() => [...(items.data?.items ?? []), ...extra], [items.data, extra]);
  const chosen = all.find((i) => String(i.id) === itemId);
  const adding = itemId === ADD_NEW;
  const name = adding ? newName.trim() : (chosen?.name ?? "");
  const category = adding ? newCategory : (chosen?.category ?? "other");
  const regularNum = Number(regular);
  const priceNum = Number(price);
  const pct = regularNum > 0 && priceNum > 0 && priceNum < regularNum ? discountPct(regularNum, priceNum) : null;

  function choose(id: string, regularPrice?: number) {
    setItemId(id);
    setRegular(regularPrice !== undefined ? String(regularPrice) : "");
    setPrice("");
    setFields({});
  }

  function validate(s: number): Record<string, string> {
    const f: Record<string, string> = {};
    if (s === 0) {
      if (!itemId) f.item = "Pick an item or add a new one.";
      if (adding && !newName.trim()) f.name = "Enter the item name.";
      if (!(regularNum > 0)) f.regular = "Enter the regular price in VND.";
    }
    if (s === 1) {
      if (!(priceNum > 0) || priceNum >= regularNum) f.price = "The discounted price must be below the regular price.";
    }
    if (s === 2) {
      if (!start || !end || end <= start) f.window = "Pickup must end after it starts.";
    }
    return f;
  }

  function next() {
    const f = validate(step);
    setFields(f);
    if (Object.keys(f).length) return;
    setStep((s) => s + 1);
  }

  function back() {
    setFields({});
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  async function publish() {
    setError(null);
    setBusy(true);
    try {
      let id = Number(itemId);
      let label = name;
      if (adding) {
        const created = await api.store.createItem({ name: newName.trim(), category: newCategory, regular_price_vnd: regularNum });
        setExtra((x) => [...x, created]);
        id = created.id;
        label = created.name;
        setItemId(String(created.id));
      }
      await api.store.createListing({
        item_id: id,
        quantity,
        price_vnd: priceNum,
        pickup_start: toIso(todayAt(start)),
        pickup_end: toIso(todayAt(end)),
      });
      setDone({ qty: quantity, name: label });
      toast.show("Listing published");
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setFields(err.fields);
        if (err.fields.pickup_start || err.fields.pickup_end) setStep(2);
        else if (err.fields.price_vnd || err.fields.quantity) setStep(1);
      }
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setDone(null);
    setStep(0);
    setItemId("");
    setNewName("");
    setRegular("");
    setPrice("");
    setQuantity(1);
    setFields({});
    setError(null);
  }

  if (done) {
    return (
      <StorePage title="New listing">
        <Card>
          <div className={`${styles.done} pop-in`} role="status">
            <SuccessCheck size={88} />
            <h2>Listed {done.qty} × {done.name}</h2>
            <p className="muted">Shoppers can reserve it now.</p>
            <div className={styles.doneActions}>
              <Button href="/store/listings">See my listings</Button>
              <Button variant="secondary" onClick={reset}>List another item</Button>
            </div>
          </div>
        </Card>
      </StorePage>
    );
  }

  return (
    <StorePage title="New listing" subtitle="Put a leftover item on sale in four short steps.">
      <StepHeader steps={STEPS} current={step} />
      {items.error && <ErrorMessage message={items.error} onRetry={items.reload} />}
      <Card>
        {error && <ErrorMessage message={error} />}
        <div key={step} className="enter">
          {step === 0 && (
            <>
              <h2 className={styles.stepTitle}>Which item is left?</h2>
              <p className={styles.stepHint}>Tap a photo to choose it.</p>
              {items.loading ? (
                <div className={styles.pick}>
                  <Skeleton height={150} radius={24} />
                  <Skeleton height={150} radius={24} />
                </div>
              ) : (
                <div className={styles.pick}>
                  {all.map((i) => (
                    <button key={i.id} type="button" className={styles.pickBtn} aria-pressed={itemId === String(i.id)} onClick={() => choose(String(i.id), i.regular_price_vnd)}>
                      <span className={styles.pickPhoto}><ItemPhoto image={photoFor(i.name, i.category, i.id)} /></span>
                      <span className={styles.pickName}>{i.name}</span>
                      <span className={styles.pickPrice}>{formatVnd(i.regular_price_vnd)}</span>
                    </button>
                  ))}
                  <button type="button" className={`${styles.pickBtn} ${styles.pickAdd}`} aria-pressed={adding} onClick={() => choose(ADD_NEW)}>
                    + Add a new item
                  </button>
                </div>
              )}
              {fields.item && <p className="field-error" role="alert">{fields.item}</p>}

              {adding && (
                <div className="enter" style={{ marginTop: "var(--sp-5)" }}>
                  <div className={styles.cols}>
                    <div className="field">
                      <label htmlFor="name">New item name</label>
                      <input id="name" type="text" value={newName} onChange={(e) => setNewName(e.target.value)} aria-invalid={!!fields.name} />
                      {fields.name && <p className="field-error">{fields.name}</p>}
                    </div>
                    <div className="field">
                      <label htmlFor="cat">Category</label>
                      <select id="cat" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                        {CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="regular">Regular price (VND)</label>
                    <input id="regular" type="number" inputMode="numeric" min={1} value={regular} onChange={(e) => setRegular(e.target.value)} aria-invalid={!!fields.regular} />
                    {fields.regular && <p className="field-error">{fields.regular}</p>}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <h2 className={styles.stepTitle}>How many, and at what price?</h2>
              <p className={styles.stepHint}>Regular price: {formatVnd(regularNum)}</p>
              <div className={styles.qtyRow}>
                <span style={{ fontWeight: 700 }}>How many are left?</span>
                <Stepper value={quantity} onChange={setQuantity} min={1} max={200} label="Quantity" />
              </div>
              <p style={{ fontWeight: 700, margin: 0 }}>Discount</p>
              <div className={styles.chips}>
                {DISCOUNTS.map((d) => (
                  <Button key={d} size="sm" variant={pct === d && priceNum === priceAfter(regularNum, d) ? "primary" : "secondary"} onClick={() => setPrice(String(priceAfter(regularNum, d)))}>
                    {d}% off
                  </Button>
                ))}
              </div>
              <div className="field">
                <label htmlFor="price">Or type your own price (VND)</label>
                <input id="price" type="number" inputMode="numeric" min={1} value={price} onChange={(e) => setPrice(e.target.value)} aria-describedby="pct" aria-invalid={!!fields.price} />
                {fields.price && <p className="field-error" role="alert">{fields.price}</p>}
              </div>
              <div className={styles.live} id="pct" aria-live="polite">
                {pct !== null ? (
                  <>
                    <span className={styles.livePct}>{pct}% off</span>
                    <span className={styles.livePrice}>{formatVnd(priceNum)} instead of {formatVnd(regularNum)}</span>
                  </>
                ) : (
                  <span className={styles.livePrice}>The discount percent shows here as you pick or type a price.</span>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className={styles.stepTitle}>When can shoppers pick up?</h2>
              <p className={styles.stepHint}>Today, in Vietnam time. Pickup must end before your closing time.</p>
              <div className={styles.chips}>
                {WINDOWS.map((w) => (
                  <Button key={w.start} size="sm" variant={start === w.start && end === w.end ? "primary" : "secondary"} onClick={() => { setStart(w.start); setEnd(w.end); }}>
                    {w.start} to {w.end}
                  </Button>
                ))}
              </div>
              <div className={styles.pair}>
                <div className="field">
                  <label htmlFor="start">Pickup starts</label>
                  <input id="start" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="end">Pickup ends</label>
                  <input id="end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
                </div>
              </div>
              {(fields.window || fields.pickup_end || fields.pickup_start) && (
                <p className="field-error" role="alert">{fields.window ?? fields.pickup_end ?? fields.pickup_start}</p>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <h2 className={styles.stepTitle}>Check and publish</h2>
              <p className={styles.stepHint}>Shoppers will see this right away.</p>
              <div className={styles.review}>
                <div className={styles.thumb}><ItemPhoto image={photoFor(name, category, itemId)} /></div>
                <ul className={styles.reviewList}>
                  <li><span>Item</span><strong>{name}</strong></li>
                  <li><span>Quantity</span><strong>{quantity}</strong></li>
                  <li><span>Price</span><strong>{formatVnd(priceNum)}{pct !== null ? ` (${pct}% off)` : ""}</strong></li>
                  <li><span>Pickup</span><strong>{start} to {end}</strong></li>
                </ul>
              </div>
            </>
          )}
        </div>

        <div className={styles.nav}>
          {step > 0 && <Button variant="secondary" onClick={back} disabled={busy}>Back</Button>}
          {step < 3 ? (
            <Button onClick={next}>Next</Button>
          ) : (
            <Button onClick={publish} disabled={busy}>{busy ? "Publishing…" : "Publish listing"}</Button>
          )}
        </div>
      </Card>
    </StorePage>
  );
}
