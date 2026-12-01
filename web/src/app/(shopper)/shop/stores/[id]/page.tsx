"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, EmptyState, ErrorMessage, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { altFor } from "@/lib/images";
import { loadListings, loadReviews, loadStore } from "../../browse/_data";
import { FavoriteHeart, ListingGrid, Rating, SkeletonTiles, TimeChip, clockFromHm, photoForStore, styles, useAsync } from "../../browse/_parts";

export default function StorePage() {
  const id = Number(useParams<{ id: string }>().id);
  const store = useAsync(() => loadStore(id), [id]);
  const listings = useAsync(() => loadListings({ store_id: id }), [id]);
  const reviews = useAsync(() => loadReviews(id), [id]);
  const s = store.data;
  const photo = s ? photoForStore(s) : null;

  return (
    <>
      <p style={{ margin: 0 }}>
        <Link href="/shop/stores" className={styles.storeLink}>
          ← All stores
        </Link>
      </p>
      {store.loading && (
        <div aria-busy="true" aria-label="Loading">
          <Skeleton height={200} radius={32} />
          <div style={{ height: 16 }} />
          <Skeleton height={36} width="60%" />
        </div>
      )}
      {store.error && <ErrorMessage message={store.error} onRetry={store.reload} />}
      {s && photo && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={`${styles.storePhoto} enter`} src={photo.path} alt={altFor(photo)} width={photo.width} height={photo.height} />
          <div className={styles.storeHead}>
            <div>
              <h1>{s.name}</h1>
              <p className={styles.small} style={{ margin: "4px 0 0" }}>
                {s.district}
              </p>
            </div>
            <FavoriteHeart storeId={s.id} storeName={s.name} isFavorite={s.is_favorite} big />
          </div>
          <div className={styles.facts}>
            <span className={styles.fact}>
              <Rating avg={s.rating_avg} count={s.rating_count} />
            </span>
            <TimeChip>Open until {clockFromHm(s.closing_time)}</TimeChip>
          </div>

          <section className={styles.section} aria-labelledby="sl-h">
            <div className={styles.sectionHead}>
              <h2 id="sl-h">Listed now</h2>
            </div>
            {listings.loading && <SkeletonTiles count={2} />}
            {listings.error && <ErrorMessage message={listings.error} onRetry={listings.reload} />}
            {listings.data && listings.data.length === 0 && (
              <EmptyState title="Nothing listed right now">This store has no food listed at the moment. Heart it and check back this evening.</EmptyState>
            )}
            {listings.data && listings.data.length > 0 && <ListingGrid listings={listings.data} />}
          </section>

          <section className={styles.section} aria-labelledby="rv-h">
            <div className={styles.sectionHead}>
              <h2 id="rv-h">What shoppers said</h2>
            </div>
            {reviews.loading && <Skeleton lines={3} height={16} />}
            {reviews.error && <ErrorMessage message={reviews.error} onRetry={reviews.reload} />}
            {reviews.data && reviews.data.items.length === 0 && <p className={styles.small}>No reviews yet. Be the first after your pickup.</p>}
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
