// Money is stored and sent as whole US cents (an integer), so 350 means $3.50.
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Formats an amount in cents as US dollars, for example 350 becomes "$3.50". */
export function formatVnd(amount: number): string {
  return usd.format(amount / 100);
}

/** Same as formatVnd, with a name that matches the currency. Prefer this in new code. */
export const formatMoney = formatVnd;

/** Converts a dollar amount typed by a person (for example 3.5) into whole cents. */
export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/** Converts whole cents into a dollar amount, for example 350 becomes 3.5. */
export function centsToDollars(cents: number): number {
  return cents / 100;
}

export function discountPct(regular: number, price: number): number {
  return Math.round((1 - price / regular) * 100);
}

// Pilot stores are in Indiana, which follows Eastern time.
const tz = "America/Indiana/Indianapolis";

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz }).format(new Date(iso));
}

export function formatWindow(startIso: string, endIso: string): string {
  return `${formatTime(startIso)} to ${formatTime(endIso)}`;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: tz }).format(new Date(iso));
}
