"use client";

import { useParams } from "next/navigation";
import { Card, EmptyState, ErrorMessage, PageHeader, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { altFor } from "@/lib/images";
import { loadListings, loadReviews, loadStore } from "../../browse/_data";
import { FavoriteHeart, ListingGrid, Rating, SkeletonTiles, clockFromHm, photoForStore, styles, useAsync } from "../../browse/_parts";

export default function StorePage() {
  const id = Number(useParams<{ id: string }>().id);
  const store = useAsync(() => loadStore(id), [id]);
  const listings = useAsync(() => loadListings({ store_id: id }), [id]);
  const reviews = useAsync(() => loadReviews(id), [id]);
  const s = store.data;
  const photo = s ? photoForStore(s) : null;

  return (
    <>
      <PageHeader
        title={s ? s.name : "Store"}
        subtitle={s ? s.district : undefined}
        backHref="/shop/stores"
        actions={s ? <FavoriteHeart storeId={s.id} storeName={s.name} isFavorite={s.is_favorite} /> : undefined}
      />
      {store.loading && (
        <div aria-busy="true" aria-label="Loading">
          <Skeleton height={200} radius={22} />
        </div>
      )}
      {store.error && <ErrorMessage message={store.error} onRetry={store.reload} />}
      {s && photo && (
        <>
          <div className={styles.storePhoto}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.path} alt={altFor(photo)} loading="lazy" />
          </div>
          <div className={styles.facts}>
            <span className={styles.fact}>
              <Rating avg={s.rating_avg} count={s.rating_count} />
            </span>
            <span className={styles.fact}>Open until {clockFromHm(s.closing_time)}</span>
          </div>

          <section className={styles.section} aria-labelledby="sl-h">
            <div className={styles.sectionHead}>
              <h2 id="sl-h">Listed now</h2>
            </div>
            {listings.loading && <SkeletonTiles count={2} />}
            {listings.error && <ErrorMessage message={listings.error} onRetry={listings.reload} />}
            {listings.data && listings.data.length === 0 && (
              <EmptyState title="Nothing listed right now">Heart this store and check back this evening.</EmptyState>
            )}
            {listings.data && listings.data.length > 0 && <ListingGrid listings={listings.data} />}
          </section>

          <section className={styles.section} aria-labelledby="rv-h">
            <div className={styles.sectionHead}>
              <h2 id="rv-h">Reviews</h2>
            </div>
            {reviews.loading && <Skeleton lines={3} height={16} />}
            {reviews.error && <ErrorMessage message={reviews.error} onRetry={reviews.reload} />}
            {reviews.data && reviews.data.items.length === 0 && <p className={styles.small}>No reviews yet.</p>}
            {reviews.data && reviews.data.items.length > 0 && (
              <Card>
                {reviews.data.items.map((r) => (
                  <div key={r.id} className={styles.review}>
                    <p>
                      <strong>{r.author}</strong> <span aria-hidden="true">{"★".repeat(r.rating)}</span>
                      <span className="sr-only">{r.rating} out of 5</span> <span className={styles.small}>{formatDate(r.created_at)}</span>
                    </p>
                    {r.comment && <p>{r.comment}</p>}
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
