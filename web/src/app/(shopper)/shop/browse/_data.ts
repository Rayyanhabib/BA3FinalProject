// Data helpers for the browsing pages. In sample mode (no backend) they use the larger fictional set in
// @/lib/sampleShop, filtered in the browser. With a backend they call the typed client.
import { api, USE_SAMPLES } from "@/lib/api";
import {
  SAMPLE_CATEGORIES,
  SAMPLE_LISTINGS,
  SAMPLE_REVIEWS,
  filterSampleListings,
  filterSampleStores,
} from "@/lib/sampleShop";
import type { Category, ReviewList, ShopListing, ShopListingParams, ShopStore, ShopStoreParams } from "@/lib/types";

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

const pause = () => new Promise((resolve) => setTimeout(resolve, 80));

export async function loadListings(params: ShopListingParams = {}): Promise<ShopListing[]> {
  if (!USE_SAMPLES) return (await api.shop.listings(params)).items;
  await pause();
  return filterSampleListings(params);
}

export async function loadListing(id: number): Promise<ShopListing> {
  if (!USE_SAMPLES) return api.shop.listing(id);
  await pause();
  const found = SAMPLE_LISTINGS.find((l) => l.id === id);
  if (!found) throw new Error("This listing is no longer available.");
  return found;
}

export async function loadCategories(region?: string): Promise<Category[]> {
  if (!USE_SAMPLES) return (await api.shop.categories()).items;
  const rows = SAMPLE_LISTINGS.filter((l) => !region || l.region === region);
  return SAMPLE_CATEGORIES.map((c) => ({ ...c, count: rows.filter((l) => l.category === c.key).length })).filter((c) => !region || c.count > 0);
}

export async function loadStores(params: ShopStoreParams = {}): Promise<ShopStore[]> {
  if (!USE_SAMPLES) return (await api.shop.stores(params)).items;
  await pause();
  return filterSampleStores(params, sampleFavorites());
}

export async function loadStore(id: number): Promise<ShopStore> {
  if (!USE_SAMPLES) return api.shop.store(id);
  await pause();
  const found = filterSampleStores({}, sampleFavorites()).find((s) => s.id === id);
  if (!found) throw new Error("This store could not be found.");
  return found;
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
