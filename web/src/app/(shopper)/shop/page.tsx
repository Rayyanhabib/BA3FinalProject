"use client";

import { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { Button, CategoryTile, Carousel, SegmentedControl, Drawer, EmptyState, ErrorMessage, type CarouselControls } from "@/components/ui";
import { useLocation } from "@/lib/location";
import type { ShopListing } from "@/lib/types";
import { TagIcon } from "./_home/icons";
import { LocationDrawer } from "./_home/LocationDrawer";
import { categoryWords, tagsFor } from "./_home/tags";
import s from "./_home/home.module.css";
import { loadListings, loadStores } from "./browse/_data";
import { ListingGrid, ListingTile, SkeletonTiles, StoreTile, useAsync } from "./browse/_parts";

type Sort = "newest" | "discount";

/** Round previous and next buttons that drive a Carousel. */
function Arrows({ label, controls }: { label: string; controls: React.RefObject<CarouselControls | null> }) {
  return (
    <div className="section-arrows">
      <button type="button" className="round-arrow" aria-label={`Previous ${label}`} onClick={() => controls.current?.prev()}>
        <Icon name="back" size={18} />
      </button>
      <button type="button" className="round-arrow" aria-label={`Next ${label}`} onClick={() => controls.current?.next()}>
        <span style={{ display: "grid", transform: "scaleX(-1)" }}>
          <Icon name="back" size={18} />
        </span>
      </button>
    </div>
  );
}

function Home() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const urlTag = params.get("tag") ?? "all";
  const [tag, setTagState] = useState(urlTag);
  useEffect(() => setTagState(urlTag), [urlTag]);
  // Lists follow the controls a moment later, so a tile or the switch never waits for a re-render of every card.
  const dTag = useDeferredValue(tag);
  const dQ = useDeferredValue(q);
  const { region, ready } = useLocation();
  const regionId = region?.id;
  const market = region?.country === "VN" ? "VN" : "US";

  const [placeOpen, setPlaceOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState<Sort>("newest");
  // The tile changes at once; the URL follows without navigating, and the lists catch up in a transition.
  function setTag(id: string) {
    setTagState(id);
    const sp = new URLSearchParams(window.location.search);
    if (id === "all") sp.delete("tag");
    else sp.set("tag", id);
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `/shop?${qs}` : "/shop");
  }

  const [category, setCategory] = useState("");
  const [draftSort, setDraftSort] = useState<Sort>("newest");
  const [draftCategory, setDraftCategory] = useState("");
  const [lane, setLane] = useState<"popular" | "new">("popular");
  const dLane = useDeferredValue(lane);
  const laneRef = useRef<CarouselControls>(null);

  // First visit: ask where to look.
  useEffect(() => {
    if (ready && !region) setPlaceOpen(true);
  }, [ready, region]);

  const listings = useAsync(() => (regionId ? loadListings({ region: regionId, limit: 100 }) : Promise.resolve([] as ShopListing[])), [regionId]);
  const stores = useAsync(() => (regionId ? loadStores({ region: regionId, sort: "rating" }) : Promise.resolve([])), [regionId]);

  const all = useMemo(() => listings.data ?? [], [listings.data]);
  const tags = useMemo(() => tagsFor(all, market), [all, market]);
  const activeTag = tags.find((t) => t.id === dTag);
  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const t of tags) if (t.id.startsWith("type:")) seen.set(t.id.slice(5), t.label);
    return [...seen.entries()];
  }, [tags]);

  // The tag and the search narrow the list; filters add a category and a sort.
  const filtered = useMemo(() => {
    const needle = dQ.trim().toLowerCase();
    return all
      .filter((l) => !activeTag || activeTag.match(l))
      .filter((l) => !category || l.category === category)
      .filter(
        (l) => !needle || `${l.item_name} ${l.store.name} ${l.store.district} ${categoryWords(l, market)}`.toLowerCase().includes(needle),
      );
  }, [all, activeTag, category, dQ, market]);

  const popular = useMemo(() => [...filtered].sort((a, b) => b.discount_pct - a.discount_pct || b.id - a.id), [filtered]);
  const newest = useMemo(() => [...filtered].sort((a, b) => b.id - a.id), [filtered]);
  const results = useMemo(() => (sort === "discount" ? popular : newest), [sort, popular, newest]);

  // Deals and Combos show stacked sections instead of one carousel.
  const groups = useMemo(() => {
    const soonest = (rows: ShopListing[]) => [...rows].sort((a, b) => a.pickup_end.localeCompare(b.pickup_end) || b.discount_pct - a.discount_pct);
    if (dTag === "deals") {
      const bands = [
        { title: "50% off or more", min: 50, max: 101 },
        { title: "40% off", min: 40, max: 50 },
        { title: "30% off", min: 30, max: 40 },
        { title: "20% off", min: 20, max: 30 },
      ];
      return bands
        .map((b) => ({ title: b.title, items: soonest(filtered.filter((l) => l.discount_pct >= b.min && l.discount_pct < b.max)) }))
        .filter((g) => g.items.length > 0);
    }
    if (dTag === "combos") {
      const bakery = filtered.filter((l) => l.category === "bread" || l.category === "dessert");
      const meals = filtered.filter((l) => !(l.category === "bread" || l.category === "dessert"));
      if (bakery.length > 0 && meals.length > 0) {
        return [
          { title: "Bakery boxes", items: soonest(bakery) },
          { title: "Meal combos", items: soonest(meals) },
        ];
      }
      return filtered.length > 0 ? [{ title: "Combos", items: soonest(filtered) }] : [];
    }
    return [];
  }, [dTag, filtered]);

  const filterCount = (category ? 1 : 0) + (sort !== "newest" ? 1 : 0);
  const searching = Boolean(dQ.trim() || filterCount > 0);

  function clearAll() {
    setCategory("");
    setSort("newest");
    setTagState("all");
    window.history.replaceState(null, "", "/shop");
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
        <Button
          variant="secondary"
          fit
          className={s.filtersBtn}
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
        <div className="category-row" role="group" aria-label="Quick filters">
          {[{ id: "all", label: "All" }, ...tags].map((tg) => (
            <CategoryTile key={tg.id} label={tg.label} icon={<TagIcon id={tg.id} />} active={tag === tg.id} onClick={() => setTag(tg.id)} />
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
          {dTag === "deals" || dTag === "combos" ? (
            groups.length === 0 ? (
              <EmptyState title="Nothing listed yet">{null}</EmptyState>
            ) : (
              groups.map((g) => (
                <section key={g.title} className={`${s.lane} ${s.stacked}`}>
                  <Carousel ariaLabel={g.title} title={g.title}>
                    {g.items.map((l) => (
                      <ListingTile key={l.id} listing={l} />
                    ))}
                  </Carousel>
                </section>
              ))
            )
          ) : (
            <section aria-labelledby="lane-h" className={s.lane}>
              <div className="section-header">
                <div className="section-header-main">
                  <h2 id="lane-h" className="sr-only">
                    Food near you
                  </h2>
                  <SegmentedControl
                  ariaLabel="Order"
                  value={lane}
                  onChange={setLane}
                  options={[
                    { value: "popular", label: "Popular" },
                    { value: "new", label: "Just listed" },
                  ]}
                />
                </div>
                <Arrows label="listings" controls={laneRef} />
              </div>
              {filtered.length === 0 ? (
                <EmptyState title="Nothing listed yet">{null}</EmptyState>
              ) : (
                <Carousel ariaLabel={dLane === "popular" ? "Popular tonight" : "Just listed"} controlsRef={laneRef}>
                  {(dLane === "popular" ? popular : newest).map((l) => (
                    <ListingTile key={l.id} listing={l} />
                  ))}
                </Carousel>
              )}
            </section>
          )}

          {stores.data && stores.data.length > 0 && (
            <section className={`${s.section} ${s.lane}`}>
              <Carousel ariaLabel="Stores near you" title="Stores near you">
                {stores.data.map((st) => (
                  <StoreTile key={st.id} store={st} />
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

export default function ShopHomePage() {
  return (
    <Suspense fallback={<SkeletonTiles count={4} />}>
      <Home />
    </Suspense>
  );
}
