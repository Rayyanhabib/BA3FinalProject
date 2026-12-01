"use client";

import { useState } from "react";
import { Button, EmptyState, ErrorMessage } from "@/components/ui";
import { loadStores } from "../browse/_data";
import { SkeletonGrid, StoreGrid, SubNav, useAsync } from "../browse/_parts";

export default function StoresPage() {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"rating" | "name">("rating");
  const stores = useAsync(() => loadStores({ q, sort }), [q, sort]);

  return (
    <>
      <SubNav />
      <h1>Stores</h1>
      <p className="muted">Demo stores only. None of these are real businesses.</p>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(text.trim());
        }}
      >
        <div className="sb-filters">
          <div>
            <label htmlFor="stores-q">Search stores or districts</label>
            <input id="stores-q" type="text" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div>
            <label htmlFor="stores-sort">Sort by</label>
            <select id="stores-sort" value={sort} onChange={(e) => setSort(e.target.value as "rating" | "name")}>
              <option value="rating">Highest rated</option>
              <option value="name">Name</option>
            </select>
          </div>
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      <div className="sb-section" aria-live="polite">
        {stores.loading && <SkeletonGrid count={4} />}
        {stores.error && <ErrorMessage message={stores.error} onRetry={stores.reload} />}
        {stores.data && stores.data.length === 0 && <EmptyState title="No stores found">Try a different name or district.</EmptyState>}
        {stores.data && stores.data.length > 0 && <StoreGrid stores={stores.data} />}
      </div>
    </>
  );
}
