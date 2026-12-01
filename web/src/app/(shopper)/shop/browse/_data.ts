// Data helpers for the browsing pages. In sample mode (no backend) they use the larger fictional set below,
// filtered in the browser. With a backend they call the typed client.
import { api, USE_SAMPLES } from "@/lib/api";
import type { Category, ReviewList, ShopListing, ShopListingParams, ShopStore, ShopStoreParams } from "@/lib/types";

const START = "2026-12-02T17:30:00-05:00";
const END = "2026-12-02T19:00:00-05:00";
const END_LATE = "2026-12-02T19:30:00-05:00";

const stores = {
  4: { id: 4, name: "Maple Street Bakery", district: "Greencastle", rating_avg: 4.6, rating_count: 12 },
  5: { id: 5, name: "Lantern Deli", district: "Indianapolis", rating_avg: 4.3, rating_count: 9 },
  6: { id: 6, name: "Prairie Sweet Shop", district: "Bloomington", rating_avg: 4.8, rating_count: 21 },
  7: { id: 7, name: "Fieldstone Salad Co.", district: "West Lafayette", rating_avg: 4.1, rating_count: 6 },
  8: { id: 8, name: "Harbor Street Kitchen", district: "Fort Wayne", rating_avg: 4.5, rating_count: 15 },
};

function listing(
  id: number,
  item_name: string,
  category: string,
  storeId: keyof typeof stores,
  regular: number,
  price: number,
  quantity: number,
  end = END,
): ShopListing {
  return {
    id,
    item_name,
    category,
    image: category,
    store: stores[storeId],
    regular_price_vnd: regular,
    price_vnd: price,
    discount_pct: Math.round((1 - price / regular) * 100),
    quantity,
    pickup_start: START,
    pickup_end: end,
  };
}

// Higher id = listed more recently.
const LISTINGS: ShopListing[] = [
  listing(88, "Butter croissant", "bread", 4, 350, 175, 6),
  listing(89, "Sourdough loaf", "bread", 4, 700, 490, 4, END_LATE),
  listing(90, "Turkey sandwich", "sticky", 5, 800, 480, 5),
  listing(91, "Roast chicken plate", "rice", 5, 1200, 840, 3),
  listing(92, "Cookie box", "dessert", 6, 900, 450, 8, END_LATE),
  listing(93, "Brownie pair", "dessert", 6, 500, 350, 7),
  listing(94, "Chicken salad bowl", "salad", 7, 1100, 660, 4),
  listing(95, "Pasta salad", "noodle", 8, 700, 490, 2),
  listing(96, "Veggie quiche", "bread", 4, 600, 300, 10),
];

const CATEGORIES: Omit<Category, "count">[] = [
  { key: "bread", label: "Bread and pastry" },
  { key: "rice", label: "Hot meals" },
  { key: "noodle", label: "Pasta and soup" },
  { key: "sticky", label: "Sandwiches" },
  { key: "dessert", label: "Desserts" },
  { key: "salad", label: "Salads" },
];

type StoreBase = Omit<ShopStore, "is_favorite" | "active_listings">;
const STORES: StoreBase[] = [
  { id: 4, name: "Maple Street Bakery", district: "Greencastle", category: "bakery", closing_time: "19:00", rating_avg: 4.6, rating_count: 12, is_demo: true },
  { id: 5, name: "Lantern Deli", district: "Indianapolis", category: "rice", closing_time: "19:30", rating_avg: 4.3, rating_count: 9, is_demo: true },
  { id: 6, name: "Prairie Sweet Shop", district: "Bloomington", category: "dessert", closing_time: "20:00", rating_avg: 4.8, rating_count: 21, is_demo: true },
  { id: 7, name: "Fieldstone Salad Co.", district: "West Lafayette", category: "salad", closing_time: "19:00", rating_avg: 4.1, rating_count: 6, is_demo: true },
  { id: 8, name: "Harbor Street Kitchen", district: "Fort Wayne", category: "noodle", closing_time: "19:00", rating_avg: 4.5, rating_count: 15, is_demo: true },
];

const SAMPLE_REVIEWS: Record<number, ReviewList> = {
  4: {
    items: [
      { id: 21, rating: 5, comment: "Still warm, good price.", author: "Sam Rivera", created_at: "2026-12-01T19:10:00-05:00" },
      { id: 22, rating: 4, comment: "Pickup was quick. The bread was fresh.", author: "Sam Rivera", created_at: "2026-11-29T18:40:00-05:00" },
    ],
    total: 12,
    rating_avg: 4.6,
  },
};

const FAV_KEY = "favorite_stores";
function sampleFavorites(): number[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(FAV_KEY);
  if (raw === null) return [4];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === "number") : [];
  } catch {
    return [];
  }
}

function withExtras(s: StoreBase): ShopStore {
  return {
    ...s,
    is_favorite: sampleFavorites().includes(s.id),
    active_listings: LISTINGS.filter((l) => l.store.id === s.id).length,
  };
}

const matches = (text: string, q?: string) => !q || text.toLowerCase().includes(q.trim().toLowerCase());
const pause = () => new Promise((resolve) => setTimeout(resolve, 80));

export async function loadListings(params: ShopListingParams = {}): Promise<ShopListing[]> {
  if (!USE_SAMPLES) return (await api.shop.listings(params)).items;
  await pause();
  const rows = LISTINGS.filter(
    (l) =>
      (!params.category || l.category === params.category) &&
      (!params.store_id || l.store.id === params.store_id) &&
      (matches(l.item_name, params.q) || matches(l.store.name, params.q)),
  );
  return [...rows].sort((a, b) => (params.sort === "discount" ? b.discount_pct - a.discount_pct : b.id - a.id));
}

export async function loadListing(id: number): Promise<ShopListing> {
  if (!USE_SAMPLES) return api.shop.listing(id);
  await pause();
  const found = LISTINGS.find((l) => l.id === id);
  if (!found) throw new Error("This listing is no longer available.");
  return found;
}

export async function loadCategories(): Promise<Category[]> {
  if (!USE_SAMPLES) return (await api.shop.categories()).items;
  return CATEGORIES.map((c) => ({ ...c, count: LISTINGS.filter((l) => l.category === c.key).length }));
}

export async function loadStores(params: ShopStoreParams = {}): Promise<ShopStore[]> {
  if (!USE_SAMPLES) return (await api.shop.stores(params)).items;
  await pause();
  const rows = STORES.map(withExtras).filter(
    (s) => (!params.favorites || s.is_favorite) && (matches(s.name, params.q) || matches(s.district, params.q)),
  );
  return rows.sort((a, b) => (params.sort === "name" ? a.name.localeCompare(b.name) : b.rating_avg - a.rating_avg));
}

export async function loadStore(id: number): Promise<ShopStore> {
  if (!USE_SAMPLES) return api.shop.store(id);
  await pause();
  const found = STORES.find((s) => s.id === id);
  if (!found) throw new Error("This store could not be found.");
  return withExtras(found);
}

export async function loadFavorites(): Promise<ShopStore[]> {
  if (!USE_SAMPLES) return (await api.shop.favorites()).items;
  return loadStores({ favorites: true });
}

export async function loadReviews(storeId: number): Promise<ReviewList> {
  if (!USE_SAMPLES) return api.reviews.list(storeId);
  return SAMPLE_REVIEWS[storeId] ?? { items: [], total: 0, rating_avg: 0 };
}

export async function setFavorite(storeId: number, on: boolean): Promise<void> {
  if (on) await api.shop.addFavorite(storeId);
  else await api.shop.removeFavorite(storeId);
  if (USE_SAMPLES) {
    const next = new Set(sampleFavorites());
    if (on) next.add(storeId);
    else next.delete(storeId);
    window.localStorage.setItem(FAV_KEY, JSON.stringify([...next]));
  }
}
