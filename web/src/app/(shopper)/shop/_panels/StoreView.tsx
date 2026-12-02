"use client";

import { Card, Drawer, ErrorMessage, PageHeader, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { altFor } from "@/lib/images";
import { loadListings, loadReviews, loadStore } from "../browse/_data";
import { FavoriteHeart, ListingTile, Rating, clockFromHm, photoForStore, styles, useAsync } from "../browse/_parts";
import p from "./panels.module.css";

/** One store: in a right-side panel or as a full page. Its listings open the item panel. */
export function StoreView({ id, mode, onClose }: { id: number; mode: "panel" | "page"; onClose?: () => void }) {
  const store = useAsync(() => loadStore(id), [id]);
  const listings = useAsync(() => loadListings({ store_id: id }), [id]);
  const reviews = useAsync(() => loadReviews(id), [id]);
  const s = store.data;
  const photo = s ? photoForStore(s) : null;

  const body = (
    <div className={p.store}>
      {store.loading && <Skeleton height={200} radius={22} />}
      {store.error && <ErrorMessage message={store.error} onRetry={store.reload} />}
      {s && photo && (
        <>
          <div className={p.photoWide}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.path} alt={altFor(photo)} loading="lazy" />
          </div>
          <div className={p.priceRow}>
            <div>
              <h3 className={p.name}>{s.name}</h3>
              <p className={p.line}>{s.district}</p>
            </div>
            <FavoriteHeart storeId={s.id} storeName={s.name} isFavorite={s.is_favorite} />
          </div>
          <div className={styles.facts}>
            <span className={styles.fact}>
              <Rating avg={s.rating_avg} count={s.rating_count} />
            </span>
            <span className={styles.fact}>Open until {clockFromHm(s.closing_time)}</span>
          </div>

          <div>
            <h4 className={p.sub}>Listed now</h4>
            {listings.loading && <Skeleton height={200} radius={22} />}
            {listings.error && <ErrorMessage message={listings.error} onRetry={listings.reload} />}
            {listings.data && listings.data.length === 0 && <p className={styles.small}>Nothing listed right now.</p>}
            {listings.data && listings.data.length > 0 && (
              <div className={p.compact}>
                {listings.data.map((l) => (
                  <ListingTile key={l.id} listing={l} />
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className={p.sub}>Reviews</h4>
            {reviews.loading && <Skeleton lines={3} height={16} />}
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
          </div>
        </>
      )}
    </div>
  );

  if (mode === "panel") {
    return (
      <Drawer open onClose={onClose ?? (() => undefined)} title={s ? s.name : "Store"} width="480px">
        {body}
      </Drawer>
    );
  }
  return (
    <>
      <PageHeader title={s ? s.name : "Store"} subtitle={s?.district} backHref="/shop/stores" />
      {body}
    </>
  );
}
