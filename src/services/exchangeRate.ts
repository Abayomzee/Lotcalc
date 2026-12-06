export type RateSource = "provider-bid" | "reference";

export interface ExchangeRateResult {
  rate: number;
  source: RateSource;
  timestamp: string;
}

/**
 * Optional endpoint contract:
 * GET {VITE_FX_BID_API_URL}?base=EUR&quote=USD
 * { "base":"EUR", "quote":"USD", "bid":1.08, "timestamp":"..." }
 *
 * Do not put secret API keys in Vite environment variables. VITE_* values
 * are bundled into the browser. Proxy authenticated broker feeds via a backend.
 */
const BID_API_URL = import.meta.env.VITE_FX_BID_API_URL as string | undefined;

async function getProviderBid(
  base: string,
  quote: string,
  signal: AbortSignal,
): Promise<ExchangeRateResult> {
  const url = new URL(BID_API_URL!);
  url.searchParams.set("base", base);
  url.searchParams.set("quote", quote);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Rate provider returned HTTP ${response.status}`);
  const data: unknown = await response.json();
  if (!data || typeof data !== "object") throw new Error("Invalid rate response");
  const row = data as { base?: string; quote?: string; bid?: number; timestamp?: string };
  if (row.base !== base || row.quote !== quote || !Number.isFinite(row.bid) || !row.bid || row.bid <= 0) {
    throw new Error("Rate provider returned an invalid bid quote");
  }
  return {
    rate: row.bid,
    source: "provider-bid",
    timestamp: row.timestamp || new Date().toISOString(),
  };
}

async function getReferenceRate(
  base: string,
  quote: string,
  signal: AbortSignal,
): Promise<ExchangeRateResult> {
  // Frankfurter publishes reference rates, not executable bid/ask quotes.
  const response = await fetch(
    `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(base)}&symbols=${encodeURIComponent(quote)}`,
    { signal },
  );
  if (!response.ok) throw new Error(`Reference-rate service returned HTTP ${response.status}`);
  const data = await response.json() as { date?: string; rates?: Record<string, number> };
  const rate = data.rates?.[quote];
  if (!Number.isFinite(rate) || !rate || rate <= 0) {
    throw new Error(`No ${base}/${quote} conversion rate is available`);
  }
  return { rate, source: "reference", timestamp: data.date || new Date().toISOString() };
}

export async function getQuoteToAccountRate(
  base: string,
  quote: string,
  signal: AbortSignal,
): Promise<ExchangeRateResult> {
  if (base === quote) {
    return { rate: 1, source: "reference", timestamp: new Date().toISOString() };
  }
  if (BID_API_URL) {
    try {
      return await getProviderBid(base, quote, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      // If a configured live feed fails, do not silently substitute a reference rate.
      throw error;
    }
  }
  return getReferenceRate(base, quote, signal);
}
