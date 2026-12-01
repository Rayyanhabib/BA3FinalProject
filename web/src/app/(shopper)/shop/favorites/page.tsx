"use client";

import { useEffect, useState } from "react";
import { Button, EmptyState, ErrorMessage, PageHeader } from "@/components/ui";
import { loadFavorites } from "../browse/_data";
import { SectionPills, SkeletonTiles, StoreGrid, useAsync } from "../browse/_parts";
import type { ShopStore } from "@/lib/types";

export default function FavoritesPage() {
  const favs = useAsync(loadFavorites, []);
  const [stores, setStores] = useState<ShopStore[] | null>(null);
  useEffect(() => setStores(favs.data), [favs.data]);

  return (
    <>
      <SectionPills />
      <PageHeader title="Favorites" subtitle="Stores you hearted, all in one place." />
      {favs.loading && <SkeletonTiles count={4} />}
      {favs.error && <ErrorMessage message={favs.error} onRetry={favs.reload} />}
      {stores && stores.length === 0 && (
        <EmptyState title="No favorite stores yet" action={<Button href="/shop/stores">Find stores</Button>}>
          Tap the heart on a store and it will wait for you here.
        </EmptyState>
      )}
      {stores && stores.length > 0 && (
        <StoreGrid stores={stores} onFavoriteChange={(id, on) => !on && setStores((list) => list?.filter((s) => s.id !== id) ?? list)} />
      )}
    </>
  );
}
