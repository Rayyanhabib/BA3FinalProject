"use client";

import Link from "next/link";
import { Suspense } from "react";
import { Button, EmptyState, ErrorMessage, PageHeader } from "@/components/ui";
import { loadCategories, loadListings } from "./browse/_data";
import { ListingGrid, SkeletonTiles, styles, useAsync } from "./browse/_parts";

function Home() {
  const categories = useAsync(loadCategories, []);
  const listings = useAsync(() => loadListings({ sort: "newest", limit: 8 }), []);

  return (
    <>
      <PageHeader title="Fresh picks tonight" />

      <nav className={styles.pills} aria-label="Categories">
        {categories.data?.map((c) => (
          <Link key={c.key} className={styles.pill} href={`/shop/browse?category=${encodeURIComponent(c.key)}`}>
            {c.label}
          </Link>
        ))}
      </nav>

      <section aria-labelledby="new-h">
        <div className={styles.sectionHead}>
          <h2 id="new-h">Just listed</h2>
          <Link href="/shop/browse" className={styles.seeAll}>
            See all
          </Link>
        </div>
        {listings.loading && <SkeletonTiles count={4} />}
        {listings.error && <ErrorMessage message={listings.error} onRetry={listings.reload} />}
        {listings.data && listings.data.length === 0 && (
          <EmptyState title="Nothing listed yet" action={<Button href="/shop/stores" variant="secondary">See stores</Button>}>
            Stores add food in the evening. Check back soon.
          </EmptyState>
        )}
        {listings.data && listings.data.length > 0 && <ListingGrid listings={listings.data} />}
      </section>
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
