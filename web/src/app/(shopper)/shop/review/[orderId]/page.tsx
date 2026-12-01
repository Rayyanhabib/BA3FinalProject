"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, ErrorMessage } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { ShopStyles, loadOrder, submitReview } from "../../cart/_shared";

const MAX = 500;

export default function ReviewPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = Number(params.orderId);
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [ratingError, setRatingError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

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
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const canReview = order?.status === "picked_up" && order.can_review !== false && !order.reviewed;

  return (
    <>
      <ShopStyles />
      <h1>Leave a review</h1>
      {error && <ErrorMessage message={error} onRetry={order ? undefined : load} />}
      {!order && !error && <p role="status">Loading...</p>}

      {done && (
        <Card title="Thanks for your review">
          <p>Your review was saved. Reviews here are demo data.</p>
          <Button href="/shop/orders">Back to orders</Button>
        </Card>
      )}

      {order && !done && !canReview && (
        <Card title="Review not available">
          <p>
            {order.reviewed
              ? "You already reviewed this order."
              : "You can review an order after you pick it up."}
          </p>
          <Button href="/shop/orders">Back to orders</Button>
        </Card>
      )}

      {order && !done && canReview && (
        <form onSubmit={submit} noValidate>
          <p>
            How was your order from <strong>{order.store.name}</strong> on {formatDate(order.pickup_start)}?
          </p>
          <fieldset className="sh-stars" aria-describedby={ratingError ? "rating-error" : undefined}>
            <legend>Stars (1 is poor, 5 is great)</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={n <= rating ? "on" : ""}>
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
                <span aria-hidden="true">{n <= rating ? "★" : "☆"}</span>
                <span className="sr-only">{n} {n === 1 ? "star" : "stars"}</span>
              </label>
            ))}
          </fieldset>
          {ratingError && (
            <p id="rating-error" className="field-error" role="alert">
              Choose a star rating first.
            </p>
          )}
          <div className="field">
            <label htmlFor="comment">Comment (optional)</label>
            <textarea
              id="comment"
              className="sh-textarea"
              maxLength={MAX}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <div className="muted" style={{ fontSize: ".85rem" }}>
              {comment.length} / {MAX}
            </div>
          </div>
          <div className="sh-actions">
            <Button type="submit" disabled={busy}>
              {busy ? "Sending..." : "Send review"}
            </Button>
            <Button variant="secondary" href="/shop/orders">
              Cancel
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
