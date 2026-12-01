"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, EmptyState, ErrorMessage } from "@/components/ui";
import { loadCategories, loadListings } from "./_data";
import { ListingGrid, SkeletonGrid, SubNav, useAsync } from "./_parts";

type Sort = "newest" | "discount";

function Browse() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const sort: Sort = params.get("sort") === "discount" ? "discount" : "newest";
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);

  function update(next: { q?: string; category?: string; sort?: Sort }) {
    const merged = { q, category, sort, ...next };
    const sp = new URLSearchParams();
    if (merged.q) sp.set("q", merged.q);
    if (merged.category) sp.set("category", merged.category);
    if (merged.sort !== "newest") sp.set("sort", merged.sort);
    const s = sp.toString();
    router.replace(s ? `/shop/browse?${s}` : "/shop/browse");
  }

  const categories = useAsync(loadCategories, []);
  const results = useAsync(() => loadListings({ q, category, sort }), [q, category, sort]);

  return (
    <>
      <SubNav />
      <h1>Browse</h1>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: text.trim() });
        }}
      >
        <div className="sb-filters">
          <div>
            <label htmlFor="browse-q">Search items or stores</label>
            <input id="browse-q" type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="For example: banh mi" />
          </div>
          <div>
            <label htmlFor="browse-sort">Sort by</label>
            <select id="browse-sort" value={sort} onChange={(e) => update({ sort: e.target.value as Sort })}>
              <option value="newest">Newest</option>
              <option value="discount">Biggest discount</option>
            </select>
          </div>
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <div className="sb-chips" role="group" aria-label="Filter by category">
        <button type="button" className="sb-chip" aria-pressed={category === ""} onClick={() => update({ category: "" })}>
          All
        </button>
        {categories.data?.map((c) => (
          <button key={c.key} type="button" className="sb-chip" aria-pressed={category === c.key} onClick={() => update({ category: c.key })}>
            {c.label}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {results.loading && <SkeletonGrid />}
        {results.error && <ErrorMessage message={results.error} onRetry={results.reload} />}
        {results.data && results.data.length === 0 && (
          <EmptyState
            title="Nothing listed right now"
            action={
              q || category ? (
                <Button variant="secondary" onClick={() => router.replace("/shop/browse")}>
                  Clear filters
                </Button>
              ) : undefined
            }
          >
            {q || category ? "No listings match your search." : "Stores add food in the evening. Check back soon."}
          </EmptyState>
        )}
        {results.data && results.data.length > 0 && (
          <>
            <p className="muted">
              {results.data.length} {results.data.length === 1 ? "listing" : "listings"} (demo data)
            </p>
            <ListingGrid listings={results.data} />
          </>
        )}
      </div>
    </>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<SkeletonGrid />}>
      <Browse />
    </Suspense>
  );
}
