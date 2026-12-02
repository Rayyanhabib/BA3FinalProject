"use client";

import { Suspense, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { altFor } from "@/lib/images";
import { Button, CategoryTile, EmptyState, ErrorMessage, ListingCard } from "@/components/ui";
import { Icon } from "@/components/icons";
import { CharityPage } from "./_components/CharityNav";
import { CardSkeleton } from "./_components/CardSkeleton";
import { BulkPanel } from "./_components/BulkPanel";
import { CATEGORIES, CategoryIcon, categoryOf, type CategoryId } from "./_components/categories";
import { useFavorites } from "./_components/favorites";
import { OfferPanel } from "./_components/OfferPanel";
import { photoFor } from "./_components/photo";
import { dayKey, useLoad } from "./_components/useLoad";
import { useQueryId } from "./_components/useQueryId";
import styles from "./_components/charity.module.css";
import type { CharityRequest } from "@/lib/types";

/** Red heads-up when the pickup window closes within three hours of now. */
function urgency(r: CharityRequest): string | undefined {
  const left = new Date(r.offer_end).getTime() - Date.now();
  return left > 0 && left <= 3 * 3600000
    ? `Pickup ends ${formatTime(r.offer_end)}`
    : undefined;
}

function RequestCard({ r, onOpen, selected, selecting }: { r: CharityRequest; onOpen: () => void; selected: boolean; selecting: boolean }) {
  const photo = photoFor(r.item_name, r.id);
  const today = dayKey(r.offer_start) === dayKey(new Date().toISOString());
  const name = r.item_name;
  return (
    <ListingCard
      photo={photo.path}
      photoAlt={altFor(photo)}
      name={name}
      shop={r.store.name}
      warning={urgency(r)}
      meta={
        today
          ? formatWindow(r.offer_start, r.offer_end)
          : `${formatDate(r.offer_start)}, ${formatTime(r.offer_start)}`
      }
      price={`Qty ${r.quantity}`}
      onOpen={onOpen}
      selected={selected}
      onAdd={selecting ? undefined : onOpen}
      addLabel={`Accept ${r.quantity} × ${name}`}
    />
  );
}

function Requests() {
  const { data, error, loading, reload, setData } = useLoad(() => api.charity.requests({}));
  const [openId, setOpenId] = useQueryId("offer");
  const favorites = useFavorites();
  const [tag, setTag] = useState<CategoryId | "all">("all");
  const [favOnly, setFavOnly] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulk, setBulk] = useState<"selected" | "all" | null>(null);

  const items = useMemo(() => data?.items ?? [], [data]);
  const tags = useMemo(() => {
    const present = new Set(items.map((r) => categoryOf(r.item_name)));
    return [...CATEGORIES.map((c) => ({ id: c.id, label: c.label })), { id: "other" as CategoryId, label: "Other" }].filter((t) => present.has(t.id));
  }, [items]);
  const visible = items.filter((r) => (tag === "all" || categoryOf(r.item_name) === tag) && (!favOnly || favorites.isFavorite(r.store.id)));

  function remove(ids: number[]) {
    setData((d) => (d ? { ...d, items: d.items.filter((x) => !ids.includes(x.id)), total: Math.max(0, d.total - ids.length) } : d));
    setSelected((cur) => new Set([...cur].filter((id) => !ids.includes(id))));
  }

  function toggleSelecting() {
    setSelecting((on) => !on);
    setSelected(new Set());
  }

  function toggle(id: number) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const open = items.find((x) => x.id === openId) ?? null;
  const chosen = bulk === "all" ? visible : visible.filter((r) => selected.has(r.id));

  return (
    <CharityPage
      title="Requests"
    >
      {items.length > 0 && (
        <div className={styles.topBar}>
          <Button variant="secondary" size="sm" onClick={toggleSelecting}>
            {selecting ? "Done" : "Select"}
          </Button>
          {selecting && visible.length > 0 && (
            <div className={styles.barRight} role="region" aria-label="Selected offers">
              <p className={styles.barCount}>{selected.size} selected</p>
              <div className={styles.barActions}>
                <Button variant="ghost" size="sm" onClick={() => setSelected(new Set(visible.map((r) => r.id)))}>
                  Select all
                </Button>
                {selected.size > 0 ? (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
                      Clear
                    </Button>
                    <Button size="sm" onClick={() => setBulk("selected")}>
                      Accept selected
                    </Button>
                  </>
                ) : (
                  <Button size="sm" onClick={() => setBulk("all")}>
                    Accept all
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {items.length > 0 && (
        <>
          <div className="category-row" role="group" aria-label="Food types">
            <CategoryTile label="All" icon={<CategoryIcon id="all" />} active={tag === "all"} onClick={() => setTag("all")} />
            {tags.map((t) => (
              <CategoryTile key={t.id} label={t.label} icon={<CategoryIcon id={t.id} />} active={tag === t.id} onClick={() => setTag(t.id)} />
            ))}
          </div>
          <div className={styles.toolbar}>
            <button type="button" className={styles.favChip} aria-pressed={favOnly} onClick={() => setFavOnly((v) => !v)}>
              <Icon name="heart" size={18} />
              Favorites
            </button>
          </div>
        </>
      )}
      {error ? (
        <div className={styles.narrow}>
          <ErrorMessage message={error} onRetry={reload} />
        </div>
      ) : loading ? (
        <CardSkeleton />
      ) : !items.length ? (
        <div className={styles.narrow}>
          <EmptyState title="No offers right now">Stores post free food here. Check back soon.</EmptyState>
        </div>
      ) : !visible.length ? (
        <div className={styles.narrow}>
          <EmptyState
            title="No offers here"
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setTag("all");
                  setFavOnly(false);
                }}
              >
                Show all
              </Button>
            }
          >
            {favOnly ? "None of your favorite stores have offers in this type." : "Nothing in this type right now."}
          </EmptyState>
        </div>
      ) : (
        <ul className={`listing-grid ${styles.grid}`}>
          {visible.map((r) => (
            <li key={r.id} className={styles.gridItem}>
              <RequestCard
                r={r}
                selecting={selecting}
                selected={selecting && selected.has(r.id)}
                onOpen={() => (selecting ? toggle(r.id) : setOpenId(r.id))}
              />
              {selecting && (
                <span className={styles.checkbox} data-on={selected.has(r.id)} aria-hidden="true">
                  {selected.has(r.id) && <Icon name="check" size={18} />}
                </span>
              )}
              {favorites.isFavorite(r.store.id) && (
                <span className={styles.favMark} title="Favorite store">
                  <Icon name="heart" size={18} />
                  <span className="sr-only">Favorite store</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <OfferPanel
        request={open}
        openId={openId}
        onClose={() => setOpenId(null)}
        onAccepted={(id) => remove([id])}
        onDeclined={(id) => remove([id])}
      />
      <BulkPanel offers={chosen} open={bulk !== null} onClose={() => setBulk(null)} onAccepted={remove} />
    </CharityPage>
  );
}

export default function CharityRequests() {
  return (
    <Suspense>
      <Requests />
    </Suspense>
  );
}
