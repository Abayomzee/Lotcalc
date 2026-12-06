export type AssetClass = "Forex" | "Crypto" | "Indices" | "Stocks" | "Commodities";

export interface Instrument {
  symbol: string;
  name: string;
  assetClass: AssetClass;
  baseCurrency: string;
  quoteCurrency: string;
  /** Price movement represented by one pip/point. Broker contract specs can differ. */
  pipSize: number;
  /** Units represented by one standard lot. */
  contractSize: number;
}

const forexSymbols = [
  "EURUSD","GBPUSD","USDJPY","USDCHF","AUDUSD","USDCAD","NZDUSD",
  "EURGBP","EURJPY","EURCHF","EURAUD","EURCAD","EURNZD",
  "GBPJPY","GBPCHF","GBPAUD","GBPCAD","GBPNZD",
  "AUDJPY","AUDCHF","AUDCAD","AUDNZD",
  "CADJPY","CADCHF","CHFJPY","NZDJPY","NZDCHF","NZDCAD",
  "GBPSGD","EURSGD","AUDSGD","USDSGD","USDHKD","USDCNH",
  "USDTRY","USDZAR","USDMXN","USDSEK","USDNOK",
  "EURTRY","EURZAR","GBPZAR","SGDJPY","NOKJPY","SEKJPY","TRYJPY","ZARJPY"
];

const forex: Instrument[] = forexSymbols.map((symbol) => {
  const baseCurrency = symbol.slice(0, 3);
  const quoteCurrency = symbol.slice(3, 6);
  const isJpy = quoteCurrency === "JPY";
  return {
    symbol,
    name: `${baseCurrency}/${quoteCurrency}`,
    assetClass: "Forex",
    baseCurrency,
    quoteCurrency,
    pipSize: isJpy ? 0.01 : 0.0001,
    contractSize: 100_000,
  };
});

const cryptoSymbols = [
  "BTCUSD","ETHUSD","BNBUSD","XRPUSD","SOLUSD","ADAUSD","DOGEUSD",
  "AVAXUSD","DOTUSD","LINKUSD","LTCUSD","BCHUSD","TRXUSD","XLMUSD",
  "BTCUSDT","ETHUSDT","SOLUSDT"
];

const crypto: Instrument[] = cryptoSymbols.map((symbol) => ({
  symbol,
  name: `${symbol.slice(0, -3)}/${symbol.slice(-3)}`,
  assetClass: "Crypto",
  baseCurrency: symbol.slice(0, -3),
  quoteCurrency: symbol.slice(-3),
  pipSize: 1,
  contractSize: 1,
}));

const indexSymbols = [
  ["NAS100","US Tech 100","USD"],["US30","Wall Street 30","USD"],
  ["US500","US 500","USD"],["US2000","US 2000","USD"],
  ["GER40","Germany 40","EUR"],["UK100","UK 100","GBP"],
  ["FRA40","France 40","EUR"],["EU50","Euro 50","EUR"],
  ["JP225","Japan 225","JPY"],["HK50","Hong Kong 50","HKD"],
  ["AUS200","Australia 200","AUD"],["CHINA50","China A50","USD"]
];

const indices: Instrument[] = indexSymbols.map(([symbol, name, quote]) => ({
  symbol, name, assetClass: "Indices", baseCurrency: symbol,
  quoteCurrency: quote, pipSize: 1, contractSize: 1,
}));

const stockSymbols = [
  "AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","NFLX",
  "AMD","INTC","BRK.B","JPM","V","WMT","DIS","KO"
];

const stocks: Instrument[] = stockSymbols.map((symbol) => ({
  symbol, name: symbol, assetClass: "Stocks", baseCurrency: symbol,
  quoteCurrency: "USD", pipSize: 1, contractSize: 1,
}));

// Illustrative commodity contract assumptions. Actual CFD lot sizes and tick sizes
// vary by broker, platform and account type; verify before using live trade sizes.
const commodities: Instrument[] = [
  { symbol: "XAUUSD", name: "Gold / US Dollar", assetClass: "Commodities", baseCurrency: "XAU", quoteCurrency: "USD", pipSize: 0.01, contractSize: 100 },
  { symbol: "XAGUSD", name: "Silver / US Dollar", assetClass: "Commodities", baseCurrency: "XAG", quoteCurrency: "USD", pipSize: 0.001, contractSize: 5_000 },
  { symbol: "XPTUSD", name: "Platinum / US Dollar", assetClass: "Commodities", baseCurrency: "XPT", quoteCurrency: "USD", pipSize: 0.01, contractSize: 100 },
  { symbol: "XPDUSD", name: "Palladium / US Dollar", assetClass: "Commodities", baseCurrency: "XPD", quoteCurrency: "USD", pipSize: 0.01, contractSize: 100 },
  { symbol: "USOIL", name: "WTI Crude Oil", assetClass: "Commodities", baseCurrency: "USOIL", quoteCurrency: "USD", pipSize: 0.01, contractSize: 1_000 },
  { symbol: "UKOIL", name: "Brent Crude Oil", assetClass: "Commodities", baseCurrency: "UKOIL", quoteCurrency: "USD", pipSize: 0.01, contractSize: 1_000 },
  { symbol: "NATGAS", name: "Natural Gas", assetClass: "Commodities", baseCurrency: "NATGAS", quoteCurrency: "USD", pipSize: 0.001, contractSize: 10_000 },
  { symbol: "COPPER", name: "Copper", assetClass: "Commodities", baseCurrency: "COPPER", quoteCurrency: "USD", pipSize: 0.0001, contractSize: 25_000 },
];

export const instruments: Instrument[] = [...forex, ...crypto, ...indices, ...stocks, ...commodities];

export const accountCurrencies = [
  "USD","EUR","GBP","JPY","CHF","AUD","CAD","NZD","NGN",
  "ZAR","SGD","HKD","MXN","TRY","SEK","NOK","CNH","USDT"
];
