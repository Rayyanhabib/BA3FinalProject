// Types for the contract in web/API.md. Keys are snake_case, as on the wire.

export type Role = "shopper" | "store" | "charity";
export type StoreMode = "manual" | "connected";

export interface User {
  id: number;
  role: Role;
  display_name: string;
  store_id: number | null;
  store_mode: StoreMode | null;
  charity_id: number | null;
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, string> };
}

export interface List<T> {
  items: T[];
  total: number;
}

export interface ListParams {
  limit?: number;
  offset?: number;
}

export interface Health {
  status: "ok" | "degraded";
  model: string;
  model_loaded: boolean;
  db: "ok" | "error" | "not_configured";
  time: string;
  model_error?: string;
}

// Auth
export type SignupBody =
  | { role: "shopper"; display_name: string; passcode: string }
  | {
      role: "store";
      display_name: string;
      passcode: string;
      store: { name: string; district: string; category: string; closing_time: string };
    }
  | {
      role: "charity";
      display_name: string;
      passcode: string;
      charity: { name: string; district: string; needs: string };
    };
export interface LoginBody {
  role: Role;
  display_name: string;
  passcode: string;
}
export interface UserResponse {
  user: User;
}

// Money: every field ending in _vnd is a whole number of US cents (350 means $3.50). The suffix is a legacy
// name kept so existing pages and the API contract stay unchanged; the currency is USD.
// `district` holds the town name (for example Greencastle).
// Store
export interface Item {
  id: number;
  name: string;
  category: string;
  regular_price_vnd: number;
  active: boolean;
}
export type ItemInput = Pick<Item, "name" | "category" | "regular_price_vnd">;
export type ItemPatch = Partial<ItemInput & { active: boolean }>;

export type ListingStatus = "active" | "paused" | "sold_out" | "expired" | "cancelled";
export interface StoreListing {
  id: number;
  item_id: number;
  item_name: string;
  quantity: number;
  regular_price_vnd: number;
  price_vnd: number;
  discount_pct: number;
  pickup_start: string;
  pickup_end: string;
  status: ListingStatus;
  from_suggestion: boolean;
  reserved_units: number;
  region?: string;
  currency?: "USD" | "VND";
  /** One or two plain sentences about the item (up to 140 characters). */
  description?: string;
  /** What a combo, box or pair contains, for example ["2 croissants", "1 muffin"]. */
  includes?: string[];
}
export interface ListingInput {
  item_id: number;
  quantity: number;
  price_vnd: number;
  pickup_start: string;
  pickup_end: string;
  description?: string;
  includes?: string[];
}
export interface ListingPatch {
  quantity?: number;
  price_vnd?: number;
  pickup_end?: string;
  status?: "cancelled" | "paused" | "active";
  description?: string;
  includes?: string[];
}
export interface ModeResponse {
  store_mode: StoreMode;
  feed_key: string;
  note: string;
}

export type OrderStatus = "reserved" | "picked_up" | "no_show" | "cancelled";
export interface OrderLine {
  item_name: string;
  quantity: number;
  unit_price_vnd: number;
}
export interface StoreOrder {
  id: number;
  pickup_code: string;
  status: OrderStatus;
  shopper_name: string;
  total_vnd: number;
  pickup_start: string;
  pickup_end: string;
  lines: OrderLine[];
}

export type DonationStatus = "offered" | "accepted" | "picked_up" | "expired" | "cancelled";
export interface Donation {
  id: number;
  item_id: number;
  item_name: string;
  quantity: number;
  status: DonationStatus;
  charity_name: string | null;
  offer_start: string;
  offer_end: string;
  pickup_at: string | null;
}
export interface DonationInput {
  item_id: number;
  quantity: number;
  offer_start: string;
  offer_end: string;
}

// Forecast
export type Confidence = "high" | "medium" | "low" | "cold start";
export interface ForecastItem {
  item_id: number;
  item_name: string;
  forecast_median: number;
  low_10: number;
  high_90: number;
  recommended_make: number;
  expected_leftover: number;
  chance_sell_out: number;
  habit_make: number;
  habit_expected_leftover: number;
  habit_chance_sell_out: number;
  surplus_to_list: number;
  history_days: number;
  confidence: Confidence;
}
export interface Forecast {
  store_id: number;
  date: string;
  service: number;
  history_days: number;
  last_sale_date: string;
  data_label: string;
  items: ForecastItem[];
}
export interface Backtest {
  store_id: number;
  days: number;
  service: number;
  data_label: string;
  usable_rows: number;
  model: { waste_pct: number; missed_pct: number };
  assumed_habit: { waste_pct: number; missed_pct: number };
  waste_note: string;
  daily: { date: string; actual_sales: number; model_make: number; habit_make: number }[];
}
export interface ForecastResults {
  profile: string;
  datasets: { name: string; market: string; unit: string; mae_change_pct: number }[];
  baseline: string;
  notes: string[];
}

// Feed
export interface FeedSalesBody {
  sales: { item: string; units: number; sold_at: string }[];
}
export interface FeedSalesResponse {
  accepted: number;
  duplicate: boolean;
  last_sale_at: string;
}
export interface FeedUploadResponse {
  rows_loaded: number;
  items: number;
  days: number;
  notes: string[];
  last_sale_date: string;
}
export interface FeedStatus {
  last_sale_at: string | null;
  sales_today: number;
  source: string;
}

// Suggestions
export type SuggestionStatus = "open" | "approved" | "edited" | "skipped";
export interface Suggestion {
  id: number;
  item_id: number;
  item_name: string;
  for_date: string;
  quantity: number;
  regular_price_vnd: number;
  price_vnd: number;
  discount_pct: number;
  pickup_start: string;
  pickup_end: string;
  reason: string;
  status: SuggestionStatus;
}
export interface SuggestionOverride {
  quantity?: number;
  price_vnd?: number;
  pickup_end?: string;
}
export type ApproveResponse = StoreListing & { suggestion_status: SuggestionStatus };
export interface SuggestionStats {
  last_28_days: { suggested: number; approved: number; edited: number; skipped: number };
}

// Shopper
export interface StoreSummary {
  id: number;
  name: string;
  district: string;
  region?: string;
  currency?: "USD" | "VND";
  rating_avg: number;
  rating_count: number;
}
export interface ShopListing {
  id: number;
  item_name: string;
  category: string;
  image: string;
  store: StoreSummary;
  regular_price_vnd: number;
  price_vnd: number;
  discount_pct: number;
  quantity: number;
  pickup_start: string;
  pickup_end: string;
  in_cart?: number;
  region?: string;
  currency?: "USD" | "VND";
  /** One or two plain sentences about the item. */
  description?: string;
  /** What a combo, box or pair contains, for example ["2 croissants", "1 muffin"]. */
  includes?: string[];
}
export interface ShopListingParams extends ListParams {
  q?: string;
  category?: string;
  store_id?: number;
  sort?: "newest" | "discount";
  /** Region id, for example "greencastle". Omitted means all regions. */
  region?: string;
}
export interface Category {
  key: string;
  label: string;
  count: number;
}
export interface ShopStore {
  id: number;
  name: string;
  district: string;
  category: string;
  closing_time: string;
  rating_avg: number;
  rating_count: number;
  is_favorite: boolean;
  active_listings: number;
  is_demo: boolean;
  region?: string;
  currency?: "USD" | "VND";
}
export interface ShopStoreParams {
  q?: string;
  favorites?: boolean;
  sort?: "rating" | "name";
  region?: string;
}
export interface CartLine {
  listing_id: number;
  item_name: string;
  store_id: number;
  store_name: string;
  quantity: number;
  price_vnd: number;
  line_total_vnd: number;
  available: boolean;
  pickup_end: string;
  currency?: "USD" | "VND";
}
export interface Cart {
  lines: CartLine[];
  total_vnd: number;
  currency?: "USD" | "VND";
}
export interface CheckoutBody {
  payment: "demo_paid";
  pickup_time_by_store?: Record<string, string>;
}
export interface ShopOrder {
  id: number;
  store: { id: number; name: string };
  pickup_code: string;
  status: OrderStatus;
  total_vnd: number;
  pickup_start: string;
  pickup_end: string;
  lines: OrderLine[];
  can_review?: boolean;
  reviewed?: boolean;
}
export interface CheckoutResponse {
  orders: ShopOrder[];
  payment_note: string;
}

// Reviews
export interface ReviewInput {
  order_id: number;
  rating: number;
  comment?: string;
}
export interface Review {
  id: number;
  order_id: number;
  store_id: number;
  rating: number;
  comment: string;
  created_at: string;
}
export interface ReviewListItem {
  id: number;
  rating: number;
  comment: string;
  author: string;
  created_at: string;
}
export interface ReviewList extends List<ReviewListItem> {
  rating_avg: number;
}

// Charity
export interface CharityRequest {
  id: number;
  store: { id: number; name: string; district: string };
  item_name: string;
  quantity: number;
  offer_start: string;
  offer_end: string;
  status: DonationStatus;
}

// Notifications
export type NotificationKind =
  | "donation_offer"
  | "donation_accepted"
  | "donation_declined"
  | "donation_picked_up"
  | "order_reserved"
  | "order_picked_up"
  | "order_cancelled";
export interface Notification {
  id: number;
  kind: NotificationKind;
  body: string;
  ref_id: number;
  read: boolean;
  created_at: string;
}
export interface NotificationList extends List<Notification> {
  unread_count: number;
}
