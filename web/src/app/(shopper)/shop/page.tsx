"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Drawer, EmptyState, ErrorMessage } from "@/components/ui";
import { useLocation } from "@/lib/location";
import type { ShopListing } from "@/lib/types";
import { Carousel } from "./_home/Carousel";
import { LocationDrawer } from "./_home/LocationDrawer";
import { categoryWords, tagsFor } from "./_home/tags";
import s from "./_home/home.module.css";
import { loadListings, loadStores } from "./browse/_data";
import { ListingGrid, ListingTile, SkeletonTiles, StoreTile, useAsync } from "./browse/_parts";

type Sort = "newest" | "discount";

export default function ShopHomePage() {
  const { region, ready } = useLocation();
  const regionId = region?.id;
  const market = region?.country === "VN" ? "VN" : "US";

  const [placeOpen, setPlaceOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [category, setCategory] = useState("");
  const [draftSort, setDraftSort] = useState<Sort>("newest");
  const [draftCategory, setDraftCategory] = useState("");
  const [lane, setLane] = useState<"popular" | "new">("popular");

  // First visit: ask where to look.
  useEffect(() => {
    if (ready && !region) setPlaceOpen(true);
  }, [ready, region]);

  const listings = useAsync(() => (regionId ? loadListings({ region: regionId, limit: 100 }) : Promise.resolve([] as ShopListing[])), [regionId]);
  const stores = useAsync(() => (regionId ? loadStores({ region: regionId, sort: "rating" }) : Promise.resolve([])), [regionId]);

  const all = useMemo(() => listings.data ?? [], [listings.data]);
  const tags = useMemo(() => tagsFor(all, market), [all, market]);
  const activeTag = tags.find((t) => t.id === tag);
  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const t of tags) if (t.id.startsWith("type:")) seen.set(t.id.slice(5), t.label);
    return [...seen.entries()];
  }, [tags]);

  // The tag and the search narrow the list; filters add a category and a sort.
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all
      .filter((l) => !activeTag || activeTag.match(l))
      .filter((l) => !category || l.category === category)
      .filter(
        (l) => !needle || `${l.item_name} ${l.store.name} ${l.store.district} ${categoryWords(l, market)}`.toLowerCase().includes(needle),
      );
  }, [all, activeTag, category, q, market]);

  const popular = useMemo(() => [...filtered].sort((a, b) => b.discount_pct - a.discount_pct || b.id - a.id), [filtered]);
  const newest = useMemo(() => [...filtered].sort((a, b) => b.id - a.id), [filtered]);
  const results = useMemo(() => (sort === "discount" ? popular : newest), [sort, popular, newest]);

  const filterCount = (category ? 1 : 0) + (sort !== "newest" ? 1 : 0);
  const searching = Boolean(q.trim() || filterCount > 0);

  function clearAll() {
    setQ("");
    setCategory("");
    setSort("newest");
    setTag("all");
  }

  return (
    <>
      <div className={s.top}>
        <button type="button" className={s.where} onClick={() => setPlaceOpen(true)} aria-haspopup="dialog">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 21s-6-5.6-6-10a6 6 0 1 1 12 0c0 4.4-6 10-6 10Z" />
            <circle cx="12" cy="11" r="2" />
          </svg>
          <span className={s.whereText}>{region ? region.label : "Choose a place"}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <form className={s.search} role="search" onSubmit={(e) => e.preventDefault()}>
          <Icon name="search" size={20} />
          <label htmlFor="home-q" className="sr-only">
            Search food, stores or categories
          </label>
          <input id="home-q" type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" />
        </form>
        <Button
          variant="secondary"
          onClick={() => {
            setDraftSort(sort);
            setDraftCategory(category);
            setFiltersOpen(true);
          }}
          aria-haspopup="dialog"
        >
          <Icon name="settings" size={20} />
          Filters{filterCount > 0 ? ` (${filterCount})` : ""}
        </Button>
      </div>

      {tags.length > 0 && (
        <div className={s.chips} role="group" aria-label="Quick filters">
          {[{ id: "all", label: "All" }, ...tags].map((t) => (
            <button key={t.id} type="button" className={s.chip} aria-pressed={tag === t.id} onClick={() => setTag(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {ready && !region && (
        <EmptyState title="Pick a place to see food" action={<Button onClick={() => setPlaceOpen(true)}>Choose a place</Button>}>
          {null}
        </EmptyState>
      )}

      {region && listings.loading && <SkeletonTiles count={4} />}
      {listings.error && <ErrorMessage message={listings.error} onRetry={listings.reload} />}

      {region && listings.data && searching && (
        <section aria-labelledby="res-h">
          <div className={s.head}>
            <h2 id="res-h">
              {results.length} {results.length === 1 ? "result" : "results"}
            </h2>
            <Button variant="secondary" size="sm" onClick={clearAll}>
              Clear
            </Button>
          </div>
          {results.length === 0 ? (
            <EmptyState title="Nothing matches yet">{null}</EmptyState>
          ) : (
            <ListingGrid listings={results} />
          )}
        </section>
      )}

      {region && listings.data && !searching && (
        <>
          <section aria-labelledby="lane-h">
            <div className={s.head}>
              <h2 id="lane-h" className="sr-only">
                Food listed near you
              </h2>
              <div className={s.segment} role="group" aria-label="Order">
                <button type="button" aria-pressed={lane === "popular"} onClick={() => setLane("popular")}>
                  Popular
                </button>
                <button type="button" aria-pressed={lane === "new"} onClick={() => setLane("new")}>
                  Just listed
                </button>
              </div>
            </div>
            {filtered.length === 0 ? (
              <EmptyState title="Nothing listed yet">{null}</EmptyState>
            ) : (
              <Carousel label={lane === "popular" ? "Popular tonight" : "Just listed"}>
                {(lane === "popular" ? popular : newest).map((l) => (
                  <li key={l.id} className={s.slide}>
                    <ListingTile listing={l} />
                  </li>
                ))}
              </Carousel>
            )}
          </section>

          {stores.data && stores.data.length > 0 && (
            <section aria-labelledby="stores-h" className={s.section}>
              <div className={s.head}>
                <h2 id="stores-h">Stores near you</h2>
                <Link href="/shop/stores" className={s.seeAll}>
                  See all
                </Link>
              </div>
              <Carousel label="Stores near you">
                {stores.data.map((st) => (
                  <li key={st.id} className={s.slide}>
                    <StoreTile store={st} />
                  </li>
                ))}
              </Carousel>
            </section>
          )}
        </>
      )}

      <LocationDrawer open={placeOpen} onClose={() => setPlaceOpen(false)} />

      {filtersOpen && (
        <Drawer
          open
          onClose={() => setFiltersOpen(false)}
          title="Filters"
          footer={
            <div className={s.footBtns}>
              <Button
                variant="secondary"
                onClick={() => {
                  setSort("newest");
                  setCategory("");
                  setFiltersOpen(false);
                }}
              >
                Clear
              </Button>
              <Button
                onClick={() => {
                  setSort(draftSort);
                  setCategory(draftCategory);
                  setFiltersOpen(false);
                }}
              >
                Apply
              </Button>
            </div>
          }
        >
          <fieldset className={s.group}>
            <legend>Sort by</legend>
            <div className={s.options}>
              {([["newest", "Newest"], ["discount", "Biggest discount"]] as const).map(([key, label]) => (
                <button key={key} type="button" className={s.chip} aria-pressed={draftSort === key} onClick={() => setDraftSort(key)}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className={s.group}>
            <legend>Food type</legend>
            <div className={s.options}>
              <button type="button" className={s.chip} aria-pressed={draftCategory === ""} onClick={() => setDraftCategory("")}>
                Any
              </button>
              {categories.map(([key, label]) => (
                <button key={key} type="button" className={s.chip} aria-pressed={draftCategory === key} onClick={() => setDraftCategory(key)}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        </Drawer>
      )}
    </>
  );
}
