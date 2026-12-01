"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, ErrorMessage, PageHeader, Skeleton, SuccessCheck } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { ShopOrder } from "@/lib/types";
import { Thumb, itemsSummary } from "../../cart/_components/parts";
import { loadOrder, submitReview } from "../../cart/_shared";
import s from "../../cart/shop.module.css";

const MAX = 500;
const WORDS = ["", "Not great", "Could be better", "It was good", "Really good", "Loved it!"];

export default function ReviewPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = Number(params.orderId);
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [popped, setPopped] = useState(0);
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
      {!done && <PageHeader title="Leave a review" subtitle="It takes five seconds." backHref="/shop/orders" />}
      {error && <ErrorMessage message={error} onRetry={order ? undefined : load} />}
      {!order && !error && (
        <div className={s.stack} role="status" aria-label="Loading">
          <Skeleton height={104} radius={24} />
          <Skeleton height={72} radius={24} />
        </div>
      )}

      {done && (
        <div className={s.success} role="status">
          <SuccessCheck size={80} />
          <h1>Thank you!</h1>
          <p>Your review is saved. It helps the next shopper, and the store.</p>
          <div style={{ marginTop: "var(--sp-4)" }}>
            <Button href="/shop/orders">Back to orders</Button>
          </div>
        </div>
      )}

      {order && !done && !canReview && (
        <Card title="Review not available">
          <p>{order.reviewed ? "You already reviewed this order." : "You can review an order after you pick it up."}</p>
          <Button href="/shop/orders">Back to orders</Button>
        </Card>
      )}

      {order && !done && canReview && (
        <form onSubmit={submit} noValidate className={`${s.stack} stagger`}>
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
                <label key={n} className={`${s.star}${n <= rating ? ` ${s.on}` : ""}${popped === n ? ` ${s.pop}` : ""}`}>
                  <input
                    type="radio"
                    name="rating"
                    value={n}
                    checked={rating === n}
                    onChange={() => {
                      setRating(n);
                      setPopped(0);
                      requestAnimationFrame(() => setPopped(n));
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

          <Button type="submit" block disabled={busy}>
            {busy ? "Sending..." : "Send review"}
          </Button>
        </form>
      )}
    </>
  );
}
