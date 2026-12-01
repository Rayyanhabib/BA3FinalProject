// Fictional stores and listings used when there is no backend. Indiana stores are priced in US cents and
// Ho Chi Minh City stores in whole dong. Every name, rating and review is made up.
import type { Category, ReviewList, ShopListing, ShopListingParams, ShopStore, ShopStoreParams, StoreSummary } from "./types";

type Currency = "USD" | "VND";
type StoreBase = Omit<ShopStore, "is_favorite" | "active_listings">;

const IN_START = "2026-12-02T17:30:00-05:00";
const IN_END = "2026-12-02T19:00:00-05:00";
const IN_END_LATE = "2026-12-02T19:30:00-05:00";
const VN_START = "2026-12-02T18:30:00+07:00";
const VN_END = "2026-12-02T20:30:00+07:00";
const VN_END_LATE = "2026-12-02T21:00:00+07:00";

function store(id: number, name: string, district: string, region: string, currency: Currency, rating_avg: number, rating_count: number): StoreSummary {
  return { id, name, district, region, currency, rating_avg, rating_count };
}

const stores: Record<number, StoreSummary> = {
  4: store(4, "Maple Street Bakery", "Greencastle", "greencastle", "USD", 4.6, 12),
  5: store(5, "Lantern Deli", "Indianapolis", "indianapolis", "USD", 4.3, 9),
  6: store(6, "Prairie Sweet Shop", "Bloomington", "bloomington", "USD", 4.8, 21),
  7: store(7, "Fieldstone Salad Co.", "West Lafayette", "west-lafayette", "USD", 4.1, 6),
  8: store(8, "Harbor Street Kitchen", "Fort Wayne", "fort-wayne", "USD", 4.5, 15),
  9: store(9, "Riverside Bakery", "District 1", "ho-chi-minh-city", "VND", 4.5, 18),
  10: store(10, "Jasmine Kitchen", "District 3", "ho-chi-minh-city", "VND", 4.4, 11),
  11: store(11, "Palm Leaf Dessert Bar", "Binh Thanh", "ho-chi-minh-city", "VND", 4.7, 14),
  12: store(12, "Corner Salad House", "Phu Nhuan", "ho-chi-minh-city", "VND", 4.2, 7),
  13: store(13, "Tamarind Grill", "Thu Duc", "ho-chi-minh-city", "VND", 4.6, 10),
};

function listing(
  id: number,
  item_name: string,
  category: string,
  storeId: number,
  regular: number,
  price: number,
  quantity: number,
  options: { late?: boolean; image?: string } = {},
): ShopListing {
  const s = stores[storeId];
  const vn = s.currency === "VND";
  return {
    id,
    item_name,
    category,
    image: options.image ?? category,
    store: s,
    regular_price_vnd: regular,
    price_vnd: price,
    discount_pct: Math.round((1 - price / regular) * 100),
    quantity,
    pickup_start: vn ? VN_START : IN_START,
    pickup_end: options.late ? (vn ? VN_END_LATE : IN_END_LATE) : vn ? VN_END : IN_END,
    region: s.region,
    currency: s.currency,
  };
}

// Higher id = listed more recently. Indiana prices are cents; Ho Chi Minh City prices are whole dong.
export const SAMPLE_LISTINGS: ShopListing[] = [
  listing(88, "Butter croissant", "bread", 4, 350, 175, 6),
  listing(89, "Sourdough loaf", "bread", 4, 700, 490, 4, { late: true }),
  listing(90, "Turkey sandwich", "sticky", 5, 800, 480, 5),
  listing(91, "Roast chicken plate", "rice", 5, 1200, 840, 3),
  listing(92, "Cookie box", "dessert", 6, 900, 450, 8, { late: true }),
  listing(93, "Brownie pair", "dessert", 6, 500, 350, 7),
  listing(94, "Chicken salad bowl", "salad", 7, 1100, 660, 4),
  listing(95, "Pasta salad", "noodle", 8, 700, 490, 2),
  listing(96, "Veggie quiche", "bread", 4, 600, 300, 10),
  listing(97, "Pork baguette sandwich", "bread", 9, 35000, 21000, 6, { image: "banh-mi-closeup" }),
  listing(98, "Steamed pork buns (2)", "bread", 9, 40000, 24000, 5, { image: "banh-bao" }),
  listing(99, "Broken rice plate", "rice", 10, 65000, 39000, 4, { image: "com-tam" }),
  listing(100, "Chicken rice box", "rice", 10, 80000, 48000, 3, { image: "meal-box" }),
  listing(101, "Sticky rice box", "sticky", 11, 45000, 27000, 8, { image: "xoi-rainbow", late: true }),
  listing(102, "Sweet bean dessert cup", "dessert", 11, 50000, 30000, 7, { image: "che-bowls" }),
  listing(103, "Fresh spring rolls (4)", "salad", 12, 70000, 42000, 5, { image: "goi-cuon" }),
  listing(104, "Chicken salad bowl", "salad", 12, 95000, 57000, 4, { image: "fresh-food-shelf" }),
  listing(105, "Roast chicken half", "rice", 13, 120000, 72000, 3, { image: "rotisserie-chickens" }),
  listing(106, "Dragon fruit and mango cup", "dessert", 13, 55000, 33000, 6, { image: "dragon-fruit-mango", late: true }),
];

export const SAMPLE_CATEGORIES: Omit<Category, "count">[] = [
  { key: "bread", label: "Bread and pastry" },
  { key: "rice", label: "Hot meals" },
  { key: "noodle", label: "Pasta and soup" },
  { key: "sticky", label: "Sandwiches" },
  { key: "dessert", label: "Desserts" },
  { key: "salad", label: "Salads" },
];

function storeBase(id: number, category: string, closing_time: string): StoreBase {
  const s = stores[id];
  return { ...s, region: s.region, currency: s.currency, category, closing_time, is_demo: true } as StoreBase;
}

export const SAMPLE_STORES: StoreBase[] = [
  storeBase(4, "bakery", "19:00"),
  storeBase(5, "rice", "19:30"),
  storeBase(6, "dessert", "20:00"),
  storeBase(7, "salad", "19:00"),
  storeBase(8, "noodle", "19:00"),
  storeBase(9, "bakery", "21:00"),
  storeBase(10, "rice", "21:00"),
  storeBase(11, "dessert", "21:30"),
  storeBase(12, "salad", "20:30"),
  storeBase(13, "rice", "21:30"),
];

export const SAMPLE_REVIEWS: Record<number, ReviewList> = {
  4: {
    items: [
      { id: 21, rating: 5, comment: "Still warm, good price.", author: "Sam Rivera", created_at: "2026-12-01T19:10:00-05:00" },
      { id: 22, rating: 4, comment: "Pickup was quick. The bread was fresh.", author: "Sam Rivera", created_at: "2026-11-29T18:40:00-05:00" },
    ],
    total: 12,
    rating_avg: 4.6,
  },
};

const matches = (text: string, q?: string) => !q || text.toLowerCase().includes(q.trim().toLowerCase());

/** Filters the fictional listings the way the real backend would. */
export function filterSampleListings(params: ShopListingParams = {}): ShopListing[] {
  const rows = SAMPLE_LISTINGS.filter(
    (l) =>
      (!params.region || l.region === params.region) &&
      (!params.category || l.category === params.category) &&
      (!params.store_id || l.store.id === params.store_id) &&
      (matches(l.item_name, params.q) || matches(l.store.name, params.q)),
  );
  return [...rows].sort((a, b) => (params.sort === "discount" ? b.discount_pct - a.discount_pct : b.id - a.id));
}

/** Filters the fictional stores. `favoriteIds` are the stores the shopper has starred. */
export function filterSampleStores(params: ShopStoreParams = {}, favoriteIds: number[] = []): ShopStore[] {
  const rows = SAMPLE_STORES.map((s) => ({
    ...s,
    is_favorite: favoriteIds.includes(s.id),
    active_listings: SAMPLE_LISTINGS.filter((l) => l.store.id === s.id).length,
  })).filter(
    (s) =>
      (!params.region || s.region === params.region) &&
      (!params.favorites || s.is_favorite) &&
      (matches(s.name, params.q) || matches(s.district, params.q)),
  );
  return rows.sort((a, b) => (params.sort === "name" ? a.name.localeCompare(b.name) : b.rating_avg - a.rating_avg));
}
