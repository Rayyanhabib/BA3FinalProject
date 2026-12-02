"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { SearchCombobox } from "@/components/ui";
import { useLocation } from "@/lib/location";
import type { ShopListing, ShopStore } from "@/lib/types";
import { loadListings, loadStores } from "../browse/_data";
import { useAsync } from "../browse/_parts";
import { tagsFor } from "./tags";

type Suggestion = { id: string; type: "food" | "category" | "store"; label: string; hint?: string };

/** Lower is better: 0 starts with the text, 1 contains it, null does not match. */
function rank(text: string, needle: string): number | null {
  const t = text.toLowerCase();
  if (t.startsWith(needle)) return 0;
  if (t.split(/\s+/).some((w) => w.startsWith(needle))) return 0.5;
  return t.includes(needle) ? 1 : null;
}

function suggestionsFor(value: string, listings: ShopListing[], stores: ShopStore[], market: "US" | "VN"): Suggestion[] {
  const needle = value.trim().toLowerCase();
  if (!needle) return [];
  const scored: { s: Suggestion; score: number; order: number }[] = [];
  const seen = new Set<string>();
  for (const l of listings) {
    const key = l.item_name.toLowerCase();
    if (seen.has(key)) continue;
    const score = rank(l.item_name, needle);
    if (score === null) continue;
    seen.add(key);
    scored.push({ s: { id: `food:${l.id}`, type: "food", label: l.item_name, hint: l.store.name }, score, order: 0 });
  }
  for (const tg of tagsFor(listings, market)) {
    const score = rank(tg.label, needle);
    if (score !== null) scored.push({ s: { id: `tag:${tg.id}`, type: "category", label: tg.label }, score, order: 1 });
  }
  for (const st of stores) {
    const score = rank(st.name, needle) ?? (rank(st.district, needle) !== null ? 1.5 : null);
    if (score !== null) scored.push({ s: { id: `store:${st.id}`, type: "store", label: st.name, hint: st.district }, score, order: 2 });
  }
  return scored.sort((a, b) => a.score - b.score || a.order - b.order || a.s.label.localeCompare(b.s.label)).slice(0, 8).map((x) => x.s);
}

function Search() {
  const router = useRouter();
  const params = useSearchParams();
  const { region } = useLocation();
  const regionId = region?.id;
  const market = region?.country === "VN" ? "VN" : "US";
  const listings = useAsync(() => (regionId ? loadListings({ region: regionId, limit: 100 }) : Promise.resolve([] as ShopListing[])), [regionId]);
  const stores = useAsync(() => (regionId ? loadStores({ region: regionId }) : Promise.resolve([] as ShopStore[])), [regionId]);

  const urlQ = params.get("q") ?? "";
  const [value, setValue] = useState(urlQ);
  useEffect(() => setValue(urlQ), [urlQ]);

  const suggestions = useMemo(() => suggestionsFor(value, listings.data ?? [], stores.data ?? [], market), [value, listings.data, stores.data, market]);

  function goTo(url: string) {
    // On the home page, change only the URL (the page reads it); elsewhere, navigate home.
    if (window.location.pathname === "/shop") window.history.pushState(null, "", url);
    else router.push(url);
  }
  function go(text: string) {
    const q = text.trim();
    goTo(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <SearchCombobox
      value={value}
      onChange={setValue}
      onSubmit={go}
      onSelect={(sg: Suggestion) => {
        if (sg.type === "store") router.push(`/shop/stores/${sg.id.replace("store:", "")}`);
        else if (sg.type === "category") goTo(`/shop?tag=${encodeURIComponent(sg.id.replace("tag:", ""))}`);
        else go(sg.label);
      }}
      suggestions={suggestions}
      placeholder="Search food, stores or categories"
      ariaLabel="Search"
    />
  );
}

/** Nav search for every shopper page. Suggestions come from the chosen region's data, in the browser. */
export function ShopSearch() {
  return (
    <Suspense fallback={null}>
      <Search />
    </Suspense>
  );
}
