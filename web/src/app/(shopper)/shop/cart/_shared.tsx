"use client";

// Helpers shared by the cart, checkout, orders and review pages.
// In sample mode the API returns fixed responses, so changes are kept in sessionStorage
// to let the whole flow be clicked through. In live mode the server is the source of truth.
import { USE_SAMPLES, api } from "@/lib/api";
import { sampleCart } from "@/lib/samples";
import { altFor, imageFor, type FoodImage, type ImageTag } from "@/lib/images";
import type { Cart, CartLine, OrderStatus, ShopListing, ShopOrder } from "@/lib/types";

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

/** An extra line that is sold out, so the "continue without it" path can be tried in sample mode. */
const soldOutDemoLine: CartLine = {
  listing_id: 97,
  item_name: "Che dau xanh",
  store_id: 5,
    store_name: "Sample Dessert Shop 3",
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

/** Adds or updates a listing in the same sample cart used by the cart and checkout pages. */
export async function addListingToCart(listing: ShopListing, quantity: number): Promise<Cart> {
  if (!USE_SAMPLES) return api.shop.setCartQuantity(listing.id, quantity);
  const cart = await loadCart();
  const nextLine: CartLine = {
    listing_id: listing.id,
    item_name: listing.item_name,
    store_id: listing.store.id,
    store_name: listing.store.name,
    quantity,
    price_vnd: listing.price_vnd,
    line_total_vnd: listing.price_vnd * quantity,
    available: listing.quantity > 0,
    pickup_end: listing.pickup_end,
  };
  const found = cart.lines.some((line) => line.listing_id === listing.id);
  const next = withLines(found
    ? cart.lines.map((line) => line.listing_id === listing.id ? nextLine : line)
    : [...cart.lines, nextLine]);
  write(CART_KEY, next);
  await api.shop.setCartQuantity(listing.id, quantity);
  return next;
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
    store: { id: 4, name: "Sample Bakery 1" },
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
    store: { id: 4, name: "Sample Bakery 1" },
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

/** Puts a removed line back (the undo of "Remove"). */
export async function restoreLine(cart: Cart, line: CartLine): Promise<Cart> {
  if (USE_SAMPLES) {
    const next = withLines([...cart.lines, line]);
    write(CART_KEY, next);
    await api.shop.setCartQuantity(line.listing_id, line.quantity);
    return next;
  }
  return api.shop.setCartQuantity(line.listing_id, line.quantity);
}

// ---------- photos ----------

const TAGS: [RegExp, ImageTag][] = [
  [/banh mi|bánh mì|sandwich/i, "banh-mi"],
  [/banh bao|bánh bao/i, "banh-bao"],
  [/com|cơm|rice/i, "com-tam"],
  [/xoi|xôi/i, "xoi"],
  [/che|chè/i, "che"],
  [/goi cuon|gỏi cuốn|roll/i, "goi-cuon"],
  [/pizza/i, "pizza"],
  [/croissant|pastry|cake|banh ngot/i, "pastry"],
  [/bread|bun/i, "bread"],
  [/chicken|ga /i, "rotisserie"],
  [/fruit|mango/i, "fruit"],
];

/** A stable food photo for an item or store name. */
export function photoFor(name: string, seed: number = 0): { src: string; alt: string; color: string } {
  const tag = TAGS.find(([re]) => re.test(name))?.[1] ?? (["bakery", "boxed-meal", "fresh", "bread"] as ImageTag[])[Math.abs(seed) % 4];
  const img: FoodImage = imageFor(tag, seed + name.length);
  return { src: img.path, alt: altFor(img), color: img.color };
}
