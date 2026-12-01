"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { Button, EmptyState, ErrorMessage } from "@/components/ui";
import { loadCategories, loadListings, loadStores } from "./browse/_data";
import { ListingGrid, SkeletonGrid, StoreGrid, SubNav, useAsync } from "./browse/_parts";

function Home() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const [text, setText] = useState("");

  // The top bar search sends people here with ?q=. Show those results on the browse page.
  useEffect(() => {
    if (q) router.replace(`/shop/browse?q=${encodeURIComponent(q)}`);
  }, [q, router]);

  const categories = useAsync(loadCategories, []);
  const listings = useAsync(() => loadListings({ sort: "newest", limit: 8 }), []);
  const stores = useAsync(() => loadStores({ sort: "rating" }), []);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    router.push(t ? `/shop/browse?q=${encodeURIComponent(t)}` : "/shop/browse");
  }

  return (
    <>
      <SubNav />
      <h1>Fresh food near you, at a lower price</h1>
      <p className="lead">Stores list what is left at the end of the day. Reserve it and pick it up. All listings here are demo data.</p>

      <form className="search" role="search" onSubmit={onSearch} style={{ maxWidth: 560 }}>
        <Icon name="search" size={20} />
        <label htmlFor="home-search" className="sr-only">
          Search items or stores
        </label>
        <input id="home-search" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search items or stores" />
        <Button type="submit" variant="primary">
          Search
        </Button>
      </form>

      <div className="sb-chips" role="list" aria-label="Categories">
        {categories.data?.map((c) => (
          <Link key={c.key} href={`/shop/browse?category=${c.key}`} className="sb-chip" role="listitem">
            {c.label} ({c.count})
          </Link>
        ))}
      </div>

      <section className="sb-section" aria-labelledby="new-h">
        <div className="sb-section-head">
          <h2 id="new-h">New listings</h2>
          <Link href="/shop/browse">See all</Link>
        </div>
        {listings.loading && <SkeletonGrid count={4} />}
        {listings.error && <ErrorMessage message={listings.error} onRetry={listings.reload} />}
        {listings.data && listings.data.length === 0 && (
          <EmptyState title="Nothing listed right now" action={<Button href="/shop/stores" variant="secondary">See stores</Button>}>
            Stores add food in the evening. Check back soon.
          </EmptyState>
        )}
        {listings.data && listings.data.length > 0 && <ListingGrid listings={listings.data} />}
      </section>

      <section className="sb-section" aria-labelledby="stores-h">
        <div className="sb-section-head">
          <h2 id="stores-h">Stores to explore</h2>
          <Link href="/shop/stores">All stores</Link>
        </div>
        {stores.loading && <SkeletonGrid count={3} />}
        {stores.error && <ErrorMessage message={stores.error} onRetry={stores.reload} />}
        {stores.data && stores.data.length === 0 && <EmptyState title="No stores yet">Stores will appear here once they join.</EmptyState>}
        {stores.data && stores.data.length > 0 && <StoreGrid stores={stores.data.slice(0, 4)} />}
      </section>
    </>
  );
}

export default function ShopHomePage() {
  return (
    <Suspense fallback={<SkeletonGrid count={4} />}>
      <Home />
    </Suspense>
  );
}
