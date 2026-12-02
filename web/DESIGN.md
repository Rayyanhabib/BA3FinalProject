# Design guide: Make It Two!

Words: **Playful, Approachable, Warmhearted.** Slogan: "Good for your wallet, great for the planet." (`SLOGAN` in `src/lib/brand.ts`). Launch market: Indiana, USD, English.

Role names: Shopper, Store and Community partner (the code id, routes and tokens stay `charity`).

Look: chic and simple. Cream page, white cards with| `Card` | `title`, `footer`, `tone` plain | soft | accent, `as`, `interactive`, `onOpen` |shadows, ink text and 2 px ink outlines, round shapes, lots of space, big tap targets (44 px minimum). The role color appears on buttons, the active tab and one accent shape. Light theme only. Shared files (`globals.css`, `components/`, `lib/brand.ts`) belong to the design system; pages add `page.tsx` and their own `*.module.css`.

## Tokens (`src/app/globals.css`)

| Group | Tokens |
|---|---|
| Neutrals | `--page` / `--cream` #FBF6EE (page and main area), `--paper` #FFFFFF (cards, top bar, side rail, tab bar, drawers, sheets, menus; separated by 1px `--line` borders), `--panel` #F5F4F2 and `--panel-2` #ECEAE6 (small fills only: skeletons, hovered rows, input wells, chips), `--ink` #1B1714 (text, outlines), `--ink-soft` #6B625A, `--line` #E6DCCD, `--alert` #D92D20 |
| Short names | `--surface` = paper, `--muted` = ink-soft |
| Role (active) | `--role` fill, `--role-2` photo frames and tags, `--role-deep` text on cream |
| All roles | `--shopper` #FF7A45 / `--shopper-2` #FFB8C8 / `--shopper-deep` #B93A14; `--store` #3CC47C / `--store-2` #FFDE7A / `--store-deep` #176B43; `--charity` #9D82FF / `--charity-2` #E2D8FF / `--charity-deep` #4F36A8 |
| Logo pill | `--butter` #FFDE7A |
| Spacing | `--sp-1` 4 ... `--sp-16` 64 (4 px base) |
| Radius | `--r-card` 22, `--r-photo` 14, `--r-md` 14, `--r-sm` 10, `--r-pill` 999 |
| Outline | `--outline` = `2px solid var(--ink)` (buttons, chips, inputs, logo, sticker only). Cards use `1px solid var(--line)` plus `--shadow-1`; hover uses `--shadow-lift`. |
| Type | `--font` Playpen Sans (300 to 800), `--font-script` Playwrite US Modern |
| Motion timing | `--dur-fast` 120ms, `--dur` 180ms, `--dur-slow` 240ms, `--dur-gel` 500ms (segmented pill), `--dur-pop` 280ms (tile press spring), `--ease`, `--ease-gel` (small overshoot), `--delay-open` 80ms (drawer waits so the press reads first), `--delay-search` 150ms (suggestion debounce) |
| Layout | `--tap` 48, `--topbar-h`, `--bottom-h`, `--safe-top`, `--safe-bottom` |

`AppShell` sets `data-role="shopper|store|charity"`, which switches `--role`, `--role-2`, `--role-deep`. Outside a shell the role is shopper. To show another role's colors in place, set `data-role` on any element.

Rules: **Ink text on every colored fill, never white.** Use `--role-deep` for colored text on white. `--alert` red only for "Only N left" style warnings and errors, same in every role. Do not add colors. Old names (`--accent*`, `--green-*`, `--shopper-accent`, `--red-700`, ...) still work as aliases onto the new tokens, but use the new ones in new code.

Type: Playpen Sans for nearly everything (headings 700 to 800, body 400, labels 500 to 600). Playwrite US Modern (`.script` or `var(--font-script)`) only for short taglines and notes, never for buttons or prices.

## Components (`@/components/ui`, plus `Logo`)

| Component | Props | Notes |
|---|---|---|
| `Logo` (`@/components/Logo`) | `href` (default "/", `null` for no link), `size` (wordmark font px, default 40), `variant` "cream" \| "orange" \| "ink", `mark`, `responsive`, `role` | Stacked wordmark. `mark` shows the round icon only. Also exports `Wordmark` and `LogoMark` (`role`, `size`). |
| `Star` | `kind` "burst8" \| "star9", `color`, `size`, `className` | Decorative, ink outline. A few per screen, never a pattern wall. |
| `DiscountSticker` | `label` ("-50%"), `size` | Tilted 8-point sticker in `--role`, sitting 14px outside the top right corner of a `position: relative` parent (do not clip it). |
| `ListingCard` | `photo`, `photoAlt`, `name`, `shop`, `warning`, `price`, `comparePrice`, `discountLabel`, `onAdd`, `addLabel`, `href`, `meta`, `selected`, `onOpen` | Fixed slots: photo 4:3, name, shop, warning row (30 px reserved), price and round + button. Strings are pre-formatted. All cards are paper with an ink outline; the background turns `--role-2` on hover, focus and `selected`. Wrap in `<div className="listing-grid">` (2, 3 or 4 columns). |
| `Button` | `variant` primary \| secondary \| ghost \| danger, `block`, `size` md \| sm, `href` | Round, ink outline, `fit` shrinks it to its label (toolbar controls such as Filters); otherwise fixed height, minimum width (md 12rem, sm 8rem) that grows to fit the label (1.25rem side padding, never truncated, max 100%), label centered on one line. `block` centers the button on its own row; it never stretches. Primary is filled with `--role`. |
| `Card` | `title`, `footer`, `tone` plain \| soft \| accent, `as`, `interactive` | Paper, 1px `--line` border, soft shadow, 22px radius. `interactive` adds the hover lift and role tint. |
| `Tile` | `title`, `href`, `role`, `image`, `imageAlt`, children | Outlined block; `role` fills it with that role color. |
| `Price` | `price`, `regular` | Uses `formatMoney`; struck regular price and a discount pill. |
| `SectionHeader` | `title`, `seeAllHref?`, `onPrev?`, `onNext?`, `canPrev?`, `canNext?` | Title (700), small "See all" link in `--role-deep`, and two 36px round arrows (shown when `onPrev` or `onNext` is set). |
| `Carousel` | `children`, `ariaLabel`, `title?`, `seeAllHref?`, `controlsRef?` | Scroll-snap track, hidden scrollbar, 16px gap and top padding (stickers are not clipped), swipe on phones. With `title` it renders a `SectionHeader` whose arrows scroll one card and enable from scroll position. `controlsRef` gives `{ prev, next }` for custom buttons. Each child is one ~220px slide. |
| `CategoryTile` | `label`, `icon` (ReactNode), `active`, `onClick` | 104 x 100px tile (same size for every tile; labels wrap to two lines, never truncate); active = `--role` fill with 2px ink outline. Wrap in `<div className="category-row">`. |
| `SearchCombobox` | `value`, `onChange`, `onSubmit(value)`, `onSelect(suggestion)`, `suggestions` (`{ id, type: "food" \| "category" \| "store", label, hint? }[]`), `placeholder`, `ariaLabel` | Accessible combobox: pill input with clear button, grouped dropdown (Food, Categories, Stores, up to 8 rows), arrows, Enter, Escape, click outside, "No matches" row. Controlled: the page filters the suggestions. Pass it to `AppShell` as `search`. |
| `SegmentedControl` | `options: { value, label, icon? }[]`, `value`, `onChange`, `ariaLabel`, `size?` "sm" \| "md" | Radio group with a sliding `--role` pill that travels to the new option with a springy gel feel (500 ms, small overshoot, stretch to 1.06 and squash to 0.97, clamped inside the track). Arrow keys, Home and End select; focus ring. Use for Popular \| Just listed style switches and pill tab groups. |
| `Drawer` | `open`, `onClose`, `title`, `footer?`, `width?` ("420px" default, "480px" for detail panels), children | Right-side panel (420 px on desktop, full screen on phones) with scrim; Escape, scrim and Close button close it; traps focus and locks page scroll. Header and optional `footer` (sticky bottom slot) stay fixed; the body scrolls on its own with no horizontal scroll. Layers: scrim and drawer 115, toasts 130. Short slide, off under reduced motion. |
| `StatusChip` | `status`, `label` | Text plus fill; red is only for bad states. |
| `EmptyState`, `ErrorMessage`, `Skeleton` | as before | Skeleton is a static block. |
| `ToastProvider`, `useToast()` | `show(message, { tone, ms })` | Top right below the top bar (full width on phones), stacks down, above the drawer. |
| `BottomSheet` | `open`, `onClose`, `title`, children | White sheet, ink outline. |
| `StepHeader`, `Stepper` (also `size`: "md" 128 px wide, "sm" 112 px for lists; fixed so every stepper lines up; the number is a typeable input: digits only, commits on Enter or blur clamped to `min`/`max` and calls `onChange`, empty or invalid reverts, Escape reverts, Up and Down change by 1), `StickyActionBar`, `PageHeader`, `SuccessCheck` | as before | Stepper buttons use `--role`. |

Layout parts (do not re-implement): `AppShell` (optional `search` slot: a node shown in the top bar between the logo and the icons, up to 560px wide; on phones it collapses to a magnifier button that opens a row under the bar), `AuthShell`, `TopBar`, `TabNav` (bottom bar on phones, left rail from 768 px; active tab is a `--role` pill with an ink outline), `Footer` (logo, slogan, sign-out links). The top bar has the logo, a cart icon (shopper) or bell (charity) and the profile menu; there is no search field in it.

Cart drawer (`@/components/CartDrawer`, provider already mounted in `Providers`): `useCartDrawer()` returns `{ isOpen, show, hide }`. On the shopper side the top bar cart icon and the Cart tab call `show()` (their links to `/shop/cart` are the fallback). `CartDrawerProvider` holds state only; the shopper layout mounts `<Drawer open={isOpen} onClose={hide} title="Cart">` with the cart contents.

Notifications drawer (`@/components/NotificationDrawer`, provider mounted in `Providers`): `useNotificationDrawer()` returns `{ isOpen, show, hide }`. The top bar bell (every role) calls `show()`. Each role layout mounts `<Drawer open={isOpen} onClose={hide} title="Notifications">` with its own content.

Active tab: a tab is active on its exact route or a nested route; the first (home) tab only on its exact path. A tab can list extra prefixes in `match` (store Forecast also covers suggestions, insights and upload). The shopper nav is Home, Stores, Favorites, Orders (no Cart or Browse tab); the top bar cart icon opens the drawer.

Icons: `Icon` from `@/components/icons` (`name`, `size`); includes `plus`, `close`, `back`, `bell`, `user`.

Cards: paper white until hover; on hover, focus or `selected` they lift 4px, get a larger shadow and the `--role-2` background (selected also gets a 2px ink outline). Applies to `ListingCard`, `Tile` links and `Card interactive`. No lift under reduced motion. Grey `--panel` tokens are for small fills only. Use `<div className="panel">` for an optional grouped section.

Open-a-panel cards: `onOpen` on `ListingCard` or `Card` makes the whole card a button (role button, Enter and Space, focus ring, pointer, hover tint); the + button and inner links do not trigger it, and `href` is ignored when `onOpen` is set. For other card markup add class `card-open` plus your own `role="button"`, `tabIndex={0}` and key handler.

## Motion

Short (120 to 300 ms, `--ease`), purposeful, all off under `prefers-reduced-motion`. No page transitions; nothing animates on load except skeleton blocks while loading.

| What | How |
|---|---|
| Press | Buttons, tabs, round buttons shrink slightly on press. |
| Add to cart | `ListingCard` + button pops and shows a check for 0.9 s. For other buttons call `useAddFeedback()` (`{ added, flash }`) and set `data-added={added ? "true" : undefined}`; class `add-feedback` gives the pop. |
| Cart and bell badge | `Badge` (`@/components/Badge`, prop `count`) bumps 1 to 1.25 to 1 when the count changes. |
| Toasts | Slide in from the right, fade out before removal. |
| Drawer and sheet | Drawer slides in; the scrim fades in. |
| Tabs, category tiles | Active fill and border color transition. |
| Sequencing | `commitAfterPaint(fn)` (`ui/commitAfterPaint`): controls animate first (local state), then the parent change commits on the next frame inside `startTransition`. `SegmentedControl` and `CategoryTile` do this; `onChange` and `onClick` may therefore run one frame later. `Drawer` waits `--delay-open`, shows the shell, then mounts its children in a transition. `SearchCombobox` debounces rendering of suggestions by `--delay-search` and caches results per query. Only the moving pill uses `will-change: transform`, and only while it moves; animate transforms and opacity, never layout properties. |
| Gel | `SegmentedControl` pill; `category-tile` and the utility class `gel-pop` (add to chips or toggle buttons) shrink to 0.97 on press and spring back over 280 ms. Only the color change under reduced motion. |
| Skeleton | Soft pulse (opacity 0.6 to 1). |
| Sticker | Wiggles once (12deg to 16deg and back) when a card is hovered. |
| `CountUp` | `value`, `format?`, `duration?` (ms, default 800): counts up once when first scrolled into view; shows the final number at once under reduced motion. Use for stat tiles. |

## Panels never overflow

`Drawer` guards its content in shared CSS: `.drawer`, `.drawer-body`, `.drawer-footer` clip horizontally; everything in the body gets `box-sizing: border-box`, `min-width: 0` and `max-width: 100%`; images, video and svg never exceed their box and keep `height: auto` (or `object-fit: cover` inside a fixed `aspect-ratio`); text wraps (`overflow-wrap: anywhere`; one-line titles use ellipsis); tables and code scroll inside their own box; carousels scroll inside the drawer width; `.listing-card` and `.lcard` become fluid; `.listing-grid` becomes auto-fill columns. On phones the drawer is full screen. In development a `console.warn` lists any element that still sticks out of the body (checked after opening and on resize). Page code should still avoid pixel widths wider than about 380px inside panels.

## Rules

- No underlines on links, ever (a global rule). Links are `--role-deep`, weight 600; add class `link-more` for a chevron. Struck-through original prices stay.
- Content uses the full main area; only long paragraphs (`.lead`) are width-limited.
- One `h1` per page (`PageHeader`). Tap targets at least 44 px, inputs 16 px or larger.
- Use `ListingCard` for every food listing so cards look identical across roles.
- Check pages at 375 px and desktop; no horizontal scroll.
- Short text, few buttons, one primary action per screen.
- No placeholder-data wording in the interface. Do not hard-code another market or currency.
- Photos: `@/lib/images` (`imageFor`, `imageByKey`, `altFor`). Use a fixed aspect ratio, `loading="lazy"` and alt text.
