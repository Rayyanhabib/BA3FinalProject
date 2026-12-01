"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, ErrorMessage, Skeleton } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { Thumb, itemsSummary } from "../cart/_components/parts";
import { loadOrder, submitReview } from "../cart/_shared";
import s from "../cart/shop.module.css";

const MAX = 500;
const WORDS = ["", "Not great", "Could be better", "Good", "Really good", "Loved it"];

/** The review form. Used in a drawer on the orders page and on the full review page. */
export function ReviewForm({ orderId, onDone }: { orderId: number; onDone: () => void }) {
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [ratingError, setRatingError] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    loadOrder(orderId).then(setOrder).catch((e) => setError(errorMessage(e)));
  }, [orderId]);
  useEffect(load, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      setRatingError(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await submitReview(orderId, rating, comment);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const canReview = order?.status === "picked_up" && order.can_review !== false && !order.reviewed;

  return (
    <>
      {error && <ErrorMessage message={error} onRetry={order ? undefined : load} />}
      {!order && !error && (
        <div className={s.stack} role="status" aria-label="Loading">
          <Skeleton height={104} radius={22} />
          <Skeleton height={72} radius={22} />
        </div>
      )}

      {order && !canReview && (
        <Card title="Review not available">
          <p>{order.reviewed ? "You already reviewed this order." : "You can review an order after you pick it up."}</p>
          <Button href="/shop/orders">Back to orders</Button>
        </Card>
      )}

      {order && canReview && (
        <form onSubmit={submit} noValidate className={`${s.stack}`}>
          <Card as="div">
            <div className={s.storeHead}>
              <Thumb name={order.lines[0]?.item_name ?? order.store.name} seed={order.store.id} />
              <div>
                <h2>{order.store.name}</h2>
                <p>
                  {formatDate(order.pickup_start)}. {itemsSummary(order)}
                </p>
              </div>
            </div>
          </Card>

          <div>
            <fieldset className={s.stars} aria-describedby={ratingError ? "rating-error" : undefined}>
              <legend className="sr-only">Stars (1 is poor, 5 is great)</legend>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className={`${s.star}${n <= rating ? ` ${s.on}` : ""}`}>
                  <input
                    type="radio"
                    name="rating"
                    value={n}
                    checked={rating === n}
                    onChange={() => {
                      setRating(n);
                      setRatingError(false);
                    }}
                  />
                  <span className={s.glyph} aria-hidden="true">
                    ★
                  </span>
                  <span className="sr-only">
                    {n} {n === 1 ? "star" : "stars"}
                  </span>
                </label>
              ))}
            </fieldset>
            <p className={s.starWord} aria-live="polite">
              {WORDS[rating]}
            </p>
            {ratingError && (
              <p id="rating-error" className="field-error center" role="alert">
                Tap a star to rate your order.
              </p>
            )}
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="comment">Add a note (optional)</label>
            <textarea
              id="comment"
              className={s.textarea}
              maxLength={MAX}
              placeholder="What did you like?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <div className={s.count}>
              {comment.length} / {MAX}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center" }}>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending..." : "Send review"}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
