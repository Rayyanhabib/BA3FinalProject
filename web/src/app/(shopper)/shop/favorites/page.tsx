"use client";

import { Button, EmptyState, ErrorMessage } from "@/components/ui";
import { loadFavorites } from "../browse/_data";
import { SkeletonGrid, StoreGrid, SubNav, useAsync } from "../browse/_parts";

export default function FavoritesPage() {
  const favs = useAsync(loadFavorites, []);
  return (
    <>
      <SubNav />
      <h1>Favorites</h1>
      <p className="muted">Stores you liked. Demo data.</p>
      {favs.loading && <SkeletonGrid count={3} />}
      {favs.error && <ErrorMessage message={favs.error} onRetry={favs.reload} />}
      {favs.data && favs.data.length === 0 && (
        <EmptyState title="No favorite stores yet" action={<Button href="/shop/stores">Find stores</Button>}>
          Open a store and choose &quot;Like this store&quot; to keep it here.
        </EmptyState>
      )}
      {favs.data && favs.data.length > 0 && <StoreGrid stores={favs.data} />}
    </>
  );
}
