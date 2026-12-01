"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, EmptyState, ErrorMessage } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { loadListings, loadReviews, loadStore } from "../../browse/_data";
import { FavoriteButton, ListingGrid, Rating, SkeletonGrid, SubNav, useAsync } from "../../browse/_parts";

export default function StorePage() {
  const id = Number(useParams<{ id: string }>().id);
  const store = useAsync(() => loadStore(id), [id]);
  const listings = useAsync(() => loadListings({ store_id: id }), [id]);
  const reviews = useAsync(() => loadReviews(id), [id]);

  return (
    <>
      <SubNav />
      <p>
        <Link href="/shop/stores">Back to stores</Link>
      </p>
      {store.loading && <SkeletonGrid count={1} />}
      {store.error && <ErrorMessage message={store.error} onRetry={store.reload} />}
      {store.data && (
        <>
          <div className="sb-section-head">
            <h1>{store.data.name}</h1>
            <FavoriteButton storeId={store.data.id} isFavorite={store.data.is_favorite} />
          </div>
          <p className="muted">
            {store.data.district}, closes {store.data.closing_time}. {store.data.is_demo ? "Demo store, not a real business." : ""}
          </p>
          <p>
            <Rating avg={store.data.rating_avg} count={store.data.rating_count} />
          </p>

          <section className="sb-section" aria-labelledby="sl-h">
            <h2 id="sl-h">Listed now</h2>
            {listings.loading && <SkeletonGrid count={3} />}
            {listings.error && <ErrorMessage message={listings.error} onRetry={listings.reload} />}
            {listings.data && listings.data.length === 0 && (
              <EmptyState title="Nothing listed right now">This store has no food listed at the moment.</EmptyState>
            )}
            {listings.data && listings.data.length > 0 && <ListingGrid listings={listings.data} />}
          </section>

          <section className="sb-section" aria-labelledby="rv-h">
            <h2 id="rv-h">Reviews</h2>
            {reviews.loading && <p className="muted">Loading reviews...</p>}
            {reviews.error && <ErrorMessage message={reviews.error} onRetry={reviews.reload} />}
            {reviews.data && reviews.data.items.length === 0 && <p className="muted">No reviews yet.</p>}
            {reviews.data && reviews.data.items.length > 0 && (
              <Card>
                {reviews.data.items.map((r) => (
                  <div key={r.id} className="sb-review">
                    <p style={{ margin: 0 }}>
                      <strong>{r.author}</strong> <span aria-hidden="true">{"★".repeat(r.rating)}</span>
                      <span className="sr-only">{r.rating} out of 5</span> <span className="muted">{formatDate(r.created_at)}</span>
                    </p>
                    {r.comment && <p style={{ margin: ".25rem 0 0" }}>{r.comment}</p>}
                  </div>
                ))}
              </Card>
            )}
          </section>
        </>
      )}
    </>
  );
}
