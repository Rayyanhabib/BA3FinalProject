"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Button, Drawer, EmptyState, ErrorMessage, Skeleton } from "@/components/ui";
import { useNotificationDrawer } from "@/components/NotificationDrawer";
import type { Notification, NotificationList } from "@/lib/types";
import styles from "./charity.module.css";

/** Right-side panel with recent notices, newest first. Opened by the bell in the top bar. */
export function NotificationPanel() {
  const { isOpen, hide } = useNotificationDrawer();
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState<NotificationList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    api.notifications
      .list({})
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      })
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isOpen, tick]);

  async function open(n: Notification) {
    if (!n.read) {
      setData((d) =>
        d
          ? { ...d, unread_count: Math.max(0, d.unread_count - 1), items: d.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }
          : d,
      );
      api.notifications.markRead(n.id).catch((e) => {
        setError(errorMessage(e));
        setTick((t) => t + 1);
      });
    }
    if (n.kind === "donation_offer") {
      hide();
      if (pathname === "/charity") window.dispatchEvent(new CustomEvent("charity:highlight", { detail: n.ref_id }));
      else router.push(`/charity#request-${n.ref_id}`);
    }
  }

  async function readAll() {
    try {
      await api.notifications.markAllRead();
      setData((d) => (d ? { ...d, unread_count: 0, items: d.items.map((x) => ({ ...x, read: true })) } : d));
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const items = [...(data?.items ?? [])].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <Drawer open={isOpen} onClose={hide} title="Notifications">
      <div data-role="charity">
        {error && <ErrorMessage message={error} onRetry={() => setTick((t) => t + 1)} />}
        {loading && !data ? (
          <Skeleton lines={3} height={56} />
        ) : !items.length ? (
          <EmptyState title="No notifications">New offers and pickup reminders show up here.</EmptyState>
        ) : (
          <>
            {(data?.unread_count ?? 0) > 0 && (
              <div className={styles.notifTop}>
                <Button variant="ghost" size="sm" onClick={readAll}>
                  Mark all read
                </Button>
              </div>
            )}
            <ul className={styles.notif}>
              {items.map((n) => (
                <li key={n.id}>
                  <button type="button" className={styles.notifBtn} onClick={() => open(n)}>
                    <span className={`${styles.dot} ${n.read ? styles.dotRead : ""}`} aria-hidden="true" />
                    <span>
                      <span style={{ fontWeight: n.read ? 400 : 700 }}>{n.body}</span>
                      <span className={styles.meta} style={{ display: "block" }}>
                        {n.read ? "" : "Unread · "}
                        {formatDate(n.created_at)}, {formatTime(n.created_at)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Drawer>
  );
}
