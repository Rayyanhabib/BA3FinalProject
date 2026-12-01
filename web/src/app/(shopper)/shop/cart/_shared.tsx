"use client";

// Helpers shared by the cart, checkout, orders and review pages. Demo data only.
// In sample mode the API returns fixed responses, so changes are kept in sessionStorage
// to let the whole flow be clicked through. In live mode the server is the source of truth.
import { USE_SAMPLES, api } from "@/lib/api";
import { sampleCart } from "@/lib/samples";
import type { Cart, CartLine, OrderStatus, ShopOrder } from "@/lib/types";

const CSS = `
.sh-lines { list-style: none; margin: 0 0 1rem; padding: 0; display: grid; gap: .75rem; }
.sh-line { background: #fff; border: 1px solid var(--line); border-radius: var(--radius); padding: .75rem; display: grid; gap: .5rem; }
.sh-line h3 { margin: 0; font-size: 1rem; }
.sh-line-top { display: flex; justify-content: space-between; gap: .5rem; align-items: flex-start; flex-wrap: wrap; }
.sh-qty { display: inline-flex; align-items: center; gap: .25rem; }
.sh-qty button { width: 44px; height: 44px; border-radius: 50%; border: 2px solid var(--green-700); background: #fff; color: var(--green-900); font-size: 1.25rem; font-weight: 700; cursor: pointer; }
.sh-qty button:disabled { opacity: .5; cursor: not-allowed; }
.sh-qty output { min-width: 2.5rem; text-align: center; font-weight: 700; font-size: 1.1rem; }
.sh-total { display: flex; justify-content: space-between; align-items: baseline; font-size: 1.25rem; font-weight: 700; padding: .75rem 0; border-top: 2px solid var(--line); }
.sh-notice { background: var(--amber-100); color: var(--amber-900); border: 1px solid var(--amber-400); border-radius: var(--radius); padding: .75rem 1rem; margin-bottom: 1rem; }
.sh-notice p { margin: 0 0 .5rem; font-weight: 600; }
.sh-notice p:last-child { margin: 0; }
.sh-steps { display: flex; gap: .5rem; list-style: none; margin: 0 0 1rem; padding: 0; flex-wrap: wrap; }
.sh-steps li { padding: .25rem .8rem; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); font-weight: 600; font-size: .9rem; }
.sh-steps li[aria-current="step"] { background: var(--green-100); color: var(--green-900); border-color: var(--green-700); }
.sh-stack { display: grid; gap: 1rem; margin-bottom: 1rem; }
.sh-radios { display: flex; flex-wrap: wrap; gap: .5rem; border: 0; padding: 0; margin: .5rem 0 0; }
.sh-radios label { min-height: 44px; display: inline-flex; align-items: center; gap: .4rem; padding: 0 .9rem; border: 1px solid var(--line); border-radius: 999px; background: #fff; cursor: pointer; font-weight: 600; }
.sh-radios label:has(input:checked) { background: var(--green-700); border-color: var(--green-700); color: #fff; }
.sh-radios label:has(input:disabled) { opacity: .6; cursor: not-allowed; }
.sh-radios label:has(input:focus-visible) { outline: 3px solid var(--blue-700); outline-offset: 2px; }
.sh-radios input { accent-color: var(--green-700); }
.sh-demo-pay { border: 2px dashed var(--amber-400); background: var(--amber-100); color: var(--amber-900); border-radius: var(--radius); padding: 1rem; }
.sh-demo-pay h2 { margin: 0 0 .5rem; }
.sh-momo { display: flex; align-items: center; gap: .75rem; background: #fff; border: 1px solid var(--line); border-radius: var(--radius); padding: .75rem; margin: .75rem 0; color: var(--ink); }
.sh-momo-mark { width: 44px; height: 44px; border-radius: 10px; background: var(--green-100); color: var(--green-900); font-weight: 800; display: flex; align-items: center; justify-content: center; }
.sh-code-box { text-align: center; background: var(--green-100); border: 3px solid var(--green-700); border-radius: var(--radius); padding: 1rem .5rem; margin: .75rem 0; }
.sh-code-label { margin: 0; font-weight: 600; color: var(--green-900); }
.sh-code { margin: .25rem 0 0; font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace; font-weight: 800; font-size: clamp(2.5rem, 14vw, 4.5rem); letter-spacing: .15em; color: var(--ink); line-height: 1.1; word-break: break-all; }
.sh-order { background: #fff; border: 1px solid var(--line); border-radius: var(--radius); padding: .75rem 1rem; display: grid; gap: .5rem; }
.sh-order h3 { margin: 0; font-size: 1.05rem; }
.sh-order-head { display: flex; justify-content: space-between; gap: .5rem; align-items: center; flex-wrap: wrap; }
.sh-order ul.sh-items { margin: 0; padding-left: 1.1rem; }
.sh-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.sh-stars { display: flex; gap: .25rem; border: 0; padding: 0; margin: .5rem 0; }
.sh-stars label { cursor: pointer; font-size: 2.25rem; line-height: 1; padding: .1rem .2rem; min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; color: #b9bdb6; }
.sh-stars label.on { color: var(--amber-900); }
.sh-stars input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.sh-stars label:has(input:focus-visible) { outline: 3px solid var(--blue-700); border-radius: 8px; }
.sh-textarea { width: 100%; min-height: 6rem; font: inherit; padding: .6rem; border: 1px solid var(--line); border-radius: 8px; }
.sh-sub { display: flex; gap: .25rem; margin: 0 0 1rem; }
.sh-sub a { padding: .4rem .9rem; border-radius: 999px; text-decoration: none; color: var(--muted); font-weight: 600; min-height: 44px; display: inline-flex; align-items: center; }
.sh-sub a[aria-current="page"] { background: var(--green-100); color: var(--green-900); }
`;

export function ShopStyles() {
  return <style>{CSS}</style>;
}

// ---------- sample-mode storage ----------

const CART_KEY = "demo_shopper_cart";
const PLACED_KEY = "demo_shopper_orders";
const OVERRIDE_KEY = "demo_shopper_order_overrides";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  if (typeof window !== "undefined") window.sessionStorage.setItem(key, JSON.stringify(value));
}

/** An extra line that is sold out, so the "continue without it" path can be tried in the demo. */
const soldOutDemoLine: CartLine = {
  listing_id: 97,
  item_name: "Che ba mau (demo)",
  store_id: 5,
  store_name: "Quan Che Demo",
  quantity: 1,
  price_vnd: 12000,
  line_total_vnd: 12000,
  available: false,
  pickup_end: sampleCart.lines[0].pickup_end,
};

export function totalOf(lines: CartLine[]): number {
  return lines.filter((l) => l.available).reduce((sum, l) => sum + l.line_total_vnd, 0);
}

export function withLines(lines: CartLine[]): Cart {
  return { lines, total_vnd: totalOf(lines) };
}

export async function loadCart(): Promise<Cart> {
  if (USE_SAMPLES) return read<Cart>(CART_KEY, withLines([...sampleCart.lines, soldOutDemoLine]));
  return api.shop.cart();
}

/** Applies a quantity change and returns the new cart. 0 removes the line. */
export async function changeQuantity(cart: Cart, listingId: number, quantity: number): Promise<Cart> {
  if (quantity <= 0) return removeLine(cart, listingId);
  if (USE_SAMPLES) {
    const lines = cart.lines.map((l) =>
      l.listing_id === listingId ? { ...l, quantity, line_total_vnd: l.price_vnd * quantity } : l,
    );
    const next = withLines(lines);
    write(CART_KEY, next);
    await api.shop.setCartQuantity(listingId, quantity);
    return next;
  }
  return api.shop.setCartQuantity(listingId, quantity);
}

export async function removeLine(cart: Cart, listingId: number): Promise<Cart> {
  await api.shop.removeFromCart(listingId);
  if (USE_SAMPLES) {
    const next = withLines(cart.lines.filter((l) => l.listing_id !== listingId));
    write(CART_KEY, next);
    return next;
  }
  return api.shop.cart();
}

// ---------- pickup times ----------

const VN_OFFSET_MIN = 7 * 60;

/** ISO 8601 with +07:00, as the contract uses. */
export function toVnIso(date: Date): string {
  const shifted = new Date(date.getTime() + VN_OFFSET_MIN * 60000);
  return shifted.toISOString().replace(/\.\d{3}Z$/, "+07:00");
}

/** Up to 8 pickup slots, 15 minutes apart, ending at the window end and still in the future. */
export function pickupSlots(windowEndIso: string, now = new Date()): string[] {
  const end = new Date(windowEndIso).getTime();
  const slots: string[] = [];
  for (let k = 0; k < 8; k++) {
    const t = end - k * 15 * 60000;
    if (t > now.getTime()) slots.unshift(toVnIso(new Date(t)));
  }
  return slots;
}

export interface StoreGroup {
  storeId: number;
  storeName: string;
  lines: CartLine[];
  /** Earliest pickup end among the lines. */
  pickupEnd: string;
  subtotal: number;
}

export function groupByStore(lines: CartLine[]): StoreGroup[] {
  const groups = new Map<number, StoreGroup>();
  for (const l of lines) {
    const g = groups.get(l.store_id) ?? { storeId: l.store_id, storeName: l.store_name, lines: [], pickupEnd: l.pickup_end, subtotal: 0 };
    g.lines.push(l);
    g.subtotal += l.line_total_vnd;
    if (new Date(l.pickup_end) < new Date(g.pickupEnd)) g.pickupEnd = l.pickup_end;
    groups.set(l.store_id, g);
  }
  return [...groups.values()];
}

// ---------- checkout and orders ----------

function makeCode(seed: number): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let n = seed * 7919 + 13;
  let out = "";
  for (let i = 0; i < 6; i++) {
    n = (n * 31 + 17) % 100003;
    out += chars[n % chars.length];
  }
  return out;
}

export async function placeOrders(cart: Cart, pickupByStore: Record<string, string>) {
  const res = await api.shop.checkout({ payment: "demo_paid", pickup_time_by_store: pickupByStore });
  if (!USE_SAMPLES) return res;
  const placed = read<ShopOrder[]>(PLACED_KEY, []);
  const orders: ShopOrder[] = groupByStore(cart.lines.filter((l) => l.available)).map((g, i) => {
    const pick = pickupByStore[String(g.storeId)] ?? g.pickupEnd;
    return {
      id: 600 + placed.length + i,
      store: { id: g.storeId, name: g.storeName },
      pickup_code: makeCode(placed.length + i + g.storeId),
      status: "reserved",
      total_vnd: g.subtotal,
      pickup_start: pick,
      pickup_end: g.pickupEnd,
      lines: g.lines.map((l) => ({ item_name: l.item_name, quantity: l.quantity, unit_price_vnd: l.price_vnd })),
      can_review: false,
      reviewed: false,
    };
  });
  write(PLACED_KEY, [...orders, ...placed]);
  // Sold-out lines stay in the cart, as the server does.
  write(CART_KEY, withLines(cart.lines.filter((l) => !l.available)));
  return { orders, payment_note: res.payment_note };
}

const demoOrders: ShopOrder[] = [
  {
    id: 410,
    store: { id: 4, name: "Tiem Banh Sao Mai" },
    pickup_code: "H4P9WD",
    status: "picked_up",
    total_vnd: 45000,
    pickup_start: "2026-11-28T18:30:00+07:00",
    pickup_end: "2026-11-28T20:00:00+07:00",
    lines: [{ item_name: "Banh mi thit", quantity: 3, unit_price_vnd: 15000 }],
    can_review: true,
    reviewed: false,
  },
  {
    id: 388,
    store: { id: 4, name: "Tiem Banh Sao Mai" },
    pickup_code: "R2T6NB",
    status: "picked_up",
    total_vnd: 28000,
    pickup_start: "2026-11-25T18:00:00+07:00",
    pickup_end: "2026-11-25T19:30:00+07:00",
    lines: [{ item_name: "Banh bao", quantity: 2, unit_price_vnd: 14000 }],
    can_review: false,
    reviewed: true,
  },
];

type Override = { status?: OrderStatus; reviewed?: boolean };

function applyOverrides(orders: ShopOrder[]): ShopOrder[] {
  const o = read<Record<string, Override>>(OVERRIDE_KEY, {});
  return orders.map((x) => {
    const ov = o[x.id];
    if (!ov) return x;
    const status = ov.status ?? x.status;
    const reviewed = ov.reviewed ?? x.reviewed;
    return { ...x, status, reviewed, can_review: status === "picked_up" && !reviewed };
  });
}

function setOverride(id: number, patch: Override) {
  const o = read<Record<string, Override>>(OVERRIDE_KEY, {});
  write(OVERRIDE_KEY, { ...o, [id]: { ...o[id], ...patch } });
}

export async function loadOrders(): Promise<ShopOrder[]> {
  if (!USE_SAMPLES) return (await api.shop.orders({ limit: 100 })).items;
  const placed = read<ShopOrder[]>(PLACED_KEY, []);
  const seedUpcoming = (await api.shop.orders()).items; // the fixed sample order
  return applyOverrides([...placed, ...seedUpcoming, ...demoOrders]);
}

export async function loadOrder(id: number): Promise<ShopOrder> {
  if (!USE_SAMPLES) return api.shop.order(id);
  const found = (await loadOrders()).find((o) => o.id === id);
  if (!found) throw new Error("not found");
  return found;
}

export async function cancelOrder(id: number): Promise<ShopOrder> {
  const res = await api.shop.cancelOrder(id);
  if (USE_SAMPLES) {
    setOverride(id, { status: "cancelled" });
    return loadOrder(id);
  }
  return res;
}

export async function submitReview(orderId: number, rating: number, comment: string) {
  const res = await api.reviews.create({ order_id: orderId, rating, comment: comment.trim() || undefined });
  if (USE_SAMPLES) setOverride(orderId, { reviewed: true });
  return res;
}

export function Stars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      {"☆".repeat(5 - value)}
    </span>
  );
}

export function OrderItems({ order }: { order: ShopOrder }) {
  return (
    <ul className="sh-items">
      {order.lines.map((l, i) => (
        <li key={i}>
          {l.quantity} x {l.item_name}
        </li>
      ))}
    </ul>
  );
}

/** Big pickup code, readable at arm's length. */
export function PickupCode({ code }: { code: string }) {
  return (
    <div className="sh-code-box">
      <p className="sh-code-label">Pickup code</p>
      <p className="sh-code" aria-label={`Pickup code ${code.split("").join(" ")}`}>
        {code}
      </p>
    </div>
  );
}
