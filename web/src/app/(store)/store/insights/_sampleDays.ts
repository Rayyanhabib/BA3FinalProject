import type { Backtest } from "@/lib/types";
import { addDays } from "../forecast/_shared/helpers";

type Daily = Backtest["daily"];

/**
 * In sample mode the backtest holds a single day, which draws as one column of dots.
 * Spread it over the last 28 days with a steady weekly rhythm so the chart shows its lines.
 */
export function spreadDays(daily: Daily, days = 28): Daily {
  if (daily.length >= 7 || daily.length === 0) return daily;
  const last = daily[daily.length - 1];
  const wave = [-4, -2, 0, 3, 6, 8, 2];
  return Array.from({ length: days }, (_, i) => {
    const back = days - 1 - i;
    const w = wave[(i + 3) % 7];
    return {
      date: addDays(last.date, -back),
      actual_sales: Math.max(1, last.actual_sales + w),
      model_make: Math.max(1, last.model_make + w + (i % 3) - 1),
      habit_make: Math.max(1, last.habit_make + w + (i % 4) - 1),
    };
  });
}
