"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatWindow } from "@/lib/format";
import { useSession } from "@/lib/session";
import { Button, Card, EmptyState, ErrorMessage, Price, Skeleton, StatusChip } from "@/components/ui";
import { ItemPhoto } from "./_components/ItemPhoto";
import { photoFor } from "./_components/pickPhoto";
import { StorePage } from "./_components/StorePage";
import { useLoad } from "./_components/useLoad";
import styles from "./_components/store.module.css";

function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()));
  if (hour < 11) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function Stat({ href, value, label, loading }: { href: string; value: number | null; label: string; loading: boolean }) {
  return (
    <Link href={href} className={styles.stat}>
      <span className={styles.statNum}>{loading ? <Skeleton width={56} height={36} /> : (value ?? "–")}</span>
      <span className={styles.statLabel}>{label}</span>
    </Link>
  );
}

export default function StoreHome() {
  const { user } = useSession();
  const listings = useLoad(() => api.store.listings({ status: "active" }));
  const orders = useLoad(() => api.store.orders({ status: "reserved" }));
  const donations = useLoad(() => api.store.donations({}));
  const connected = user?.store_mode === "connected";
  const storeId = user?.store_id ?? null;

  // Leftovers to list come from the forecast, so only connected stores have this number.
  const [surplus, setSurplus] = useState<number | null>(null);
  const [surplusLoading, setSurplusLoading] = useState(false);
  useEffect(() => {
    if (!connected || storeId === null) return;
    let cancelled = false;
    setSurplusLoading(true);
    api.forecast
      .get(storeId)
      .then((f) => !cancelled && setSurplus(Math.round(f.items.reduce((n, i) => n + i.surplus_to_list, 0))))
      .catch(() => !cancelled && setSurplus(null))
      .finally(() => !cancelled && setSurplusLoading(false));
    return () => {
      cancelled = true;
    };
  }, [connected, storeId]);

  const active = listings.data?.items ?? [];
  const waiting = orders.data?.items ?? [];
  const offered = (donations.data?.items ?? []).filter((d) => d.status === "offered").length;
  const unitsOnSale = active.reduce((n, l) => n + l.quantity, 0);
  const name = user?.display_name ?? "";

  return (
    <StorePage title={name ? `${greeting()}, ${name}` : greeting()} subtitle="Here is your shop today.">
      <div className={`${styles.stats} stagger`}>
        <Stat href="/store/orders" value={orders.data ? waiting.length : null} label="Pickups waiting" loading={orders.loading} />
        <Stat href="/store/listings" value={listings.data ? active.length : null} label="Active listings" loading={listings.loading} />
        {connected ? (
          <Stat href="/store/suggestions" value={surplus} label="Leftovers to list" loading={surplusLoading} />
        ) : (
          <Stat href="/store/listings" value={listings.data ? unitsOnSale : null} label="Items still for sale" loading={listings.loading} />
        )}
        <Stat href="/store/donations" value={donations.data ? offered : null} label="Donations offered" loading={donations.loading} />
      </div>

      <div className={`${styles.bigActions} stagger`}>
        <Button href="/store/new" className={styles.bigBtn}>List leftovers</Button>
        <Button href="/store/orders" variant="secondary" className={styles.bigBtn}>Enter pickup code</Button>
        <Button href="/store/donations" variant="secondary" className={styles.bigBtn}>Offer a donation</Button>
      </div>

      <div className={styles.sectionHead}>
        <h2>Pickups waiting</h2>
        <Link href="/store/orders" className={styles.link}>See all</Link>
      </div>
      {orders.error ? (
        <ErrorMessage message={orders.error} onRetry={orders.reload} />
      ) : orders.loading ? (
        <Skeleton height={64} radius={16} />
      ) : !waiting.length ? (
        <EmptyState title="Nothing waiting">Reservations show here until the shopper picks them up.</EmptyState>
      ) : (
        <div className="stack-list stagger" style={{ display: "grid", gap: "var(--sp-2)" }}>
          {waiting.slice(0, 3).map((o) => (
            <div key={o.id} className={styles.pickup}>
              <div className={styles.pickupMain}>
                <p className={styles.pickupName}>{o.shopper_name}</p>
                <p className={styles.meta}>
                  {o.lines.map((l) => `${l.quantity} × ${l.item_name}`).join(", ")} · {formatWindow(o.pickup_start, o.pickup_end)}
                </p>
              </div>
              <StatusChip status={o.status} />
            </div>
          ))}
        </div>
      )}

      <div className={styles.sectionHead}>
        <h2>On sale today</h2>
        <Link href="/store/listings" className={styles.link}>See all</Link>
      </div>
      {listings.error ? (
        <ErrorMessage message={listings.error} onRetry={listings.reload} />
      ) : listings.loading ? (
        <Skeleton height={112} radius={24} />
      ) : !active.length ? (
        <EmptyState title="No listings yet today" action={<Button href="/store/new">List leftovers</Button>}>
          List leftover items before closing so shoppers can reserve them.
        </EmptyState>
      ) : (
        <ul className={`${styles.cards} stagger`}>
          {active.slice(0, 3).map((l) => (
            <li key={l.id} className={styles.listing}>
              <div className={styles.thumb}>
                <ItemPhoto image={photoFor(l.item_name, "other", l.item_id)} />
              </div>
              <div className={styles.listingBody}>
                <p className={styles.listingTitle}>{l.item_name}</p>
                <Price price={l.price_vnd} regular={l.regular_price_vnd} />
                <p className={styles.meta}>
                  {l.quantity} left, {l.reserved_units} reserved · Pickup {formatWindow(l.pickup_start, l.pickup_end)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div style={{ marginTop: "var(--sp-6)" }}>
        {connected ? (
          <Card tone="soft" title="Connected mode is on">
            <p>Your sales data feeds the forecast and suggested listings.</p>
            <div className={styles.actions}>
              <Button href="/store/forecast" variant="secondary" size="sm">Forecast</Button>
              <Button href="/store/suggestions" variant="secondary" size="sm">Suggestions</Button>
              <Button href="/store/insights" variant="secondary" size="sm">Insights</Button>
              <Button href="/store/upload" variant="secondary" size="sm">Upload sales</Button>
            </div>
          </Card>
        ) : (
          <Card tone="soft" title="Want a forecast of your leftovers?" footer={<Button href="/store/settings">See what changes</Button>}>
            <p>
              Connected mode uses your sales data to forecast what will be left over and suggests listings you approve with one tap.
              Manual mode keeps working as it does now. Forecasts are tested on public data only, and accuracy for Vietnamese stores is not proven.
            </p>
          </Card>
        )}
      </div>
    </StorePage>
  );
}
