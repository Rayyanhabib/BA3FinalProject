# Web app (frontend)

Next.js (TypeScript) app with three systems: shopper, store and community partner (code id `charity`). The launch market is Indiana (US dollars, English, Eastern time). Without a backend it uses fictional sample responses: the stores, people, community partners, prices and numbers are made up and are not measurements.

## Run it locally (one command)

```powershell
cd web; npm install; npm run dev
```

Open http://localhost:3000. With no environment variables the app uses fixed sample responses taken from `API.md`, so it works without the backend.

## Use the real backend

Copy `.env.example` to `.env.local` and set:

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL the browser calls. Use `/api` (same origin). Empty means sample responses. |
| `NEXT_PUBLIC_USE_SAMPLES` | `true` forces sample responses even when the URL is set. |
| `BACKEND_URL` | Server side only. Next.js forwards `/api/*` to it, for example `http://localhost:8000`. |

Other commands: `npm run build`, `npm run start`, `npm run typecheck`.

## Where things live

| Path | What | Owner |
|---|---|---|
| `src/lib/api.ts` | Typed client for `API.md` (`api.shop.cart()`, `api.store.listings()`, ...) | #7 |
| `src/lib/types.ts`, `samples.ts`, `sampleShop.ts` | Contract types and sample responses | #7 |
| `src/lib/location.ts` | Shopper location (`useLocation`, `matchRegion`, `REGIONS`) saved in the browser | #7 |
| `src/lib/brand.ts` | Company name, tab lists per role, route paths | #7 |
| `src/components/` | `AppShell`, `TopBar`, `TabNav`, `AuthShell`, and `ui/` (Button, Card, Price, StatusChip, EmptyState, ErrorMessage) | #7 |
| `src/app/(auth)/` | Sign in and sign up pages | #17 |
| `src/app/(shopper)/` | Shopper pages | #21, #22 |
| `src/app/(store)/` | Store pages | #18, #19, #20 |
| `src/app/(charity)/` | Community partner pages (code id `charity`) | #23 |

Route groups do not appear in the URL, so each page chooses its own folder. The tabs link to these paths:

- Shopper: `/shop`, `/shop/favorites`, `/shop/cart`, `/shop/orders`
- Store: `/store`, `/store/listings`, `/store/orders`, `/store/forecast`, `/store/register`, `/store/donations`
- Community partner: `/charity`, `/charity/accepted`, `/charity/history`
- Auth: `/login`, `/signup`

Each of `(shopper)`, `(store)` and `(charity)` already has a `layout.tsx` that wraps its pages in the shell, so a page only needs a `page.tsx`. A tab whose page is not built yet shows a 404.

## Notes

- The shopper home asks for an address (town, ZIP code or city) and shows stores in that region, with prices in that region's currency. Indiana towns use US dollars; Ho Chi Minh City (expansion preview) uses Vietnamese dong.
- In sample mode, sign-in remembers the role in the browser (`localStorage`), so `api.auth.me()` works without a backend.
- The company name is Make That Two! (`BRAND_NAME` in `src/lib/brand.ts`).
- Wording rules: say "tested", not "validated". Payments and the register feed are prototypes.
