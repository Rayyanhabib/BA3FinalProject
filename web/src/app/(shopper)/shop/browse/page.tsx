"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { BottomSheet, Button, EmptyState, ErrorMessage, PageHeader } from "@/components/ui";
import { loadCategories, loadListings } from "./_data";
import { ListingGrid, SectionPills, SkeletonTiles, styles, useAsync } from "./_parts";

type Sort = "newest" | "discount";
const SORTS: { key: Sort; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "discount", label: "Biggest discount" },
];

function Browse() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const sort: Sort = params.get("sort") === "discount" ? "discount" : "newest";
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);

  const [sheet, setSheet] = useState(false);
  const [draftCat, setDraftCat] = useState(category);
  const [draftSort, setDraftSort] = useState<Sort>(sort);

  function update(next: { q?: string; category?: string; sort?: Sort }) {
    const merged = { q, category, sort, ...next };
    const sp = new URLSearchParams();
    if (merged.q) sp.set("q", merged.q);
    if (merged.category) sp.set("category", merged.category);
    if (merged.sort !== "newest") sp.set("sort", merged.sort);
    const s = sp.toString();
    router.replace(s ? `/shop/browse?${s}` : "/shop/browse");
  }

  function openSheet() {
    setDraftCat(category);
    setDraftSort(sort);
    setSheet(true);
  }

  const categories = useAsync(loadCategories, []);
  const results = useAsync(() => loadListings({ q, category, sort }), [q, category, sort]);
  const categoryLabel = categories.data?.find((c) => c.key === category)?.label ?? category;
  const filterCount = (category ? 1 : 0) + (sort !== "newest" ? 1 : 0);
  const anyFilter = Boolean(q || category || sort !== "newest");

  return (
    <>
      <SectionPills />
      <PageHeader title="Browse" subtitle="Pick something tasty for tonight." />

      <div className={styles.searchRow}>
        <form
          className={styles.search}
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: text.trim() });
          }}
        >
          <Icon name="search" size={20} />
          <label htmlFor="browse-q" className="sr-only">
            Search dishes or stores
          </label>
          <input id="browse-q" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Try banh mi or a store name" />
          <Button type="submit" size="sm">
            Search
          </Button>
        </form>
        <Button variant="secondary" onClick={openSheet} aria-haspopup="dialog">
          <Icon name="settings" size={20} />
          Filters{filterCount > 0 ? ` (${filterCount})` : ""}
        </Button>
      </div>

      {anyFilter && (
        <div className={styles.active} aria-label="Active filters">
          {q && (
            <button type="button" className={styles.removable} onClick={() => update({ q: "" })}>
              “{q}” <span aria-hidden="true">✕</span>
              <span className="sr-only">Remove search</span>
            </button>
          )}
          {category && (
            <button type="button" className={styles.removable} onClick={() => update({ category: "" })}>
              {categoryLabel} <span aria-hidden="true">✕</span>
              <span className="sr-only">Remove category</span>
            </button>
          )}
          {sort !== "newest" && (
            <button type="button" className={styles.removable} onClick={() => update({ sort: "newest" })}>
              Biggest discount <span aria-hidden="true">✕</span>
              <span className="sr-only">Remove sort</span>
            </button>
          )}
        </div>
      )}

      <div aria-live="polite">
        {results.loading && <SkeletonTiles />}
        {results.error && <ErrorMessage message={results.error} onRetry={results.reload} />}
        {results.data && results.data.length === 0 && (
          <EmptyState
            title={anyFilter ? "Nothing matches that" : "Nothing listed right now"}
            action={
              anyFilter ? (
                <Button variant="secondary" onClick={() => router.replace("/shop/browse")}>
                  Clear search and filters
                </Button>
              ) : (
                <Button href="/shop/stores" variant="secondary">
                  See stores
                </Button>
              )
            }
          >
            {anyFilter ? "Try a shorter word, or a different category." : "Stores add food in the evening. Check back soon."}
          </EmptyState>
        )}
        {results.data && results.data.length > 0 && (
          <>
            <p className={styles.count}>
              {results.data.length} {results.data.length === 1 ? "dish" : "dishes"} to pick up
            </p>
            <ListingGrid listings={results.data} />
          </>
        )}
      </div>

      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="Filter and sort">
        <fieldset className={styles.sheetGroup}>
          <legend>Category</legend>
          <div className={styles.optionRow}>
            <button type="button" className={styles.pill} aria-pressed={draftCat === ""} onClick={() => setDraftCat("")}>
              All
            </button>
            {categories.data?.map((c) => (
              <button key={c.key} type="button" className={styles.pill} aria-pressed={draftCat === c.key} onClick={() => setDraftCat(c.key)}>
                {c.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.sheetGroup}>
          <legend>Sort by</legend>
          <div className={styles.optionRow}>
            {SORTS.map((s) => (
              <button key={s.key} type="button" className={styles.pill} aria-pressed={draftSort === s.key} onClick={() => setDraftSort(s.key)}>
                {s.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className={styles.sheetActions}>
          <Button
            variant="secondary"
            onClick={() => {
              setDraftCat("");
              setDraftSort("newest");
            }}
          >
            Reset
          </Button>
          <Button
            onClick={() => {
              update({ category: draftCat, sort: draftSort });
              setSheet(false);
            }}
          >
            Show dishes
          </Button>
        </div>
      </BottomSheet>
    </>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<SkeletonTiles />}>
      <Browse />
    </Suspense>
  );
}
