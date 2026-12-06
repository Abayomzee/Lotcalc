# TradeCalc — Forex Lot Size Calculator

## Run locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Exchange-rate behavior

When the instrument quote currency differs from the account currency, the app requests `QUOTE/ACCOUNT`.

- Without `VITE_FX_BID_API_URL`, it uses Frankfurter's published reference rate and labels it as an **indicative reference rate**, not a tradable bid.
- To use an actual bid, configure `VITE_FX_BID_API_URL` to a backend endpoint that accepts `?base=EUR&quote=USD` and returns:

```json
{ "base": "EUR", "quote": "USD", "bid": 1.0825, "timestamp": "2026-12-04T10:30:00Z" }
```

Do not put private API keys in `VITE_*` variables. Vite exposes them in the browser bundle. Keep authenticated broker credentials on a backend.

## Important contract-specification note

The forex calculation uses the conventional 100,000 base units per standard lot and 0.0001 pip size (0.01 for JPY quote pairs). Crypto, index, stock and commodity symbols are starter examples; their contract sizes and point/tick values vary substantially by broker. The commodities list includes gold (XAUUSD), silver (XAGUSD), platinum, palladium, WTI crude oil, Brent crude oil, natural gas and copper. Commodity contract sizes and price-point increments in `src/data/instruments.ts` are illustrative assumptions, not universal broker specifications. Update them to match your broker before using those markets. The displayed mini/micro values are mathematical fractions of the configured standard lot and are not guaranteed to match broker volume naming.

The conversion currently applies the supplied `QUOTE/ACCOUNT` rate to quote-currency pip value. For exact live execution accounting, a broker feed should provide the correct conversion side (bid/ask) for the trade direction and any required cross-rate calculation.
