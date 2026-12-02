// Fixed fictional responses, copied from the examples in web/API.md. Money is in US cents.
import type {
  Backtest,
  Cart,
  CharityRequest,
  CheckoutResponse,
  Category,
  Donation,
  FeedStatus,
  FeedUploadResponse,
  Forecast,
  ForecastResults,
  Health,
  Item,
  ModeResponse,
  NotificationList,
  Review,
  ReviewList,
  Role,
  ShopListing,
  ShopOrder,
  ShopStore,
  StoreListing,
  ListingStatus,
  StoreOrder,
  Suggestion,
  SuggestionStats,
  User,
} from "./types";
import { SAMPLE_LISTINGS } from "./sampleShop";

const PICKUP_START = "2026-12-02T17:30:00-05:00";
const PICKUP_END = "2026-12-02T19:00:00-05:00";

export const sampleUsers: Record<Role, User> = {
  shopper: { id: 11, role: "shopper", display_name: "Avery Collins", store_id: null, store_mode: null, charity_id: null },
  store: { id: 12, role: "store", display_name: "Dana Whitfield", store_id: 4, store_mode: "connected", charity_id: null },
  charity: { id: 13, role: "charity", display_name: "Heartland Pantry team", store_id: null, store_mode: null, charity_id: 2 },
};

export const sampleHealth: Health = {
  status: "ok",
  model: "surplusiq_v1",
  model_loaded: true,
  db: "ok",
  time: "2026-12-02T09:00:00-05:00",
};

export const sampleItem: Item = { id: 31, name: "Butter croissant", category: "bread", regular_price_vnd: 350, active: true };

export const sampleStoreListing: StoreListing = {
  id: 88,
  item_id: 31,
  item_name: "Butter croissant",
  quantity: 6,
  regular_price_vnd: 350,
  price_vnd: 175,
  discount_pct: 50,
  pickup_start: PICKUP_START,
  pickup_end: PICKUP_END,
  status: "active",
  from_suggestion: false,
  reserved_units: 2,
  region: "greencastle",
  currency: "USD",
};

export const sampleModeResponse: ModeResponse = {
  store_mode: "connected",
  feed_key: "fk_9d2c...",
  note: "Shown once. Only a hash is stored.",
};

export const sampleStoreOrder: StoreOrder = {
  id: 501,
  pickup_code: "K7M2QX",
  status: "reserved",
  shopper_name: "Avery Collins",
  total_vnd: 350,
  pickup_start: PICKUP_START,
  pickup_end: PICKUP_END,
  lines: [{ item_name: "Butter croissant", quantity: 2, unit_price_vnd: 175 }],
};

export const sampleDonation: Donation = {
  id: 70,
  item_id: 31,
  item_name: "Butter croissant",
  quantity: 4,
  status: "offered",
  charity_name: null,
  offer_start: "2026-12-02T19:00:00-05:00",
  offer_end: "2026-12-02T20:30:00-05:00",
  pickup_at: null,
};

export const sampleForecast: Forecast = {
  store_id: 4,
  date: "2026-12-02",
  service: 0.8,
  history_days: 150,
  last_sale_date: "2026-12-01",
  data_label: "synthetic",
  items: [
    {
      item_id: 31,
      item_name: "Butter croissant",
      forecast_median: 38,
      low_10: 29,
      high_90: 49,
      recommended_make: 45,
      expected_leftover: 6,
      chance_sell_out: 0.18,
      habit_make: 49,
      habit_expected_leftover: 11.2,
      habit_chance_sell_out: 0.05,
      surplus_to_list: 6,
      history_days: 26,
      confidence: "high",
    },
  ],
};

export const sampleBacktest: Backtest = {
  store_id: 4,
  days: 28,
  service: 0.8,
  data_label: "synthetic",
  usable_rows: 152,
  model: { waste_pct: 9.4, missed_pct: 6.1 },
  assumed_habit: { waste_pct: 17.8, missed_pct: 5.9 },
  waste_note: "Waste figures are simulated against an assumed habit (last week x 1.15). Public data has no production records.",
  daily: [{ date: "2026-11-04", actual_sales: 40, model_make: 43, habit_make: 46 }],
};

export const sampleResults: ForecastResults = {
  profile: "quick",
  datasets: [
    { name: "FreshRetailNet-50K", market: "China", unit: "normalized units", mae_change_pct: -21.7 },
    { name: "Favorita", market: "Ecuador", unit: "units", mae_change_pct: -25.9 },
    { name: "Dominick's", market: "Chicago, United States", unit: "US dollars", mae_change_pct: -38.8 },
  ],
  baseline: "same day last week",
  notes: [
    "Each dataset was trained and tested separately. No transfer test was run.",
    "Waste figures are simulated against an assumed habit (last week x 1.15).",
  ],
};

export const sampleFeedStatus: FeedStatus = { last_sale_at: "2026-12-02T10:12:00-05:00", sales_today: 17, source: "feed" };

export const sampleUpload: FeedUploadResponse = {
  rows_loaded: 1260,
  items: 6,
  days: 210,
  notes: ["Renamed column 'qty' to 'units_sold'."],
  last_sale_date: "2026-12-01",
};

export const sampleSuggestion: Suggestion = {
  id: 9001,
  item_id: 31,
  item_name: "Butter croissant",
  for_date: "2026-12-02",
  quantity: 6,
  regular_price_vnd: 350,
  price_vnd: 175,
  discount_pct: 50,
  pickup_start: PICKUP_START,
  pickup_end: PICKUP_END,
  reason: "About 6 are expected to be left over at closing.",
  status: "open",
};

export const sampleSuggestionStats: SuggestionStats = {
  last_28_days: { suggested: 84, approved: 41, edited: 19, skipped: 24 },
};

export const sampleShopListing: ShopListing = {
  id: 88,
  item_name: "Butter croissant",
  category: "bread",
  image: "bread",
  store: { id: 4, name: "Maple Street Bakery", district: "Greencastle", region: "greencastle", currency: "USD", rating_avg: 4.6, rating_count: 12 },
  regular_price_vnd: 350,
  price_vnd: 175,
  discount_pct: 50,
  quantity: 6,
  pickup_start: PICKUP_START,
  pickup_end: PICKUP_END,
};

export const sampleCategories: Category[] = [{ key: "bread", label: "Bread and pastry", count: 14 }];

export const sampleShopStore: ShopStore = {
  id: 4,
  name: "Maple Street Bakery",
  district: "Greencastle",
  category: "bakery",
  closing_time: "19:00",
  rating_avg: 4.6,
  rating_count: 12,
  is_favorite: true,
  active_listings: 3,
  is_demo: true,
  region: "greencastle",
  currency: "USD",
};

export const sampleCart: Cart = {
  lines: [
    {
      listing_id: 88,
      item_name: "Butter croissant",
      store_id: 4,
      store_name: "Maple Street Bakery",
      quantity: 2,
      price_vnd: 175,
      line_total_vnd: 350,
      available: true,
      pickup_end: PICKUP_END,
    },
  ],
  total_vnd: 350,
  currency: "USD",
};

export const sampleShopOrder: ShopOrder = {
  id: 501,
  store: { id: 4, name: "Maple Street Bakery" },
  pickup_code: "K7M2QX",
  status: "reserved",
  total_vnd: 350,
  pickup_start: PICKUP_START,
  pickup_end: PICKUP_END,
  lines: [{ item_name: "Butter croissant", quantity: 2, unit_price_vnd: 175 }],
  can_review: false,
  reviewed: false,
};

export const sampleCheckout: CheckoutResponse = {
  orders: [sampleShopOrder],
  payment_note: "Payments are not live yet. No money was charged.",
};

export const sampleReview: Review = {
  id: 21,
  order_id: 501,
  store_id: 4,
  rating: 5,
  comment: "Still warm, good price.",
  created_at: "2026-12-02T19:10:00-05:00",
};

export const sampleReviewList: ReviewList = {
  items: [{ id: 21, rating: 5, comment: "Still warm, good price.", author: "Sam Rivera", created_at: "2026-12-02T19:10:00-05:00" }],
  total: 12,
  rating_avg: 4.6,
};

export const sampleCharityRequest: CharityRequest = {
  id: 70,
  store: { id: 4, name: "Maple Street Bakery", district: "Greencastle" },
  item_name: "Butter croissant",
  quantity: 4,
  offer_start: "2026-12-02T19:00:00-05:00",
  offer_end: "2026-12-02T20:30:00-05:00",
  status: "offered",
};

export const sampleNotifications: NotificationList = {
  items: [
    {
      id: 301,
      kind: "donation_offer",
      body: "Maple Street Bakery offers 4 butter croissants for pickup tonight.",
      ref_id: 70,
      read: false,
      created_at: "2026-12-02T19:00:00-05:00",
    },
  ],
  total: 1,
  unread_count: 1,
};

// ---------- A busy example store (Maple Street Bakery) ----------

/** The example store's menu. Prices are US cents. */
export const sampleStoreItems: Item[] = [
  { id: 31, name: "Butter croissant", category: "bread", regular_price_vnd: 350, active: true },
  { id: 32, name: "Turkey sandwich", category: "bread", regular_price_vnd: 800, active: true },
  { id: 33, name: "Blueberry muffins (4)", category: "pastry", regular_price_vnd: 1000, active: true },
  { id: 34, name: "Savory spinach pastry", category: "pastry", regular_price_vnd: 550, active: true },
  { id: 35, name: "Sourdough loaf", category: "bread", regular_price_vnd: 700, active: true },
  { id: 36, name: "Ham and cheese croissant", category: "bread", regular_price_vnd: 600, active: true },
  { id: 37, name: "Cherry danish", category: "pastry", regular_price_vnd: 400, active: true },
  { id: 38, name: "Dinner rolls (12)", category: "bread", regular_price_vnd: 900, active: true },
  { id: 39, name: "Banana bread loaf", category: "bread", regular_price_vnd: 650, active: true },
  { id: 40, name: "Almond croissant", category: "pastry", regular_price_vnd: 450, active: true },
  { id: 41, name: "Breakfast pastry box", category: "pastry", regular_price_vnd: 1800, active: true },
];

const ITEM_ID_BY_NAME = new Map(sampleStoreItems.map((i) => [i.name, i.id]));
const RESERVED: Record<number, number> = { 88: 2, 89: 1, 96: 3, 270: 2, 271: 0, 272: 4, 273: 1, 274: 0, 276: 1 };
const STATUS: Record<number, ListingStatus> = {};

/** The example store's current listings, taken from the shopper listings so both sides always agree. */
export const sampleStoreListings: StoreListing[] = SAMPLE_LISTINGS.filter((l) => l.store.id === 4).map((l) => ({
  id: l.id,
  item_id: ITEM_ID_BY_NAME.get(l.item_name) ?? 31,
  item_name: l.item_name,
  quantity: l.quantity,
  regular_price_vnd: l.regular_price_vnd,
  price_vnd: l.price_vnd,
  discount_pct: l.discount_pct,
  pickup_start: l.pickup_start,
  pickup_end: l.pickup_end,
  status: STATUS[l.id] ?? "active",
  from_suggestion: l.id === 96 || l.id === 272,
  reserved_units: RESERVED[l.id] ?? 0,
  region: l.region,
  currency: l.currency,
  description: l.description,
  includes: l.includes,
}));

function order(id: number, code: string, status: StoreOrder["status"], shopper: string, lines: [string, number, number][], end = PICKUP_END): StoreOrder {
  return {
    id,
    pickup_code: code,
    status,
    shopper_name: shopper,
    total_vnd: lines.reduce((sum, [, q, p]) => sum + q * p, 0),
    pickup_start: PICKUP_START,
    pickup_end: end,
    lines: lines.map(([item_name, quantity, unit_price_vnd]) => ({ item_name, quantity, unit_price_vnd })),
  };
}

export const sampleStoreOrders: StoreOrder[] = [
  sampleStoreOrder,
  order(502, "R4PZ8N", "reserved", "Sam Rivera", [["Sourdough loaf", 1, 490], ["Dinner rolls (12)", 1, 450]]),
  order(503, "T9WJ3C", "reserved", "Jordan Ellis", [["Ham and cheese croissant", 2, 300]]),
  order(504, "H2XQ6B", "reserved", "Priya Patel", [["Breakfast pastry box", 1, 900], ["Cherry danish", 2, 240]]),
  order(505, "M8DF5E", "picked_up", "Marcus Reed", [["Butter croissant", 4, 175]]),
  order(506, "Y3KN7A", "picked_up", "Hannah Brooks", [["Banana bread loaf", 1, 390], ["Almond croissant", 1, 270]]),
  order(507, "C6VB2G", "picked_up", "Luis Ortega", [["Blueberry muffins (4)", 1, 600]]),
  order(508, "P5SH9D", "no_show", "Emma Walsh", [["Sourdough loaf", 2, 490]]),
  order(509, "E7RT4F", "cancelled", "Noah Bennett", [["Cherry danish", 3, 240]]),
];

function donation(id: number, item_id: number, item_name: string, quantity: number, status: Donation["status"], charity: string | null, start: string, end: string, pickup: string | null): Donation {
  return { id, item_id, item_name, quantity, status, charity_name: charity, offer_start: `2026-12-02T${start}:00-05:00`, offer_end: `2026-12-02T${end}:00-05:00`, pickup_at: pickup ? `2026-12-02T${pickup}:00-05:00` : null };
}

export const sampleDonations: Donation[] = [
  sampleDonation,
  donation(71, 35, "Sourdough loaf", 6, "accepted", "Heartland Pantry team", "18:30", "20:00", "19:30"),
  donation(72, 38, "Dinner rolls (12)", 8, "accepted", "Greencastle Community Table", "18:00", "19:30", "19:00"),
  donation(73, 36, "Ham and cheese croissant", 10, "picked_up", "Heartland Pantry team", "17:30", "19:00", "18:15"),
  donation(74, 39, "Banana bread loaf", 3, "picked_up", "Eastside Food Closet", "17:30", "19:00", "18:40"),
  donation(75, 37, "Cherry danish", 12, "expired", null, "16:30", "18:00", null),
  donation(76, 33, "Blueberry muffins (4)", 5, "cancelled", null, "17:00", "18:30", null),
];

// ---------- Open offers for the example community partner (Heartland Pantry team) ----------

function request(id: number, storeId: number, name: string, district: string, item: string, quantity: number, start: string, end: string): CharityRequest {
  return {
    id,
    store: { id: storeId, name, district },
    item_name: item,
    quantity,
    offer_start: `2026-12-02T${start}:00-05:00`,
    offer_end: `2026-12-02T${end}:00-05:00`,
    status: "offered",
  };
}

export const sampleCharityRequests: CharityRequest[] = [
  sampleCharityRequest,
  request(80, 26, "Monument Subs", "Indianapolis", "Fresh sub bread", 12, "19:30", "21:00"),
  request(81, 29, "Kirkwood Cafe", "Bloomington", "Almond croissants", 18, "18:00", "20:00"),
  request(82, 31, "Quarry Road Deli", "Bloomington", "Chicken salad cups", 10, "19:00", "20:30"),
  request(83, 8, "Harbor Street Kitchen", "Fort Wayne", "Roast chicken quarters", 8, "20:00", "21:30"),
  request(84, 22, "Gridiron Pizza Kitchen", "Greencastle", "Cheese pizza slices", 24, "20:30", "22:00"),
  request(85, 30, "Courthouse Bagel Cafe", "Bloomington", "Day-old bread and bagels", 20, "17:30", "19:00"),
  request(86, 37, "Three Rivers Bakery", "Fort Wayne", "Sourdough bread loaves", 9, "18:30", "20:00"),
  request(87, 34, "Sagamore Cafe", "West Lafayette", "Chicken wraps", 6, "19:00", "20:30"),
  request(88, 20, "Locust Lane Cafe", "Greencastle", "Muffins and croissants", 14, "18:00", "19:30"),
  request(89, 5, "Lantern Deli", "Indianapolis", "Chicken sub sandwiches", 16, "20:00", "21:30"),
  request(90, 33, "Harvest Table Bakery", "West Lafayette", "Morning croissants", 2, "18:30", "20:00"),
  request(91, 24, "Circle City Bakery", "Indianapolis", "Bread dinner rolls", 22, "19:00", "21:00"),
];
