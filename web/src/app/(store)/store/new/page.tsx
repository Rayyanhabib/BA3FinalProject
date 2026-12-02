"use client";

import { useMemo, useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { centsToDollars, discountPct, dollarsToCents, formatMoney } from "@/lib/format";
import { Button, Card, ErrorMessage, ListingCard, Skeleton, Stepper, SuccessCheck, useToast } from "@/components/ui";
import { Confetti } from "../_components/Confetti";
import { ItemPhoto } from "../_components/ItemPhoto";
import { DescriptionField, IncludesEditor } from "../_components/ListingExtras";
import { photoFor } from "../_components/pickPhoto";
import { StorePage } from "../_components/StorePage";
import { clock, toIso, todayAt, useLoad } from "../_components/useLoad";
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
  { start: "16:30", end: "18:00" },
  { start: "17:00", end: "18:30" },
  { start: "17:30", end: "19:00" },
];

/** Price in cents after a percent off, rounded to the nearest 25 cents. */
function priceAfter(regularCents: number, pct: number): number {
  return Math.max(25, Math.round((regularCents * (1 - pct / 100)) / 25) * 25);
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
  const [start, setStart] = useState("17:30");
  const [end, setEnd] = useState("19:00");
  const [description, setDescription] = useState("");
  const [includes, setIncludes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ qty: number; name: string } | null>(null);

  const all = useMemo(() => [...(items.data?.items ?? []), ...extra], [items.data, extra]);
  const chosen = all.find((i) => String(i.id) === itemId);
  const adding = itemId === ADD_NEW;
  const name = adding ? newName.trim() : (chosen?.name ?? "");
  const category = adding ? newCategory : (chosen?.category ?? "other");
  // Typed in dollars, kept and sent as whole cents.
  const regularNum = dollarsToCents(Number(regular));
  const priceNum = dollarsToCents(Number(price));
  const pct = regularNum > 0 && priceNum > 0 && priceNum < regularNum ? discountPct(regularNum, priceNum) : null;

  function choose(id: string, regularPrice?: number) {
    setItemId(id);
    setRegular(regularPrice !== undefined ? String(centsToDollars(regularPrice)) : "");
    setPrice("");
    setFields({});
  }

  function validate(s: number): Record<string, string> {
    const f: Record<string, string> = {};
    if (s === 0) {
      if (!itemId) f.item = "Pick an item or add a new one.";
      if (adding && !newName.trim()) f.name = "Enter the item name.";
      if (!(regularNum > 0)) f.regular = "Enter the regular price in dollars.";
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
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(includes.length ? { includes } : {}),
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
    setDescription("");
    setIncludes([]);
    setFields({});
    setError(null);
  }

  if (done) {
    return (
      <StorePage title="New listing">
        <div className={styles.donePage}><Card>
          <Confetti />
          <div className={styles.done} role="status">
            <SuccessCheck size={88} />
            <h2>Listed {done.qty} × {done.name}</h2>
            
            <div className={styles.doneActions}>
              <Button onClick={reset}>List another</Button>
              <Button href="/store/listings" variant="secondary">My listings</Button>
            </div>
          </div>
        </Card></div>
      </StorePage>
    );
  }

  return (
    <StorePage title="New listing" backHref="/store/listings">
      {items.error && <ErrorMessage message={items.error} onRetry={items.reload} />}
      <div className={styles.newLayout}><Card>
        <p className={styles.stepCount}>Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
        {error && <ErrorMessage message={error} />}
        <div key={step}>
          {step === 0 && (
            <>
              <h2 className={styles.stepTitle}>Which item is left?</h2>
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
                      <span className={styles.pickPrice}>{formatMoney(i.regular_price_vnd)}</span>
                    </button>
                  ))}
                  <button type="button" className={`${styles.pickBtn} ${styles.pickAdd}`} aria-pressed={adding} onClick={() => choose(ADD_NEW)}>
                    + Add a new item
                  </button>
                </div>
              )}
              {fields.item && <p className="field-error" role="alert">{fields.item}</p>}

              {adding && (
                <div style={{ marginTop: "var(--sp-5)" }}>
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
                    <label htmlFor="regular">Regular price ($)</label>
                    <input id="regular" type="number" inputMode="decimal" min={0.01} step={0.01} value={regular} onChange={(e) => setRegular(e.target.value)} aria-invalid={!!fields.regular} />
                    {fields.regular && <p className="field-error">{fields.regular}</p>}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <h2 className={styles.stepTitle}>How many, and what price?</h2>
              <div className={styles.qtyRow}>
                <span style={{ fontWeight: 700 }}>How many are left?</span>
                <Stepper value={quantity} onChange={setQuantity} min={1} max={200} label="Quantity" />
              </div>
              <p style={{ fontWeight: 700, margin: 0 }}>Discount</p>
              <div className={styles.chips}>
                {DISCOUNTS.map((d) => (
                  <Button key={d} size="sm" variant={pct === d && priceNum === priceAfter(regularNum, d) ? "primary" : "secondary"} onClick={() => setPrice(String(centsToDollars(priceAfter(regularNum, d))))}>
                    {d}% off
                  </Button>
                ))}
              </div>
              <div className="field">
                <label htmlFor="price">Or type your own price ($)</label>
                <input id="price" type="number" inputMode="decimal" min={0.01} step={0.01} value={price} onChange={(e) => setPrice(e.target.value)} aria-describedby="pct" aria-invalid={!!fields.price} />
                {fields.price && <p className="field-error" role="alert">{fields.price}</p>}
              </div>
              <div className={styles.live} id="pct" aria-live="polite">
                {pct !== null ? (
                  <>
                    <span className={styles.livePct}>{pct}% off</span>
                    <span className={styles.livePrice}>{formatMoney(priceNum)} instead of {formatMoney(regularNum)}</span>
                  </>
                ) : (
                  <span className={styles.livePrice}>Regular price {formatMoney(regularNum)}</span>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className={styles.stepTitle}>When can shoppers pick up?</h2>
              <p className="muted">Today, Eastern time. Pickup must end before closing.</p>
              <div className={styles.chips}>
                {WINDOWS.map((w) => (
                  <Button key={w.start} size="sm" variant={start === w.start && end === w.end ? "primary" : "secondary"} onClick={() => { setStart(w.start); setEnd(w.end); }}>
                    {clock(w.start)} to {clock(w.end)}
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
              <DescriptionField id="desc" value={description} onChange={setDescription} />
              <IncludesEditor id="includes" value={includes} onChange={setIncludes} />
              <div className={styles.review}>
                <div className={styles.thumb}><ItemPhoto image={photoFor(name, category, itemId)} /></div>
                <ul className={styles.reviewList}>
                  <li><span>Item</span><strong>{name}</strong></li>
                  <li><span>Quantity</span><strong>{quantity}</strong></li>
                  <li><span>Price</span><strong>{formatMoney(priceNum)}{pct !== null ? ` (${pct}% off)` : ""}</strong></li>
                  <li><span>Pickup</span><strong>{clock(start)} to {clock(end)}</strong></li>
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

      <aside className={styles.preview} aria-label="Preview">
        <p className={styles.previewLabel}>What shoppers see</p>
        <ListingCard
          photo={photoFor(name || "item", category, itemId || 0).path}
          name={name || "Pick an item"}
          shop={`Until ${clock(end)}`}
          meta={`${quantity} left`}
          price={priceNum > 0 ? formatMoney(priceNum) : regularNum > 0 ? formatMoney(regularNum) : "$0.00"}
          comparePrice={pct !== null ? formatMoney(regularNum) : undefined}
          discountLabel={pct !== null ? `-${pct}%` : undefined}
        />
      </aside></div>
    </StorePage>
  );
}
