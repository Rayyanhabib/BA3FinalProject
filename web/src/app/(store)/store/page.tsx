"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatWindow } from "@/lib/format";
import { useSession } from "@/lib/session";
import { Button, Card, EmptyState, ErrorMessage, Skeleton } from "@/components/ui";
import { StoreListingCard } from "./_components/StoreListingCard";
import { StorePage } from "./_components/StorePage";
import { useLoad } from "./_components/useLoad";
import styles from "./_components/store.module.css";

// Stores are in Indiana, so the greeting follows Eastern time.
function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "2-digit", hourCycle: "h23", timeZone: "America/Indiana/Indianapolis" }).format(new Date()));
  if (hour < 11) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function Stat({ href, value, label, loading }: { href: string; value: number | null; label: string; loading: boolean }) {
  return (
    <Link href={href} className={styles.stat}>
      <span className={styles.statNum}>{loading ? <Skeleton width={56} height={32} /> : (value ?? "–")}</span>
      <span className={styles.statLabel}>{label}</span>
    </Link>
  );
}

export default function StoreHome() {
  const { user } = useSession();
  const router = useRouter();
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
  const unitsOnSale = active.reduce((n, l) => n + l.quantity, 0);
  const offered = (donations.data?.items ?? []).filter((d) => d.status === "offered").length;
  const name = user?.display_name ?? "";

  return (
    <StorePage title={name ? `${greeting()}, ${name}` : greeting()} actions={<Button href="/store/new" size="sm">List leftovers</Button>}>
      <div className={styles.stats}>
        <Stat href="/store/orders" value={orders.data ? waiting.length : null} label="Pickups waiting" loading={orders.loading} />
        <Stat href="/store/listings" value={listings.data ? active.length : null} label="Active listings" loading={listings.loading} />
        {connected ? (
          <Stat href="/store/suggestions" value={surplus} label="Leftovers to list" loading={surplusLoading} />
        ) : (
          <Stat href="/store/listings" value={listings.data ? unitsOnSale : null} label="Items for sale" loading={listings.loading} />
        )}
        <Stat href="/store/donations" value={donations.data ? offered : null} label="Donations offered" loading={donations.loading} />
      </div>

      <div className={styles.home}>
        <div>
          <div className={styles.sectionHead}>
            <h2>Pickups waiting</h2>
            <Link href="/store/orders" className={styles.link}>See all</Link>
          </div>
          {orders.error ? (
            <ErrorMessage message={orders.error} onRetry={orders.reload} />
          ) : orders.loading ? (
            <Skeleton height={72} radius={22} />
          ) : !waiting.length ? (
            <EmptyState title="Nothing waiting" />
          ) : (
            <ul className={`${styles.rows} ${styles.rowsOne}`}>
              {waiting.slice(0, 4).map((o) => (
                <li key={o.id} className={styles.row} role="button" tabIndex={0} onClick={() => router.push(`/store/orders?order=${o.id}`)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), router.push(`/store/orders?order=${o.id}`))}>
                  <div className={styles.rowMain}>
                    <p className={styles.rowName}>{o.shopper_name}</p>
                    <p className={styles.meta}>
                      {o.lines.map((l) => `${l.quantity} × ${l.item_name}`).join(", ")} · {formatWindow(o.pickup_start, o.pickup_end)}
                    </p>
                    <span className={styles.code}><span className={styles.codeText}>{o.pickup_code}</span></span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {!connected && (
            <div style={{ marginTop: "var(--sp-6)" }}>
              <Card tone="soft" title="Forecast your leftovers" footer={<Button variant="secondary" href="/store/settings">See how</Button>}>
                <p>Share your sales to see what is likely to be left over.</p>
              </Card>
            </div>
          )}
        </div>

        <div>
          <div className={styles.sectionHead}>
            <h2>On sale today</h2>
            <Link href="/store/listings" className={styles.link}>See all</Link>
          </div>
          {listings.error ? (
            <ErrorMessage message={listings.error} onRetry={listings.reload} />
          ) : listings.loading ? (
            <Skeleton height={240} radius={22} />
          ) : !active.length ? (
            <EmptyState title="No listings yet today" />
          ) : (
            <div className={styles.grid}>
              {active.slice(0, 6).map((l) => (
                <StoreListingCard key={l.id} listing={l} onOpen={() => router.push(`/store/listings?listing=${l.id}`)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </StorePage>
  );
}
