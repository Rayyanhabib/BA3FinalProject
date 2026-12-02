import { ListingCard } from "@/components/ui";
import { formatMoney, formatTime } from "@/lib/format";
import { altFor } from "@/lib/images";
import type { StoreListing } from "@/lib/types";
import { photoFor } from "./pickPhoto";

/** The shared listing card, filled from a store listing. Pickup time sits in the shop slot. */
export function StoreListingCard({ listing: l, onOpen }: { listing: StoreListing; onOpen?: () => void }) {
  const photo = photoFor(l.item_name, "other", l.item_id);
  const discounted = l.regular_price_vnd > l.price_vnd;
  return (
    <ListingCard
      photo={photo.path}
      photoAlt={altFor(photo)}
      name={l.item_name}
      shop={`Until ${formatTime(l.pickup_end)}`}
      warning={l.status === "active" && l.quantity <= 3 ? `Only ${l.quantity} left` : undefined}
      meta={l.status === "paused" ? "Paused" : l.reserved_units > 0 ? `${l.quantity} left · ${l.reserved_units} reserved` : `${l.quantity} left`}
      onOpen={onOpen}
      price={formatMoney(l.price_vnd)}
      comparePrice={discounted ? formatMoney(l.regular_price_vnd) : undefined}
      discountLabel={discounted ? `-${Math.round((1 - l.price_vnd / l.regular_price_vnd) * 100)}%` : undefined}
    />
  );
}
