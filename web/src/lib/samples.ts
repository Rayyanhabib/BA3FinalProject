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
  StoreOrder,
  Suggestion,
  SuggestionStats,
  User,
} from "./types";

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
