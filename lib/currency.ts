// Currency settings. All prices in the code are written in USD (the default).
// Saudi riyal (SAR) is officially pegged to the dollar at 3.75, so the rate is fixed.
export const SAR_PER_USD = 3.75;
export type CurrencyCode = "USD" | "SAR";
export const CURRENCY_STORAGE_KEY = "mms-currency";
export const CURRENCY_EVENT = "mms-currency-change";

export function usdToSar(usd: number): number {
  return Math.round(usd * SAR_PER_USD);
}
