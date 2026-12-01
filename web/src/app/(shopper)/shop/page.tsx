"use client";

import Link from "next/link";
import { Suspense } from "react";
import { Button, EmptyState, ErrorMessage, PageHeader } from "@/components/ui";
import { useLocation } from "@/lib/location";
import { loadCategories, loadListings } from "./browse/_data";
import { ListingGrid, LocationCard, PlaceChip, SkeletonTiles, styles, useAsync } from "./browse/_parts";

function Home() {
  const { region, ready } = useLocation();
  const regionId = region?.id;
  const categories = useAsync(() => (regionId ? loadCategories(regionId) : Promise.resolve([])), [regionId]);
  const listings = useAsync(() => (regionId ? loadListings({ sort: "newest", limit: 8, region: regionId }) : Promise.resolve([])), [regionId]);

  if (!ready) return <SkeletonTiles count={4} />;
  if (!region) {
    return (
      <>
        <PageHeader title="Welcome" />
        <LocationCard />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Fresh picks tonight" />
      <PlaceChip />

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
