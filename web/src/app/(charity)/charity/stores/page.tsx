"use client";

import { Suspense, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { formatDate, formatWindow } from "@/lib/format";
import { altFor } from "@/lib/images";
import { Button, Drawer, EmptyState, ErrorMessage } from "@/components/ui";
import { Icon } from "@/components/icons";
import { CardSkeleton } from "../_components/CardSkeleton";
import { CharityPage } from "../_components/CharityNav";
import { useFavorites } from "../_components/favorites";
import { photoFor } from "../_components/photo";
import { useLoad } from "../_components/useLoad";
import { useQueryId } from "../_components/useQueryId";
import styles from "../_components/charity.module.css";
import type { CharityRequest } from "@/lib/types";

type Store = { id: number; name: string; district: string; offers: CharityRequest[]; hours: string };

/** Stores that have offers now, with their usual pickup hours worked out from those offers. */
function storesFrom(items: CharityRequest[]): Store[] {
  const byId = new Map<number, Store>();
  for (const r of items) {
    const s = byId.get(r.store.id) ?? { id: r.store.id, name: r.store.name, district: r.store.district, offers: [], hours: "" };
    s.offers.push(r);
    byId.set(r.store.id, s);
  }
  return [...byId.values()]
    .map((s) => {
      const start = s.offers.reduce((a, o) => (o.offer_start < a ? o.offer_start : a), s.offers[0].offer_start);
      const end = s.offers.reduce((a, o) => (o.offer_end > a ? o.offer_end : a), s.offers[0].offer_end);
      return { ...s, hours: formatWindow(start, end) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function FavoriteButton({ on, name, onToggle }: { on: boolean; name: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={styles.heartBtn}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      <Icon name="heart" size={22} />
    </button>
  );
}

function Stores() {
  const router = useRouter();
  const { data, error, loading, reload } = useLoad(() => api.charity.requests({}));
  const favorites = useFavorites();
  const [openId, setOpenId] = useQueryId("store");
  const stores = useMemo(() => storesFrom(data?.items ?? []), [data]);
  const open = stores.find((s) => s.id === openId) ?? null;

  return (
    <CharityPage title="Stores">
      {error ? (
        <div className={styles.narrow}>
          <ErrorMessage message={error} onRetry={reload} />
        </div>
      ) : loading ? (
        <CardSkeleton count={4} />
      ) : !stores.length ? (
        <div className={styles.narrow}>
          <EmptyState title="No stores with offers">Stores that post free food show up here.</EmptyState>
        </div>
      ) : (
        <ul className={styles.storeGrid}>
          {stores.map((s) => (
            <li key={s.id}>
              <article
                className={`${styles.storeCard} card-open`}
                role="button"
                tabIndex={0}
                aria-label={s.name}
                onClick={() => setOpenId(s.id)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setOpenId(s.id);
                  }
                }}
              >
                <div className={styles.storeTop}>
                  <h3 className={styles.storeName}>{s.name}</h3>
                  <FavoriteButton on={favorites.isFavorite(s.id)} name={s.name} onToggle={() => favorites.toggle(s.id)} />
                </div>
                <p className={styles.meta}>{s.district}</p>
                <p className={styles.pickup}>
                  {s.offers.length} {s.offers.length === 1 ? "offer" : "offers"} now
                </p>
                <p className={styles.meta}>Pickup {s.hours}</p>
              </article>
            </li>
          ))}
        </ul>
      )}
      <Drawer
        open={!!open}
        onClose={() => setOpenId(null)}
        title={open?.name ?? "Store"}
        width="480px"
        footer={
          open ? (
            <div className={styles.footerActions} data-role="charity">
              <Button variant="secondary" onClick={() => favorites.toggle(open.id)}>
                {favorites.isFavorite(open.id) ? "Remove favorite" : "Add to favorites"}
              </Button>
            </div>
          ) : undefined
        }
      >
        {open && (
          <div data-role="charity" className={styles.detail}>
            <p className={styles.meta}>
              {open.district} · Pickup {open.hours}
            </p>
            <h4>
              {open.offers.length} {open.offers.length === 1 ? "offer" : "offers"} now
            </h4>
            <ul className={styles.bulkList}>
              {open.offers.map((o) => {
                const photo = photoFor(o.item_name, o.id);
                return (
                  <li key={o.id}>
                    <button type="button" className={styles.rowBtn} onClick={() => router.push(`/charity?offer=${o.id}`)}>
                      <span className={styles.rowThumb}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className={styles.photo} src={photo.path} alt={altFor(photo)} loading="lazy" />
                      </span>
                      <span className={styles.rowBody}>
                        <span className={styles.what} style={{ color: "var(--ink)", fontWeight: 700 }}>
                          {o.item_name}
                        </span>
                        <span className={styles.what}>
                          {o.quantity} · {formatDate(o.offer_start)}, {formatWindow(o.offer_start, o.offer_end)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Drawer>
    </CharityPage>
  );
}

export default function CharityStores() {
  return (
    <Suspense>
      <Stores />
    </Suspense>
  );
}
