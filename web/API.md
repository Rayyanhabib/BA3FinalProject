# Web app API contract

This file is the single source of truth for the backend (FastAPI) and the frontend (Next.js). Change it only through issue #4. Its sample responses use fictional stores, people, items, sales, listings, orders, reviews and donations. Payment and the register feed are prototypes.

Launch market: Indiana, United States (USD, English, Eastern time). Sample stores, people, charities, prices and numbers are fictional, and nothing here has been measured for Indiana.

Database: `web/db/schema.sql`.

## 1. Conventions

- **Base path.** The browser calls `/api/...` on the frontend origin. The frontend rewrites `/api/*` to the backend, so the session cookie is same-origin. Paths below are written without the `/api` prefix.
- **Format.** JSON in and out, `snake_case` keys, UTF-8. Timestamps are ISO 8601 with offset (`2026-12-02T17:30:00-05:00`), dates are `YYYY-MM-DD`. Times shown to users are Eastern time (America/Indiana/Indianapolis; UTC-5 in winter, UTC-4 in summer).
- **Currency.** Listings, stores, carts and orders may carry an optional `currency` (`USD` or `VND`) and `region` (region id). When `currency` is absent it is `USD`. Amounts are always whole minor units: US cents for `USD`, whole dong for `VND` (so `45000` with `VND` is 45,000 dong). Ho Chi Minh City is an expansion preview.
- **Money.** US dollars stored as whole cents (integers), so `350` means `$3.50`. The `_vnd` suffix on field names is a legacy name that is kept so the contract does not change; every value is in US cents. `discount_pct` is `round((1 - price_vnd / regular_price_vnd) * 100)`.
- **Session.** `POST /auth/login` and `POST /auth/signup` set an HTTP-only, signed cookie named `session`. Every endpoint except those marked *public* needs it.
- **Roles.** `shopper`, `store`, `charity`. A call with the wrong role returns 403. A user can only read or change their own records; another user's record returns 404.
- **Lists.** `GET` lists accept `limit` (default 20, max 100) and `offset`. They return `{ "items": [...], "total": 42 }`.
- **Idempotency.** Marked where it applies.

### Errors (one format everywhere)
```json
{ "error": { "code": "validation_error", "message": "Price must be lower than the regular price.", "fields": { "price_vnd": "too_high" } } }
```
`fields` is optional. `message` is plain language that the frontend can show.

| HTTP | `code` | When |
|---|---|---|
| 401 | `unauthenticated` | no or invalid session, bad feed key |
| 403 | `forbidden` | wrong role, or store is in the wrong mode |
| 404 | `not_found` | missing, or belongs to someone else |
| 409 | `conflict` | duplicate name, already reviewed, already accepted |
| 409 | `sold_out` | listing has too few units left (`fields.listing_id`) |
| 409 | `expired` | listing or offer is past its pickup window |
| 422 | `validation_error` | bad input |
| 429 | `rate_limited` | too many requests |

### Status values
| Object | Values |
|---|---|
| store `mode` | `manual`, `connected` (upgrade only, no downgrade) |
| listing `status` | `active`, `sold_out`, `expired`, `cancelled` |
| order `status` | `reserved`, `picked_up`, `no_show`, `cancelled` |
| donation `status` | `offered`, `accepted`, `picked_up`, `expired`, `cancelled` |
| suggestion `status` | `open`, `approved`, `edited`, `skipped` |
| sales `source` | `seed`, `feed`, `upload` |
| order `payment` | always `demo_paid` (no payment data is collected or stored) |

### Pickup code
Six characters from `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (no 0, O, 1, I, L), random, unique per store. Example: `K7M2QX`.

### Delivery
Not built. Fields that may later carry delivery are absent. The frontend shows "Delivery: coming soon" for shoppers and "Delivery: roadmap" for charities.

---

## 2. Health

### `GET /health` *(public)*
```json
{ "status": "ok", "model": "surplusiq_v1", "model_loaded": true, "db": "ok", "time": "2026-12-02T09:00:00-05:00" }
```
`db` is `ok`, `error` or `not_configured`. If the model did not load, `status` is `degraded` and `model_error` says why.

## 3. Auth

### `POST /auth/signup` *(public)*
Creates an account and signs in. No email or phone is collected.
```json
// shopper
{ "role": "shopper", "display_name": "Avery Collins", "passcode": "demo1234" }
// store (starts in manual mode)
{ "role": "store", "display_name": "Dana Whitfield", "passcode": "demo1234",
  "store": { "name": "Maple Street Bakery", "district": "Greencastle", "category": "bakery", "closing_time": "19:00" } }
// charity
{ "role": "charity", "display_name": "Heartland Pantry team", "passcode": "demo1234",
  "charity": { "name": "Heartland Pantry Network", "district": "Indianapolis", "needs": "bread, cooked meals" } }
```
Response `201`:
```json
{ "user": { "id": 12, "role": "store", "display_name": "Dana Whitfield", "store_id": 4, "store_mode": "manual", "charity_id": null } }
```
Errors: 409 `conflict` (name taken in that role), 422 (passcode shorter than 6 characters, missing fields).

### `POST /auth/login` *(public)*
```json
{ "role": "store", "display_name": "Dana Whitfield", "passcode": "demo1234" }
```
Response `200`: same body as `GET /auth/me`. Errors: 401 `unauthenticated` (wrong name or passcode, one message for both).

### `POST /auth/logout`
`204`, clears the cookie.

### `GET /auth/me`
```json
{ "user": { "id": 12, "role": "store", "display_name": "Dana Whitfield", "store_id": 4, "store_mode": "connected", "charity_id": null } }
```

## 4. Store (role: store)

### `GET /store/items` / `POST /store/items` / `PATCH /store/items/{id}`
```json
// POST
{ "name": "Butter croissant", "category": "bread", "regular_price_vnd": 350 }
// response 201 and list item
{ "id": 31, "name": "Butter croissant", "category": "bread", "regular_price_vnd": 350, "active": true }
```
`PATCH` accepts any of `name`, `category`, `regular_price_vnd`, `active`.

### `GET /store/listings`
Query: `status`. Response item (see also shopper listing):
```json
{ "id": 88, "item_id": 31, "item_name": "Butter croissant", "quantity": 6, "regular_price_vnd": 350, "price_vnd": 175,
  "discount_pct": 50, "pickup_start": "2026-12-02T17:30:00-05:00", "pickup_end": "2026-12-02T19:00:00-05:00",
  "status": "active", "from_suggestion": false, "reserved_units": 2 }
```
Expired listings are marked `expired` when read.

### `POST /store/listings`
```json
{ "item_id": 31, "quantity": 6, "price_vnd": 175, "pickup_start": "2026-12-02T17:30:00-05:00", "pickup_end": "2026-12-02T19:00:00-05:00" }
```
Rules: `price_vnd` below the item's regular price; `quantity` 1 to 200; `pickup_end` after `pickup_start`, in the future, and not after the store's closing time that day. Response `201`: the listing object above. Errors: 422.

### `PATCH /store/listings/{id}`
Body: any of `quantity` (not below units already reserved), `price_vnd`, `pickup_end`, `status: "cancelled"`. Response: the listing.

### `DELETE /store/listings/{id}`
`204`. Only while no order exists for it; otherwise 409 `conflict` (cancel it instead).

### `POST /store/mode`
Upgrades manual to connected. Body: `{ "mode": "connected" }`. Response `200`:
```json
{ "store_mode": "connected", "feed_key": "fk_9d2c...", "note": "Shown once. Only a hash is stored." }
```
Calling it again on a connected store returns 409 `conflict` and never shows the key again. Downgrade is not offered.

### `GET /store/orders`
Query: `status`. Response item:
```json
{ "id": 501, "pickup_code": "K7M2QX", "status": "reserved", "shopper_name": "Avery Collins", "total_vnd": 350,
  "pickup_start": "2026-12-02T17:30:00-05:00", "pickup_end": "2026-12-02T19:00:00-05:00",
  "lines": [ { "item_name": "Butter croissant", "quantity": 2, "unit_price_vnd": 175 } ] }
```

### `POST /store/orders/{id}/pickup`
```json
{ "pickup_code": "K7M2QX" }
```
Response `200`: the order with `status: "picked_up"`. Errors: 422 wrong code, 409 not `reserved`.

### `POST /store/donations`
Offers unsold items to charities and notifies them.
```json
{ "item_id": 31, "quantity": 4, "offer_start": "2026-12-02T19:00:00-05:00", "offer_end": "2026-12-02T20:30:00-05:00" }
```
Response `201`:
```json
{ "id": 70, "item_id": 31, "item_name": "Butter croissant", "quantity": 4, "status": "offered", "charity_name": null,
  "offer_start": "2026-12-02T19:00:00-05:00", "offer_end": "2026-12-02T20:30:00-05:00", "pickup_at": null }
```

### `GET /store/donations`
Own donations, newest first, same object as above.

### `POST /store/donations/{id}/cancel`
Only while `offered`. Response: the donation with `status: "cancelled"`.

## 5. Forecast (role: store, connected mode)

A manual-mode store gets 403 with `message: "Upgrade to connected mode to see forecasts."`. The path `store_id` must be the caller's own store.

### `GET /forecast/{store_id}`
Query: `date` (default: the day after the last sale; must be 1 to 7 days after the last sale, otherwise 422), `service` (0.5 to 0.99, default 0.8).
Field names come from `surplusiq.recommend.forecast`; the backend adds `item_id` and `item_name` (the model's `item` column). `surplus_to_list` is the whole units expected to be left over.
```json
{
  "store_id": 4, "date": "2026-12-02", "service": 0.8, "history_days": 150, "last_sale_date": "2026-12-01",
  "data_label": "synthetic",
  "items": [
    { "item_id": 31, "item_name": "Butter croissant", "forecast_median": 38, "low_10": 29, "high_90": 49,
      "recommended_make": 45, "expected_leftover": 6, "chance_sell_out": 0.18,
      "habit_make": 49, "habit_expected_leftover": 11.2, "habit_chance_sell_out": 0.05,
      "surplus_to_list": 6, "history_days": 26, "confidence": "high" }
  ]
}
```
`confidence` is `high` (21 or more days of recent sales), `medium` (10 to 20), `low` (under 10) or `cold start` (too little history; a simple fallback is used). `habit_*` is the assumed habit: the same weekday last week x 1.15. Errors: 422 `validation_error` with `message` "At least 14 days of sales are needed." when history is too short.

### `GET /forecast/{store_id}/backtest`
Walk-forward replay of the last 28 days (`recommend.walk_forward` and `recommend.summarize`): for each day only earlier data is used, the plan is compared with what sold. Days when the item sold out are skipped, because true demand is unknown.
```json
{
  "store_id": 4, "days": 28, "service": 0.8, "data_label": "synthetic", "usable_rows": 152,
  "model": { "waste_pct": 9.4, "missed_pct": 6.1 },
  "assumed_habit": { "waste_pct": 17.8, "missed_pct": 5.9 },
  "waste_note": "Waste figures are simulated against an assumed habit (last week x 1.15). Public data has no production records.",
  "daily": [ { "date": "2026-11-04", "actual_sales": 40, "model_make": 43, "habit_make": 46 } ]
}
```
`waste_pct` is units made but not sold, as a percent of units sold; `missed_pct` is units demanded but not made. Both come from `summarize`. The panel shows them as simulated, never as measured production records.

### `GET /forecast/results`
Benchmark numbers for the results panel (static, from `results/benchmark_report_final.md`, "quick" profile). Any signed-in role. Register this route before `/forecast/{store_id}` so `results` is not read as a store id.
```json
{
  "profile": "quick",
  "datasets": [
    { "name": "FreshRetailNet-50K", "market": "China", "unit": "normalized units", "mae_change_pct": -21.7 },
    { "name": "Favorita", "market": "Ecuador", "unit": "units", "mae_change_pct": -25.9 },
    { "name": "Dominick's", "market": "Chicago, United States", "unit": "US dollars", "mae_change_pct": -38.8 }
  ],
  "baseline": "same day last week",
  "notes": [
    "Each dataset was trained and tested separately. No transfer test was run.",
    "Waste figures are simulated against an assumed habit (last week x 1.15)."
  ]
}
```

## 6. Sales feed (role: store, connected mode, except `/feed/sales`)

### `POST /feed/sales`
Authenticated by the store's feed key, not the cookie: header `X-Feed-Key: fk_...`. A prototype register (or any system) calls it.
Optional header `Idempotency-Key`: the same key sent twice is counted once.
```json
{ "sales": [ { "item": "Butter croissant", "units": 2, "sold_at": "2026-12-02T10:12:00-05:00" } ] }
```
Response `200`:
```json
{ "accepted": 1, "duplicate": false, "last_sale_at": "2026-12-02T10:12:00-05:00" }
```
Rules: up to 500 lines per request; `item` matches a catalogue name exactly (case-insensitive); units 1 to 1000. Unknown item: 422 with `fields.item`. Bad key or manual-mode store: 401. Units are added to that day's total (`source = feed`).

### `POST /feed/upload`
`multipart/form-data`, field `file` (CSV, up to 200,000 rows). Runs `surplusiq.data.standardize_upload`.
Response `200`:
```json
{ "rows_loaded": 1260, "items": 6, "days": 210, "notes": ["Renamed column 'qty' to 'units_sold'."], "last_sale_date": "2026-12-01" }
```
Error 422 carries the plain-English `UploadError` message.

### `GET /feed/template`
`text/csv` template (`date,item,units_sold,made,sold_out,discount,event,price`).

### `GET /feed/status`
```json
{ "last_sale_at": "2026-12-02T10:12:00-05:00", "sales_today": 17, "source": "feed" }
```

## 7. Suggested listings (role: store, connected mode)

A suggestion is built from the forecast (`surplus_to_list`). The discount rule is defined in issue #13 and written here once it is decided.

### `GET /suggestions`
Query: `date` (default today).
```json
{ "items": [
  { "id": 9001, "item_id": 31, "item_name": "Butter croissant", "for_date": "2026-12-02", "quantity": 6,
    "regular_price_vnd": 350, "price_vnd": 175, "discount_pct": 50,
    "pickup_start": "2026-12-02T17:30:00-05:00", "pickup_end": "2026-12-02T19:00:00-05:00",
    "reason": "About 6 are expected to be left over at closing.", "status": "open" } ],
  "total": 1 }
```

### `POST /suggestions/{id}/approve`
Body is optional; any field sent overrides the suggestion (status becomes `edited`).
```json
{ "quantity": 5, "price_vnd": 200, "pickup_end": "2026-12-02T18:45:00-05:00" }
```
Response `201`: the new listing (`from_suggestion: true`) plus `suggestion_status`. Approving twice: 409 `conflict`.

### `POST /suggestions/{id}/skip`
Response `200`: `{ "id": 9001, "status": "skipped" }`.

### `GET /suggestions/stats`
```json
{ "last_28_days": { "suggested": 84, "approved": 41, "edited": 19, "skipped": 24 } }
```

## 8. Shopper (role: shopper)

### `GET /shop/listings`
Query: `region` (optional region id such as `greencastle`, `indianapolis`, `bloomington`, `west-lafayette`, `fort-wayne` or `ho-chi-minh-city`; omitted means all), `q` (search item or store name), `category`, `store_id`, `sort` (`newest` | `discount`), `limit`, `offset`. Only `active` listings with pickup end in the future.
```json
{ "items": [
  { "id": 88, "item_name": "Butter croissant", "category": "bread", "image": "bread",
    "store": { "id": 4, "name": "Maple Street Bakery", "district": "Greencastle", "rating_avg": 4.6, "rating_count": 12 },
    "regular_price_vnd": 350, "price_vnd": 175, "discount_pct": 50, "quantity": 6,
    "pickup_start": "2026-12-02T17:30:00-05:00", "pickup_end": "2026-12-02T19:00:00-05:00" } ],
  "total": 1 }
```
`image` is a key for our own illustration set (not a URL).

### `GET /shop/listings/{id}`
The same object, plus `"in_cart": 0`.

### `GET /shop/categories`
```json
{ "items": [ { "key": "bread", "label": "Bread and pastry", "count": 14 } ] }
```

### `GET /shop/stores` / `GET /shop/stores/{id}`
Query for the list: `region` (optional, same ids as listings), `q`, `favorites`, `sort`. `region` and `currency` are optional in responses.
```json
{ "id": 4, "name": "Maple Street Bakery", "district": "Greencastle", "category": "bakery", "closing_time": "19:00",
  "rating_avg": 4.6, "rating_count": 12, "is_favorite": true, "active_listings": 3, "is_demo": true,
  "region": "greencastle", "currency": "USD" }
```
List query: `q`, `favorites=true`, `sort` (`rating` | `name`).

### Favorites
- `GET /shop/favorites`: list of store objects.
- `PUT /shop/favorites/{store_id}`: `204`, idempotent.
- `DELETE /shop/favorites/{store_id}`: `204`.

### Cart
- `GET /shop/cart`
```json
{ "lines": [ { "listing_id": 88, "item_name": "Butter croissant", "store_id": 4, "store_name": "Maple Street Bakery",
               "quantity": 2, "price_vnd": 175, "line_total_vnd": 350, "available": true, "pickup_end": "2026-12-02T19:00:00-05:00" } ],
  "total_vnd": 350 }
```
- `PUT /shop/cart/{listing_id}` body `{ "quantity": 2 }` (0 removes). Quantity above stock: 409 `sold_out`.
- `DELETE /shop/cart/{listing_id}`: `204`.

### `POST /shop/checkout`
Payments are not live yet. No card or wallet data is accepted. Atomic: all lines succeed or none; stock is decremented in one `UPDATE ... WHERE quantity >= n` per line. Creates one order per store.
```json
{ "payment": "demo_paid", "pickup_time_by_store": { "4": "2026-12-02T17:30:00-05:00" } }
```
`pickup_time_by_store` is optional and must be inside each listing's window.
Response `201`:
```json
{ "orders": [ { "id": 501, "store": { "id": 4, "name": "Maple Street Bakery" }, "pickup_code": "K7M2QX", "status": "reserved",
                "total_vnd": 350, "pickup_start": "2026-12-02T17:30:00-05:00", "pickup_end": "2026-12-02T19:00:00-05:00",
                "lines": [ { "item_name": "Butter croissant", "quantity": 2, "unit_price_vnd": 175 } ] } ],
  "payment_note": "Payments are not live yet. No money was charged." }
```
Errors: 409 `sold_out` or `expired` with `fields.listing_id` and the item name in `message`; the cart keeps the other lines.

### Orders
- `GET /shop/orders`: query `status`; list of the order object above, newest first, with `"can_review": true|false` and `"reviewed": true|false`.
- `GET /shop/orders/{id}`
- `POST /shop/orders/{id}/cancel`: only while `reserved`; returns stock to the listings. Response: the order with `status: "cancelled"`.

## 9. Reviews

### `POST /reviews` (role: shopper)
```json
{ "order_id": 501, "rating": 5, "comment": "Still warm, good price." }
```
Only the shopper who owns the order, only when it is `picked_up`, once per order. `comment` up to 500 characters. Response `201`:
```json
{ "id": 21, "order_id": 501, "store_id": 4, "rating": 5, "comment": "Still warm, good price.", "created_at": "2026-12-02T19:10:00-05:00" }
```
Errors: 409 `conflict` (already reviewed or not picked up), 422.

### `GET /reviews?store_id=4`
Any signed-in role.
```json
{ "items": [ { "id": 21, "rating": 5, "comment": "Still warm, good price.", "author": "Sam Rivera", "created_at": "2026-12-02T19:10:00-05:00" } ],
  "total": 12, "rating_avg": 4.6 }
```

## 10. Charity (role: charity)

### `GET /charity/requests`
Open offers not yet declined by this charity, pickup window still ahead.
```json
{ "items": [ { "id": 70, "store": { "id": 4, "name": "Maple Street Bakery", "district": "Greencastle" },
               "item_name": "Butter croissant", "quantity": 4, "offer_start": "2026-12-02T19:00:00-05:00",
               "offer_end": "2026-12-02T20:30:00-05:00", "status": "offered" } ], "total": 1 }
```

### `POST /charity/requests/{id}/accept`
```json
{ "pickup_at": "2026-12-02T19:30:00-05:00" }
```
`pickup_at` must be inside the offered window. The first charity to accept wins; a second gets 409 `conflict` ("Another charity already accepted this offer."). Notifies the store. Response `200`: the donation with `status: "accepted"`, `charity_name` and `pickup_at`.

### `POST /charity/requests/{id}/decline`
`204`. Only hides it for this charity.

### `POST /charity/donations/{id}/picked-up`
Only the accepting charity. Response: the donation with `status: "picked_up"`. Notifies the store.

### `GET /charity/accepted` / `GET /charity/history`
Accepted (not yet picked up, in pickup order) / picked up or expired. Same donation object.

## 11. Notifications (shopper, store, charity)

### `GET /notifications`
Query: `unread=true`.
```json
{ "items": [ { "id": 301, "kind": "donation_offer", "body": "Maple Street Bakery offers 4 butter croissants for pickup tonight.",
               "ref_id": 70, "read": false, "created_at": "2026-12-02T19:00:00-05:00" } ],
  "total": 1, "unread_count": 1 }
```
Kinds: `donation_offer`, `donation_accepted`, `donation_declined`, `donation_picked_up`, `order_reserved`, `order_picked_up`, `order_cancelled`.

### `POST /notifications/{id}/read` and `POST /notifications/read-all`
`204`.

---

## 12. Endpoint summary

| Method and path | Role | Issue |
|---|---|---|
| `GET /health` | public | #6 |
| `POST /auth/signup`, `POST /auth/login` | public | #9 |
| `POST /auth/logout`, `GET /auth/me` | any | #9 |
| `/store/items`, `/store/listings`, `/store/mode`, `/store/orders`, `/store/donations` | store | #11 |
| `GET /forecast/{store_id}`, `/forecast/{store_id}/backtest`, `/forecast/results` | store (connected) | #10 |
| `POST /feed/sales` | feed key | #12 |
| `POST /feed/upload`, `GET /feed/template`, `GET /feed/status` | store (connected) | #12 |
| `/suggestions...` | store (connected) | #13 |
| `/shop/...` | shopper | #14 |
| `/reviews` | shopper (post), any (get) | #16 |
| `/charity/...` | charity | #15 |
| `/notifications...` | any | #15 |

## 13. Notes for the frontend

- Until the backend is ready, `web/src/lib/api.ts` can return the sample responses in this file.
- Sample content is fictional: stores, people, charities, prices and numbers are made up and are not measurements. The launch market is Indiana (USD, English, Eastern time).
- Wording: say "tested", not "validated".
