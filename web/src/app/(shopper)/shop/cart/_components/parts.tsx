"use client";

import { Button, useToast } from "@/components/ui";
import type { ShopOrder } from "@/lib/types";
import { photoFor } from "../_shared";
import s from "../shop.module.css";

/** Square food photo with a fixed size, so nothing jumps while it loads. */
export function Thumb({ name, seed = 0 }: { name: string; seed?: number }) {
  const p = photoFor(name, seed);
  return (
    <span className={s.thumb} style={{ background: p.color }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.src} alt="" loading="lazy" width={96} height={96} />
    </span>
  );
}

/** Big pickup code, readable at arm's length, with a Copy code button. */
export function PickupCode({ code, label = "Your pickup code" }: { code: string; label?: string }) {
  const toast = useToast();
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      toast.show("Code copied", { tone: "success" });
    } catch {
      toast.show("Could not copy. Select the code and copy it by hand.", { tone: "error" });
    }
  }
  return (
    <div className={s.code}>
      <p className={s.codeLabel}>{label}</p>
      <p className={s.codeValue} aria-label={`Pickup code ${code.split("").join(" ")}`}>
        {code}
      </p>
      <Button variant="secondary" size="sm" onClick={copy}>
        Copy code
      </Button>
    </div>
  );
}

const STEPS = ["Reserved", "Ready", "Picked up"];

/** Reserved, Ready, Picked up. Cancelled and no-show orders get a plain sentence instead. */
export function OrderTimeline({ status }: { status: ShopOrder["status"] }) {
  if (status === "cancelled" || status === "no_show") {
    return (
      <p className="muted" style={{ margin: 0 }}>
        {status === "cancelled" ? "This order was cancelled. The items went back on sale." : "This order was not picked up in time."}
      </p>
    );
  }
  const at = status === "picked_up" ? 2 : 0;
  return (
    <ol className={s.timeline} aria-label="Order progress">
      {STEPS.map((label, i) => {
        const state = i < at || (i === at && status === "picked_up") ? "done" : i === at ? "current" : "todo";
        return (
          <li key={label} className={s.tStep} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            {state === "done" && (
              <svg className={s.tCheck} viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8.5l3.2 3.2L13 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {label}
          </li>
        );
      })}
    </ol>
  );
}

export function itemsSummary(order: ShopOrder): string {
  return order.lines.map((l) => `${l.quantity} x ${l.item_name}`).join(", ");
}
