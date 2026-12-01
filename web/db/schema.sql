-- Database schema for the web app (PostgreSQL 14 or newer).
-- Sample data in this database is fictional. Money is stored as whole US cents (USD); the _vnd column names are a legacy suffix, kept so the API contract is unchanged.
-- Run on an empty database. The seed script (web/db/seed.py) drops and recreates it for a reset.

-- Accounts. Simple sign-up: no email, no phone. The passcode is stored as a hash.
CREATE TABLE users (
  id            bigserial PRIMARY KEY,
  role          text NOT NULL CHECK (role IN ('shopper', 'store', 'charity')),
  display_name  text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 60),
  passcode_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (role, display_name)
);

CREATE TABLE stores (
  id            bigserial PRIMARY KEY,
  user_id       bigint NOT NULL UNIQUE REFERENCES users (id),
  name          text NOT NULL,
  district      text NOT NULL,                      -- fictional address
  category      text NOT NULL,                      -- bakery, deli, convenience, ...
  closing_time  time NOT NULL,
  mode          text NOT NULL DEFAULT 'manual' CHECK (mode IN ('manual', 'connected')),
  feed_key_hash text,                               -- sales feed key, stored as a hash, set on upgrade
  is_demo       boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (mode = 'manual' OR feed_key_hash IS NOT NULL)
);

CREATE TABLE charities (
  id        bigserial PRIMARY KEY,
  user_id   bigint NOT NULL UNIQUE REFERENCES users (id),
  name      text NOT NULL,
  district  text NOT NULL,
  needs     text                                     -- what the charity can accept
);

-- Catalogue and sales history (the sales rows feed the forecast).
CREATE TABLE items (
  id                bigserial PRIMARY KEY,
  store_id          bigint NOT NULL REFERENCES stores (id),
  name              text NOT NULL,
  category          text NOT NULL,
  regular_price_vnd integer NOT NULL CHECK (regular_price_vnd > 0),
  active            boolean NOT NULL DEFAULT true,
  UNIQUE (store_id, name)
);

-- One row per item per day. Columns after units_sold match the forecast input
-- (surplusiq.data.standardize_upload). The feed adds to the day's total (upsert).
CREATE TABLE sales (
  item_id    bigint NOT NULL REFERENCES items (id),
  store_id   bigint NOT NULL REFERENCES stores (id),
  sale_date  date NOT NULL,
  units_sold integer NOT NULL CHECK (units_sold >= 0),
  made       integer CHECK (made IS NULL OR made >= 0),
  sold_out   boolean,
  discount   numeric(4, 2) NOT NULL DEFAULT 1.00 CHECK (discount > 0 AND discount <= 1),
  event      boolean NOT NULL DEFAULT false,
  source     text NOT NULL DEFAULT 'seed' CHECK (source IN ('seed', 'feed', 'upload')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (item_id, sale_date)
);
CREATE INDEX sales_store_date ON sales (store_id, sale_date);

-- Idempotency keys for the sales feed, so the same request sent twice is counted once.
CREATE TABLE feed_requests (
  store_id        bigint NOT NULL REFERENCES stores (id),
  idempotency_key text NOT NULL,
  received_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (store_id, idempotency_key)
);

-- Suggested listings made from the forecast (connected stores). One per item per day.
CREATE TABLE suggestions (
  id            bigserial PRIMARY KEY,
  store_id      bigint NOT NULL REFERENCES stores (id),
  item_id       bigint NOT NULL REFERENCES items (id),
  for_date      date NOT NULL,
  quantity      integer NOT NULL CHECK (quantity > 0),
  price_vnd     integer NOT NULL CHECK (price_vnd > 0),
  discount_pct  smallint NOT NULL CHECK (discount_pct BETWEEN 1 AND 90),
  pickup_start  timestamptz NOT NULL,
  pickup_end    timestamptz NOT NULL,
  reason        text NOT NULL,
  status        text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'approved', 'edited', 'skipped')),
  listing_id    bigint,                              -- set when approved (foreign key added below)
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (pickup_end > pickup_start),
  UNIQUE (store_id, item_id, for_date)
);

-- Marketplace
CREATE TABLE listings (
  id              bigserial PRIMARY KEY,
  store_id        bigint NOT NULL REFERENCES stores (id),
  item_id         bigint NOT NULL REFERENCES items (id),
  quantity        integer NOT NULL CHECK (quantity >= 0),
  price_vnd       integer NOT NULL CHECK (price_vnd > 0),
  pickup_start    timestamptz NOT NULL,
  pickup_end      timestamptz NOT NULL,
  status          text NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'sold_out', 'expired', 'cancelled')),
  from_suggestion boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (pickup_end > pickup_start)
);
CREATE INDEX listings_active ON listings (status, pickup_end);
CREATE INDEX listings_store ON listings (store_id, status);

ALTER TABLE suggestions
  ADD CONSTRAINT suggestions_listing_fk FOREIGN KEY (listing_id) REFERENCES listings (id);

CREATE TABLE favorites (
  shopper_id bigint NOT NULL REFERENCES users (id),
  store_id   bigint NOT NULL REFERENCES stores (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (shopper_id, store_id)
);

CREATE TABLE cart_items (
  shopper_id bigint NOT NULL REFERENCES users (id),
  listing_id bigint NOT NULL REFERENCES listings (id),
  quantity   integer NOT NULL CHECK (quantity > 0),
  added_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (shopper_id, listing_id)
);

-- One order per store per checkout. Payment is a demo label only; no payment data is stored.
CREATE TABLE orders (
  id           bigserial PRIMARY KEY,
  shopper_id   bigint NOT NULL REFERENCES users (id),
  store_id     bigint NOT NULL REFERENCES stores (id),
  total_vnd    integer NOT NULL CHECK (total_vnd >= 0),
  pickup_code  text NOT NULL CHECK (pickup_code ~ '^[A-Z0-9]{6}$'),
  pickup_start timestamptz NOT NULL,
  pickup_end   timestamptz NOT NULL,
  status       text NOT NULL DEFAULT 'reserved'
               CHECK (status IN ('reserved', 'picked_up', 'no_show', 'cancelled')),
  payment      text NOT NULL DEFAULT 'demo_paid' CHECK (payment = 'demo_paid'),
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, pickup_code)
);
CREATE INDEX orders_shopper ON orders (shopper_id, created_at DESC);
CREATE INDEX orders_store ON orders (store_id, status);

CREATE TABLE order_items (
  order_id       bigint NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  listing_id     bigint NOT NULL REFERENCES listings (id),
  quantity       integer NOT NULL CHECK (quantity > 0),
  unit_price_vnd integer NOT NULL CHECK (unit_price_vnd > 0),
  PRIMARY KEY (order_id, listing_id)
);

CREATE TABLE reviews (
  id         bigserial PRIMARY KEY,
  order_id   bigint NOT NULL UNIQUE REFERENCES orders (id),     -- one review per order
  store_id   bigint NOT NULL REFERENCES stores (id),
  shopper_id bigint NOT NULL REFERENCES users (id),
  rating     smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    text CHECK (comment IS NULL OR char_length(comment) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reviews_store ON reviews (store_id, created_at DESC);

-- Donations: a store offers unsold items; the first charity to accept gets them.
CREATE TABLE donations (
  id           bigserial PRIMARY KEY,
  store_id     bigint NOT NULL REFERENCES stores (id),
  item_id      bigint NOT NULL REFERENCES items (id),
  quantity     integer NOT NULL CHECK (quantity > 0),
  offer_start  timestamptz NOT NULL,                 -- window the store offers for pickup
  offer_end    timestamptz NOT NULL,
  charity_id   bigint REFERENCES charities (id),     -- set when accepted
  pickup_at    timestamptz,                          -- time confirmed by the charity
  status       text NOT NULL DEFAULT 'offered'
               CHECK (status IN ('offered', 'accepted', 'picked_up', 'expired', 'cancelled')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (offer_end > offer_start),
  CHECK ((status IN ('accepted', 'picked_up')) = (charity_id IS NOT NULL))
);
CREATE INDEX donations_status ON donations (status, offer_end);

-- A charity that declines an offer no longer sees it; other charities still do.
CREATE TABLE donation_declines (
  donation_id bigint NOT NULL REFERENCES donations (id) ON DELETE CASCADE,
  charity_id  bigint NOT NULL REFERENCES charities (id),
  declined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (donation_id, charity_id)
);

CREATE TABLE notifications (
  id         bigserial PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users (id),
  kind       text NOT NULL CHECK (kind IN (
               'donation_offer', 'donation_accepted', 'donation_declined', 'donation_picked_up',
               'order_reserved', 'order_picked_up', 'order_cancelled')),
  body       text NOT NULL,
  ref_id     bigint,                                 -- the donation or order this refers to
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user ON notifications (user_id, read_at, created_at DESC);
