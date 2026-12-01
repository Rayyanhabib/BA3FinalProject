# Design guide for page agents

Shared design foundation (issue #7). Edit shared files only through issue #7: `src/components/`, `src/lib/`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/template.tsx` and the route-group `layout.tsx` files. Pages only add `page.tsx` files and their own `*.module.css`.

Principles: clear hierarchy (one big heading per page, then sections), progressive disclosure (show the main action first, put detail in sheets or steps), consistency (use the shared components), contrast (every pair below is checked), accessibility (labels, focus, 44 px targets), proximity and alignment (group related things, align to the 4 px grid), plus tap feedback, loading placeholders, short save confirmations and clear errors.

## Tokens (all in `globals.css`)

| Group | Tokens |
|---|---|
| Spacing (4 px base) | `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16, `--sp-5` 20, `--sp-6` 24, `--sp-8` 32, `--sp-10` 40, `--sp-12` 48, `--sp-16` 64 |
| Radius | `--r-sm` 8, `--r-md` 16 (`--radius`), `--r-lg` 24, `--r-xl` 32, `--r-pill` 999 |
| Shadow | `--shadow-1` (cards), `--shadow-2` (hover), `--shadow-3` (sheets, menus) |
| Neutrals | `--ink` #1F2420, `--muted` #575F59, `--line` #E4E0D8, `--line-strong` #8A948E, `--page` #FFF9F2, `--surface` #FFFFFF |
| Status | `--red-700` / `--red-100`, `--amber-900` / `--amber-100` / `--amber-400`, `--blue-700` / `--blue-100` |
| Type | `--font-display` (Baloo 2, headings, prices), `--font-body` (Be Vietnam Pro). Both include Vietnamese. |
| Motion | `--dur-fast` 150 ms, `--dur` 220 ms, `--dur-slow` 300 ms, `--ease` |
| Layout | `--topbar-h` 64 px, `--bottom-h` (tab bar plus safe area), `--tap` 48 px, `--safe-top`, `--safe-bottom` |

Use the **active theme** tokens in pages so a page takes the color of its system: `--accent`, `--accent-strong`, `--accent-soft`, `--accent-ink`, `--accent-bright`, `--accent-tint`. The old names `--green-700`, `--green-900` and `--green-100` are aliases of `--accent`, `--accent-strong` and `--accent-soft`, so older pages follow the theme too. Do not hard-code colors.

## Role themes

`AppShell` sets `data-role="shopper|store|charity"` on the shell, which switches the `--accent-*` tokens. Pages outside a shell (chooser, sign-in, Limits) use the neutral theme. All three families are always available as `--shopper-*`, `--store-*`, `--charity-*` (`accent`, `strong`, `soft`, `ink`, `bright`, `tint`), so the chooser can show all three.

Rules: `accent` is a button background with white text, or text on white. `strong` is hover and text on `soft`. `ink` is text on `soft`. `bright` and `tint` are decoration (tile backgrounds); put `ink` text on them, never white.

### Contrast ratios (WCAG, computed with a script)

Text pairs need 4.5:1, UI components 3:1. All pass.

| Pair | Shopper | Store | Charity |
|---|---|---|---|
| White on `accent` (button) | 5.18 | 6.41 | 6.73 |
| White on `strong` (hover) | 7.31 | 12.76 | 10.65 |
| `accent` text on white | 5.18 | 6.41 | 6.73 |
| `accent` text on page background | 4.95 | 6.13 | 6.43 |
| `strong` text on `soft` | 6.25 | 10.98 | 8.80 |
| `ink` text on `soft` | 10.99 | 10.49 | 12.39 |
| `ink` text on `bright` tile | 4.97 | 4.87 | 4.76 |

Values: shopper (orange and pink) accent `#C2410C`, strong `#9A3412`, soft `#FFE9DE`, ink `#5C1D07`, bright `#FF7A45`, tint `#FFD1DC`. Store (green) accent `#1F6B4F`, strong `#12392B`, soft `#E1F2E9`, ink `#0F3D2C`, bright `#4CB782`, tint `#CDEFD9`. Charity (purple) accent `#6D3FC0`, strong `#4A2690`, soft `#EEE6FB`, ink `#2E1660`, bright `#A47BF0`, tint `#E3D6FB`.

Global pairs: text on white 15.77, text on page 15.08, muted on white 6.59, muted on page 6.30, error red on white 7.35, red on its soft background 6.26, amber ink on amber 9.10, blue on its soft background 7.09, input border on white 3.13 (UI 3:1). White on the bright orange (`#FF7A45`) fails, which is why buttons use the deeper `accent`.

## Components

Import from `@/components/ui`. Existing props are unchanged.

| Component | Props | Notes |
|---|---|---|
| `Button` | `variant` primary, secondary, ghost, danger; `block`; `size` md, sm; `href` | Pill, at least 48 px (sm is 44 px), press scale. |
| `Card` | `title`, `footer`, `tone` plain, soft, accent, `as` | Rounded tile for content. |
| `Tile` | `title`, `href`, `role`, `image`, `imageAlt`, children | Big colorful tile with an optional round photo. |
| `Price` | `price`, `regular` | VND, struck regular price, discount badge. |
| `StatusChip` | `status`, `label` | Text plus color. |
| `EmptyState` | `title`, `action`, children | Soft panel. |
| `ErrorMessage` | `message`, `onRetry` | Plain language, `role="alert"`. |
| `Skeleton` | `width`, `height`, `radius`, `lines` | Loading placeholder with shimmer. Use it instead of "Loading...". |
| `ToastProvider`, `useToast()` | `show(message, { tone, ms })` | Already mounted in the root layout. Use for short confirmations ("Saved", "Added to cart"). |
| `BottomSheet` | `open`, `onClose`, `title`, children | Slides up; Escape or outside tap closes; traps scroll. |
| `StepHeader` | `steps: string[]`, `current` (0-based) | Progress for checkout and sign-up. |
| `Stepper` | `value`, `onChange`, `min`, `max`, `label`, `disabled` | Quantity minus and plus, 44 px buttons. |
| `StickyActionBar` | `price`, `note`, children (the action) | Fixed bar above the tab bar. Add `<div className="action-spacer" />` at the end of the page. Rendered in `body`, so page transitions do not move it. |
| `PageHeader` | `title`, `subtitle`, `backHref`, `back`, `actions` | Large title with optional back button. |
| `SuccessCheck` | `size` | Animated checkmark. |

Layout parts (do not re-implement): `AppShell` (top bar, tabs, page), `AuthShell`, `TopBar`, `TabNav`, `Footer` (root layout), `Logo`. Hooks in `@/lib/session`: `useSession()`, `useBadgeCount()`.

## Motion

CSS only, 150 to 300 ms, all disabled under `prefers-reduced-motion`. The root `template.tsx` fades and slides each page in. Utility classes: `.stagger` on a list wrapper (children rise one after another), `.enter` (rise in), `.pop-in`, `.press` (scale on tap), `.skeleton` (shimmer). Buttons, tabs and icon buttons already have press feedback.

## Photos

Use `@/lib/images`: `imageFor(tag, seed)` returns a photo for a tag, `imageByKey(key)` looks one up, `altFor(image)` gives alt text, and files live in `public/images/` (sources in `public/images/LICENSES.md`). Pass the URL to `Tile image` or an `<img>` with `loading="lazy"`, a fixed aspect ratio (so the layout does not jump) and `alt`. Decorative photos next to the same text use `alt=""`.

## Do and don't

- Do give each page one `h1`, ideally with `PageHeader`. Don't skip heading levels.
- Do use tokens and shared components. Don't hard-code hex colors, pixel gaps off the 4 px scale, or your own button styles.
- Do keep tap targets at least 44 px and inputs at 16 px or larger. Don't shrink form fields.
- Do show `Skeleton` while loading, a toast after saving, and `ErrorMessage` with a retry on failure. Don't leave a blank page or a bare "Loading...".
- Do put one primary action per screen (`Button` primary, or `StickyActionBar` on detail and checkout). Don't show two primary buttons side by side.
- Do reveal detail on demand (`BottomSheet`, steps). Don't put every field on one long screen.
- Do check your page at 320, 375 and 768 px. Don't allow horizontal scroll.
- Don't use the words "validated" or claim Vietnamese accuracy. Say "tested". Prices are shown as made-up demo prices, payment and the register feed are prototypes. Do not add yellow "Demo data" banners; state the demo status in page text where it matters (checkout, forecast numbers, results).
