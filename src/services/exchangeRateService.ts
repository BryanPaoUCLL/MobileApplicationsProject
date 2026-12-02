import type { PreferredCurrency } from './profileService';
import type { Purchase } from './purchaseService';

type RatesByCurrency = ReadonlyMap<string, number>;

export async function getExchangeRates(signal: AbortSignal): Promise<RatesByCurrency> {
  // All rates are quoted per EUR, allowing any supported currency pair from one request.
  const response = await fetch('https://api.frankfurter.dev/v2/providers/ecb/rates?base=EUR', { signal });
  if (!response.ok) throw new Error('Could not fetch exchange rates');
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error('Invalid exchange rates');

  const rates = new Map<string, number>([['EUR', 1]]);
  for (const row of rows) {
    if (row?.base === 'EUR' && typeof row.quote === 'string' &&
      Number.isFinite(row.rate) && row.rate > 0) {
      rates.set(row.quote, row.rate);
    }
  }
  return rates;
}

export function convertPurchase(purchase: Purchase, preferred: PreferredCurrency, rates?: RatesByCurrency) {
  if (purchase.currency === preferred.code) return purchase.amountMinor;
  const sourceRate = rates?.get(purchase.currency);
  const targetRate = rates?.get(preferred.code);
  if (sourceRate === undefined || targetRate === undefined) return null;

  const converted = Math.round(
    purchase.amountMinor * (targetRate / sourceRate) * 10 ** (preferred.minorUnit - purchase.minorUnit),
  );
  return Number.isSafeInteger(converted) ? converted : null;
}
