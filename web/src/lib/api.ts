// Typed client for the contract in web/API.md.
//
// Modes:
//  - live: NEXT_PUBLIC_API_URL is set (for example "/api" with BACKEND_URL on the server, or the backend URL).
//  - sample: NEXT_PUBLIC_API_URL is empty, or NEXT_PUBLIC_USE_SAMPLES=true. Calls return the fixed
//    sample responses from samples.ts and never touch the network.
import * as S from "./samples";
import { SAMPLE_LISTINGS, filterSampleListings, filterSampleStores } from "./sampleShop";
import type * as T from "./types";

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export const USE_SAMPLES = process.env.NEXT_PUBLIC_USE_SAMPLES === "true" || BASE_URL === "";

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;
  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type Query = object;

interface CallOptions<R> {
  query?: Query;
  body?: unknown;
  form?: FormData;
  headers?: Record<string, string>;
  /** Response used in sample mode. */
  sample: () => R;
}

function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query) as [string, string | number | boolean | undefined][]) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

async function call<R>(method: string, path: string, options: CallOptions<R>): Promise<R> {
  if (USE_SAMPLES) {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return options.sample();
  }
  const headers: Record<string, string> = { Accept: "application/json", ...options.headers };
  let body: BodyInit | undefined;
  if (options.form) {
    body = options.form;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${withQuery(path, options.query)}`, {
      method,
      headers,
      body,
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, "network_error", "Could not reach the server. Check your connection and try again.");
  }
  if (response.status === 204) return undefined as R;
  const isJson = response.headers.get("content-type")?.includes("application/json");
  if (!response.ok) {
    const data = isJson ? ((await response.json().catch(() => null)) as T.ApiErrorBody | null) : null;
    if (data?.error) throw new ApiError(response.status, data.error.code, data.error.message, data.error.fields);
    throw new ApiError(response.status, "unknown_error", "Something went wrong. Please try again.");
  }
  if (!isJson) return (await response.text()) as R;
  return (await response.json()) as R;
}

function list<R>(items: R[]): T.List<R> {
  return { items, total: items.length };
}

// In sample mode there is no cookie, so the signed-in role is remembered in the browser.
const ROLE_KEY = "demo_role";
function sampleRole(): T.Role | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(ROLE_KEY);
  return value === "shopper" || value === "store" || value === "charity" ? value : null;
}
function setSampleRole(role: T.Role | null) {
  if (typeof window === "undefined") return;
  if (role) window.localStorage.setItem(ROLE_KEY, role);
  else window.localStorage.removeItem(ROLE_KEY);
}

// Small change events so shared parts of the page (top bar, tabs, redirects) stay in step.
type AuthListener = (user: T.User | null) => void;
const authListeners = new Set<AuthListener>();
const cartListeners = new Set<() => void>();
export function onAuthChange(fn: AuthListener): () => void {
  authListeners.add(fn);
  return () => authListeners.delete(fn);
}
export function onCartChange(fn: () => void): () => void {
  cartListeners.add(fn);
  return () => cartListeners.delete(fn);
}
const emitAuth = (user: T.User | null) => authListeners.forEach((fn) => fn(user));
const emitCart = () => cartListeners.forEach((fn) => fn());
function tap<R>(promise: Promise<R>, after: (value: R) => void): Promise<R> {
  return promise.then((value) => {
    after(value);
    return value;
  });
}

// Sample mode keeps a small in-memory cart so the cart count changes like the real one.
// Sample mode remembers what the community partner accepted, declined or collected until the page reloads.
const sampleAccepted = new Map<number, T.Donation>();
const sampleDeclined = new Set<number>();
const samplePickedUp = new Map<number, T.Donation>();

const sampleCartQty = new Map<number, number>([[S.sampleCart.lines[0].listing_id, S.sampleCart.lines[0].quantity]]);
function sampleCartNow(): T.Cart {
  const base = S.sampleCart.lines[0];
  const lines = [...sampleCartQty].map(([id, quantity]) => ({
    ...base,
    listing_id: id,
    quantity,
    line_total_vnd: quantity * base.price_vnd,
  }));
  return { lines, total_vnd: lines.reduce((sum, l) => sum + l.line_total_vnd, 0) };
}

export const api = {
  health: () => call<T.Health>("GET", "/health", { sample: () => S.sampleHealth }),

  auth: {
    signup: (body: T.SignupBody) =>
      tap(call<T.UserResponse>("POST", "/auth/signup", {
        body,
        sample: () => {
          setSampleRole(body.role);
          return { user: { ...S.sampleUsers[body.role], display_name: body.display_name } };
        },
      }), (res) => emitAuth(res.user)),
    login: (body: T.LoginBody) =>
      tap(call<T.UserResponse>("POST", "/auth/login", {
        body,
        sample: () => {
          setSampleRole(body.role);
          return { user: { ...S.sampleUsers[body.role], display_name: body.display_name } };
        },
      }), (res) => emitAuth(res.user)),
    logout: () =>
      tap(
        call<void>("POST", "/auth/logout", {
          sample: () => {
            setSampleRole(null);
          },
        }),
        () => emitAuth(null),
      ),
    me: () =>
      call<T.UserResponse>("GET", "/auth/me", {
        sample: () => {
          const role = sampleRole();
          if (!role) throw new ApiError(401, "unauthenticated", "Please sign in.");
          return { user: S.sampleUsers[role] };
        },
      }),
  },

  store: {
    items: (params?: T.ListParams) =>
      call<T.List<T.Item>>("GET", "/store/items", { query: params, sample: () => list(S.sampleStoreItems) }),
    createItem: (body: T.ItemInput) =>
      call<T.Item>("POST", "/store/items", { body, sample: () => ({ ...S.sampleItem, ...body }) }),
    updateItem: (id: number, body: T.ItemPatch) =>
      call<T.Item>("PATCH", `/store/items/${id}`, { body, sample: () => ({ ...S.sampleItem, id, ...body }) }),
    listings: (params?: { status?: T.ListingStatus } & T.ListParams) =>
      call<T.List<T.StoreListing>>("GET", "/store/listings", { query: params, sample: () => list(S.sampleStoreListings.filter((l) => !params?.status || l.status === params.status)) }),
    createListing: (body: T.ListingInput) =>
      call<T.StoreListing>("POST", "/store/listings", { body, sample: () => ({ ...S.sampleStoreListing, ...body }) }),
    updateListing: (id: number, body: T.ListingPatch) =>
      call<T.StoreListing>("PATCH", `/store/listings/${id}`, { body, sample: () => ({ ...S.sampleStoreListing, id, ...body }) }),
    deleteListing: (id: number) => call<void>("DELETE", `/store/listings/${id}`, { sample: () => undefined }),
    upgradeMode: () =>
      tap(call<T.ModeResponse>("POST", "/store/mode", { body: { mode: "connected" }, sample: () => S.sampleModeResponse }), () => {
        // The tabs depend on the store mode, so reload the signed-in user.
        void api.auth.me().then((res) => emitAuth(res.user)).catch(() => undefined);
      }),
    orders: (params?: { status?: T.OrderStatus } & T.ListParams) =>
      call<T.List<T.StoreOrder>>("GET", "/store/orders", { query: params, sample: () => list(S.sampleStoreOrders.filter((o) => !params?.status || o.status === params.status)) }),
    pickup: (id: number, pickup_code: string) =>
      call<T.StoreOrder>("POST", `/store/orders/${id}/pickup`, {
        body: { pickup_code },
        sample: () => ({ ...(S.sampleStoreOrders.find((o) => o.id === id) ?? S.sampleStoreOrder), id, status: "picked_up" }),
      }),
    offerDonation: (body: T.DonationInput) =>
      call<T.Donation>("POST", "/store/donations", { body, sample: () => ({ ...S.sampleDonation, ...body }) }),
    donations: (params?: T.ListParams) =>
      call<T.List<T.Donation>>("GET", "/store/donations", { query: params, sample: () => list(S.sampleDonations) }),
    cancelDonation: (id: number) =>
      call<T.Donation>("POST", `/store/donations/${id}/cancel`, {
        sample: () => ({ ...(S.sampleDonations.find((d) => d.id === id) ?? S.sampleDonation), id, status: "cancelled" }),
      }),
  },

  forecast: {
    // Declared before `get` in the contract: "results" is not a store id.
    results: () => call<T.ForecastResults>("GET", "/forecast/results", { sample: () => S.sampleResults }),
    get: (storeId: number, params?: { date?: string; service?: number }) =>
      call<T.Forecast>("GET", `/forecast/${storeId}`, { query: params, sample: () => S.sampleForecast }),
    backtest: (storeId: number) =>
      call<T.Backtest>("GET", `/forecast/${storeId}/backtest`, { sample: () => S.sampleBacktest }),
  },

  feed: {
    // Authenticated by the store's feed key, not the cookie.
    sendSales: (feedKey: string, body: T.FeedSalesBody, idempotencyKey?: string) =>
      call<T.FeedSalesResponse>("POST", "/feed/sales", {
        body,
        headers: { "X-Feed-Key": feedKey, ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
        sample: () => ({
          accepted: body.sales.length,
          duplicate: false,
          last_sale_at: body.sales[body.sales.length - 1]?.sold_at ?? "2026-12-02T10:12:00-05:00",
        }),
      }),
    upload: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return call<T.FeedUploadResponse>("POST", "/feed/upload", { form, sample: () => S.sampleUpload });
    },
    templateUrl: () => `${BASE_URL}/feed/template`,
    status: () => call<T.FeedStatus>("GET", "/feed/status", { sample: () => S.sampleFeedStatus }),
  },

  suggestions: {
    // "stats" is its own path, not an id.
    stats: () => call<T.SuggestionStats>("GET", "/suggestions/stats", { sample: () => S.sampleSuggestionStats }),
    list: (params?: { date?: string }) =>
      call<T.List<T.Suggestion>>("GET", "/suggestions", { query: params, sample: () => list([S.sampleSuggestion]) }),
    approve: (id: number, body?: T.SuggestionOverride) =>
      call<T.ApproveResponse>("POST", `/suggestions/${id}/approve`, {
        body,
        sample: () => ({ ...S.sampleStoreListing, from_suggestion: true, suggestion_status: body ? "edited" : "approved", ...body }),
      }),
    skip: (id: number) =>
      call<{ id: number; status: T.SuggestionStatus }>("POST", `/suggestions/${id}/skip`, {
        sample: () => ({ id, status: "skipped" }),
      }),
  },

  shop: {
    listings: (params?: T.ShopListingParams) =>
      call<T.List<T.ShopListing>>("GET", "/shop/listings", { query: params, sample: () => list(filterSampleListings(params)) }),
    listing: (id: number) =>
      call<T.ShopListing>("GET", `/shop/listings/${id}`, { sample: () => ({ ...(SAMPLE_LISTINGS.find((l) => l.id === id) ?? S.sampleShopListing), id, in_cart: 0 }) }),
    categories: () => call<T.List<T.Category>>("GET", "/shop/categories", { sample: () => list(S.sampleCategories) }),
    stores: (params?: T.ShopStoreParams) =>
      call<T.List<T.ShopStore>>("GET", "/shop/stores", { query: params, sample: () => list(filterSampleStores(params, [4])) }),
    store: (id: number) => call<T.ShopStore>("GET", `/shop/stores/${id}`, { sample: () => filterSampleStores({}, [4]).find((x) => x.id === id) ?? { ...S.sampleShopStore, id } }),
    favorites: () => call<T.List<T.ShopStore>>("GET", "/shop/favorites", { sample: () => list(filterSampleStores({ favorites: true }, [4])) }),
    addFavorite: (storeId: number) => call<void>("PUT", `/shop/favorites/${storeId}`, { sample: () => undefined }),
    removeFavorite: (storeId: number) => call<void>("DELETE", `/shop/favorites/${storeId}`, { sample: () => undefined }),
    cart: () => call<T.Cart>("GET", "/shop/cart", { sample: sampleCartNow }),
    setCartQuantity: (listingId: number, quantity: number) =>
      tap(
        call<T.Cart>("PUT", `/shop/cart/${listingId}`, {
          body: { quantity },
          sample: () => {
            if (quantity <= 0) sampleCartQty.delete(listingId);
            else sampleCartQty.set(listingId, quantity);
            return sampleCartNow();
          },
        }),
        emitCart,
      ),
    removeFromCart: (listingId: number) =>
      tap(
        call<void>("DELETE", `/shop/cart/${listingId}`, {
          sample: () => {
            sampleCartQty.delete(listingId);
          },
        }),
        emitCart,
      ),
    checkout: (body: T.CheckoutBody = { payment: "demo_paid" }) =>
      tap(
        call<T.CheckoutResponse>("POST", "/shop/checkout", {
          body,
          sample: () => {
            sampleCartQty.clear();
            return S.sampleCheckout;
          },
        }),
        emitCart,
      ),
    orders: (params?: { status?: T.OrderStatus } & T.ListParams) =>
      call<T.List<T.ShopOrder>>("GET", "/shop/orders", { query: params, sample: () => list([S.sampleShopOrder]) }),
    order: (id: number) => call<T.ShopOrder>("GET", `/shop/orders/${id}`, { sample: () => ({ ...S.sampleShopOrder, id }) }),
    cancelOrder: (id: number) =>
      call<T.ShopOrder>("POST", `/shop/orders/${id}/cancel`, {
        sample: () => ({ ...S.sampleShopOrder, id, status: "cancelled" }),
      }),
  },

  reviews: {
    create: (body: T.ReviewInput) =>
      call<T.Review>("POST", "/reviews", { body, sample: () => ({ ...S.sampleReview, ...body, comment: body.comment ?? "" }) }),
    list: (storeId: number) =>
      call<T.ReviewList>("GET", "/reviews", { query: { store_id: storeId }, sample: () => S.sampleReviewList }),
  },

  charity: {
    requests: (params?: T.ListParams) =>
      call<T.List<T.CharityRequest>>("GET", "/charity/requests", {
        query: params,
        sample: () => list(S.sampleCharityRequests.filter((r) => !sampleAccepted.has(r.id) && !sampleDeclined.has(r.id))),
      }),
    accept: (id: number, pickup_at: string) =>
      call<T.Donation>("POST", `/charity/requests/${id}/accept`, {
        body: { pickup_at },
        sample: () => {
          const r = S.sampleCharityRequests.find((x) => x.id === id);
          const d: T.Donation = { ...S.sampleDonation, id, item_name: r?.item_name ?? S.sampleDonation.item_name, quantity: r?.quantity ?? S.sampleDonation.quantity, status: "accepted", charity_name: "Heartland Pantry team", pickup_at };
          sampleAccepted.set(id, d);
          return d;
        },
      }),
    decline: (id: number) =>
      call<void>("POST", `/charity/requests/${id}/decline`, {
        sample: () => {
          sampleDeclined.add(id);
          return undefined;
        },
      }),
    markPickedUp: (id: number) =>
      call<T.Donation>("POST", `/charity/donations/${id}/picked-up`, {
        sample: () => {
          const base = sampleAccepted.get(id) ?? S.sampleDonations.find((d) => d.id === id) ?? S.sampleDonation;
          const d: T.Donation = { ...base, id, status: "picked_up", charity_name: "Heartland Pantry team" };
          samplePickedUp.set(id, d);
          return d;
        },
      }),
    accepted: () =>
      call<T.List<T.Donation>>("GET", "/charity/accepted", {
        sample: () =>
          list([
            ...[...sampleAccepted.values()].filter((d) => !samplePickedUp.has(d.id)),
            ...S.sampleDonations.filter((d) => d.status === "accepted" && d.charity_name === "Heartland Pantry team" && !samplePickedUp.has(d.id)),
          ]),
      }),
    history: () =>
      call<T.List<T.Donation>>("GET", "/charity/history", {
        sample: () => list([...samplePickedUp.values(), ...S.sampleDonations.filter((d) => d.status === "picked_up" && d.charity_name === "Heartland Pantry team")]),
      }),
  },

  notifications: {
    list: (params?: { unread?: boolean }) =>
      call<T.NotificationList>("GET", "/notifications", { query: params, sample: () => S.sampleNotifications }),
    markRead: (id: number) => call<void>("POST", `/notifications/${id}/read`, { sample: () => undefined }),
    markAllRead: () => call<void>("POST", "/notifications/read-all", { sample: () => undefined }),
  },
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong. Please try again.";
}
