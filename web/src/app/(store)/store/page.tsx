"use client";

import { api } from "@/lib/api";
import { formatWindow } from "@/lib/format";
import { useSession } from "@/lib/session";
import { Button, Card, EmptyState, ErrorMessage, Price, StatusChip } from "@/components/ui";
import { StorePage } from "./_components/StoreNav";
import { useLoad } from "./_components/useLoad";
import styles from "./_components/store.module.css";

export default function StoreHome() {
  const { user } = useSession();
  const listings = useLoad(() => api.store.listings({ status: "active" }));
  const orders = useLoad(() => api.store.orders({ status: "reserved" }));
  const connected = user?.store_mode === "connected";

  return (
    <StorePage title="Today" intro="Your listings for tonight and the reservations waiting to be picked up. Demo data.">
      <div className={styles.stack}>
        <Card title="Today's listings" footer={<Button href="/store/new">New listing</Button>}>
          {listings.error ? (
            <ErrorMessage message={listings.error} onRetry={listings.reload} />
          ) : listings.loading ? (
            <p className="muted">Loading listings…</p>
          ) : !listings.data?.items.length ? (
            <EmptyState title="No listings yet today">List leftover items before closing so shoppers can reserve them.</EmptyState>
          ) : (
            <ul className={styles.rows}>
              {listings.data.items.map((l) => (
                <li key={l.id} className={styles.row}>
                  <div className={styles.rowMain}>
                    <p className={styles.rowTitle}>{l.item_name}</p>
                    <p className={styles.meta}>
                      {l.quantity} left, {l.reserved_units} reserved · Pickup {formatWindow(l.pickup_start, l.pickup_end)}
                    </p>
                  </div>
                  <Price price={l.price_vnd} regular={l.regular_price_vnd} />
                  <StatusChip status={l.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Reservations waiting for pickup" footer={<Button href="/store/orders" variant="secondary">Go to orders</Button>}>
          {orders.error ? (
            <ErrorMessage message={orders.error} onRetry={orders.reload} />
          ) : orders.loading ? (
            <p className="muted">Loading reservations…</p>
          ) : !orders.data?.items.length ? (
            <EmptyState title="Nothing waiting">Reservations show here until the shopper picks them up.</EmptyState>
          ) : (
            <ul className={styles.rows}>
              {orders.data.items.map((o) => (
                <li key={o.id} className={styles.row}>
                  <div className={styles.rowMain}>
                    <p className={styles.rowTitle}>{o.shopper_name}</p>
                    <p className={styles.meta}>
                      {o.lines.map((ln) => `${ln.quantity} × ${ln.item_name}`).join(", ")} · Pickup {formatWindow(o.pickup_start, o.pickup_end)}
                    </p>
                  </div>
                  <StatusChip status={o.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        {connected ? (
          <Card title="Connected mode is on">
            <p>Your sales data feeds the forecast and suggested listings. Open these when you want them:</p>
            <div className={styles.actions}>
              <Button href="/store/forecast" variant="secondary">Forecast</Button>
              <Button href="/store/suggestions" variant="secondary">Suggestions</Button>
              <Button href="/store/insights" variant="secondary">Insights</Button>
              <Button href="/store/upload" variant="secondary">Upload sales</Button>
            </div>
          </Card>
        ) : (
          <Card title="Upgrade to connected mode" footer={<Button href="/store/settings">See what changes</Button>}>
            <p>
              Share your sales data and get a forecast of how many items will be left over, plus suggested listings you approve with one tap.
              Manual mode keeps working as it does now. Forecasts are tested on public data only; accuracy for Vietnamese stores is not proven.
            </p>
          </Card>
        )}
      </div>
    </StorePage>
  );
}
