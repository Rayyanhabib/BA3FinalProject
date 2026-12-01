"use client";

import Link from "next/link";
import { Suspense } from "react";
import { Button, EmptyState, ErrorMessage, Tile } from "@/components/ui";
import { imageFor } from "@/lib/images";
import { loadCategories, loadListings } from "./browse/_data";
import { ListingGrid, SkeletonTiles, styles, useAsync } from "./browse/_parts";

function Home() {
  const categories = useAsync(loadCategories, []);
  const listings = useAsync(() => loadListings({ sort: "newest", limit: 8 }), []);

  const storesPhoto = imageFor("storefront", 1);
  const favPhoto = imageFor("che", 2);

  return (
    <>
      <h1 className={styles.headline}>
        Fresh picks <em>tonight</em>
      </h1>
      <p className={styles.lead}>Choose a category or add a nearby dish to your cart.</p>

      <div className={styles.cats} role="list" aria-label="Categories">
        {categories.loading && <span className="skeleton" style={{ width: 280, height: 44, borderRadius: 999 }} aria-hidden="true" />}
        {categories.data?.map((c) => (
          <Link key={c.key} role="listitem" className={styles.pill} href={`/shop/browse?category=${encodeURIComponent(c.key)}`}>
            {c.label}
          </Link>
        ))}
      </div>

      <section className={styles.section} aria-labelledby="new-h">
        <div className={styles.sectionHead}>
          <h2 id="new-h">Tonight's picks</h2>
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
        {listings.data && listings.data.length > 0 && <ListingGrid listings={listings.data} layout="rail" />}
      </section>

      <section className={styles.section} aria-labelledby="more-h">
        <h2 id="more-h" className="sr-only">
          More ways to find food
        </h2>
        <div className={`${styles.shortcuts} stagger`}>
          <Tile title="Stores near you" href="/shop/stores" image={storesPhoto.path}>
            Browse by shop, or on a map
          </Tile>
          <Tile title="Your favorites" href="/shop/favorites" image={favPhoto.path}>
            Stores you hearted
          </Tile>
        </div>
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
