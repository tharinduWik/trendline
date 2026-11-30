import { APP_DEFAULTS } from '@trendline/shared';

/**
 * Monetary utilities using integer micro-USD to prevent floating-point rounding drift.
 * $1.00 USD = 1,000,000 micro-USD.
 */
export function usdToMicroUsd(usd: number): number {
  return Math.round(usd * APP_DEFAULTS.MICRO_USD_FACTOR);
}

export function microUsdToUsd(microUsd: number): number {
  return microUsd / APP_DEFAULTS.MICRO_USD_FACTOR;
}

export function formatUsd(usd: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  }).format(usd);
}
