/** @format */

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownUp,
  Calculator,
  Check,
  ChevronDown,
  Moon,
  Search,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import {
  accountCurrencies,
  instruments,
  type Instrument,
  type AssetClass,
} from "./data/instruments";
import {
  getQuoteToAccountRate,
  type RateSource,
} from "./services/exchangeRate";

type RiskMode = "percentage" | "amount";
type Theme = "light" | "dark";

interface Calculation {
  riskAmount: number;
  possibleProfit: number;
  standardLots: number;
  miniLots: number;
  microLots: number;
  valuePerPip: number;
  units: number;
}

const money = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
};

const number = (value: number, digits = 2) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(
    value,
  );

function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("tradecalc-theme");
    return saved === "light" ? "light" : "dark";
  });
  const [accountCurrency, setAccountCurrency] = useState("USD");
  const [balance, setBalance] = useState("5000");
  const [riskMode, setRiskMode] = useState<RiskMode>("percentage");
  const [riskValue, setRiskValue] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [instrumentSearch, setInstrumentSearch] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [assetFilter, setAssetFilter] = useState<"All" | AssetClass>("All");
  const [rr, setRr] = useState("");
  const [rate, setRate] = useState<number | null>(null);
  const [rateSource, setRateSource] = useState<RateSource | null>(null);
  const [rateTimestamp, setRateTimestamp] = useState("");
  const [rateStatus, setRateStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [rateError, setRateError] = useState("");
  const [result, setResult] = useState<Calculation | null>(null);
  const [formError, setFormError] = useState("");

  const selectedInstrument = instruments.find(
    (item) => item.symbol === selectedSymbol,
  );
  const needsConversion = Boolean(
    selectedInstrument && selectedInstrument.quoteCurrency !== accountCurrency,
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("tradecalc-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!selectedInstrument || !needsConversion) {
      setRate(1);
      setRateSource(null);
      setRateStatus("idle");
      setRateError("");
      return;
    }
    const controller = new AbortController();
    const quote = selectedInstrument.quoteCurrency;
    setRate(null);
    setRateStatus("loading");
    setRateError("");
    getQuoteToAccountRate(quote, accountCurrency, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setRate(data.rate);
        setRateSource(data.source);
        setRateTimestamp(data.timestamp);
        setRateStatus("success");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setRateStatus("error");
        setRateError(
          error instanceof Error ?
            error.message
          : "Unable to retrieve conversion rate.",
        );
      });
    return () => controller.abort();
  }, [
    selectedInstrument?.symbol,
    selectedInstrument?.quoteCurrency,
    accountCurrency,
    needsConversion,
  ]);

  const filteredInstruments = useMemo(() => {
    const query = instrumentSearch.trim().toLowerCase();
    return instruments.filter((item) => {
      const matchesClass =
        assetFilter === "All" || item.assetClass === assetFilter;
      const matchesQuery =
        !query ||
        `${item.symbol} ${item.name} ${item.assetClass} ${item.baseCurrency} ${item.quoteCurrency}`
          .toLowerCase()
          .includes(query);
      return matchesClass && matchesQuery;
    });
  }, [instrumentSearch, assetFilter]);

  const riskAmount = useMemo(() => {
    const bal = Number(balance);
    const risk = Number(riskValue);
    if (!Number.isFinite(bal) || !Number.isFinite(risk)) return 0;
    return riskMode === "percentage" ? (bal * risk) / 100 : risk;
  }, [balance, riskMode, riskValue]);

  const chooseInstrument = (item: Instrument) => {
    setSelectedSymbol(item.symbol);
    setInstrumentSearch(item.symbol);
    setDropdownOpen(false);
    setResult(null);
    setFormError("");
  };

  const calculate = () => {
    setFormError("");
    setResult(null);
    const bal = Number(balance);
    const risk = Number(riskValue);
    const sl = Number(stopLoss);
    const reward = Number(rr);
    if (!selectedInstrument)
      return setFormError("Choose a valid instrument from the list.");
    if (!(bal > 0))
      return setFormError("Enter an account balance greater than zero.");
    if (!(risk > 0))
      return setFormError("Enter a risk value greater than zero.");
    if (riskMode === "percentage" && risk > 100)
      return setFormError("Risk percentage cannot exceed 100%.");
    if (!(sl > 0)) return setFormError("Stop loss must be greater than zero.");
    if (!(reward > 0))
      return setFormError("Take-profit R:R must be greater than zero.");
    if (riskAmount > bal)
      return setFormError(
        "Your risk amount cannot exceed your account balance.",
      );
    if (needsConversion && (rateStatus !== "success" || !rate)) {
      return setFormError(
        rateError || "Wait for the conversion rate to load before calculating.",
      );
    }

    // Pip/point value for one configured standard lot, converted to account currency.
    const conversion = needsConversion ? rate! : 1;
    const valuePerPip =
      selectedInstrument.contractSize * selectedInstrument.pipSize * conversion;
    const standardLots = riskAmount / (sl * valuePerPip);
    setResult({
      riskAmount,
      possibleProfit: riskAmount * reward,
      standardLots,
      miniLots: standardLots * 10,
      microLots: standardLots * 100,
      valuePerPip,
      units: standardLots * selectedInstrument.contractSize,
    });
  };

  const rateLabel =
    rateSource === "provider-bid" ? "Provider bid" : (
      "Indicative reference rate"
    );

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="TradeCalc home">
          <span className="brand-icon">
            <Activity size={19} />
          </span>
          <span>
            Trade<span className="brand-accent">Calc</span>
          </span>
        </a>
        <div className="topbar-right">
          <span className="topbar-caption">POSITION SIZE CALCULATOR</span>
          <button
            className="theme-toggle"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle theme"
          >
            {theme === "light" ?
              <Moon size={16} />
            : <Sun size={16} />}
            <span>{theme === "light" ? "Dark mode" : "Light mode"}</span>
          </button>
        </div>
      </header>

      <section className="intro">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> TRADING TOOLKIT by AbayomiFX
        </div>
        <h1>
          Lot Size <span>Calculator</span>
        </h1>
        <p>
          Calculate your position size, manage risk, and plan your trade with
          precision.
        </p>
      </section>

      <div className="workspace">
        <section className="panel calculator-panel">
          <div className="panel-heading">
            <div className="heading-icon">
              <Calculator size={18} />
            </div>
            <div>
              <h2>Trade parameters</h2>
              <p>Enter the details of your planned trade</p>
            </div>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Account currency</span>
              <div className="select-wrap">
                <select
                  value={accountCurrency}
                  onChange={(e) => {
                    setAccountCurrency(e.target.value);
                    setResult(null);
                  }}
                >
                  {accountCurrencies.map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
            </label>

            <label className="field">
              <span>Account balance</span>
              <div className="input-with-prefix">
                <span>{accountCurrency}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={balance}
                  onChange={(e) => {
                    setBalance(e.target.value);
                    setResult(null);
                  }}
                  placeholder="5000"
                />
              </div>
            </label>

            <div className="field full">
              <span>Risk</span>
              <div className="risk-control">
                <div className="segmented">
                  <button
                    className={riskMode === "percentage" ? "active" : ""}
                    onClick={() => {
                      setRiskMode("percentage");
                      setResult(null);
                    }}
                  >
                    Percentage
                  </button>
                  <button
                    className={riskMode === "amount" ? "active" : ""}
                    onClick={() => {
                      setRiskMode("amount");
                      setResult(null);
                    }}
                  >
                    Fixed amount
                  </button>
                </div>
                <div className="input-with-prefix risk-input">
                  <span>
                    {riskMode === "percentage" ? "%" : accountCurrency}
                  </span>
                  <input
                    placeholder="1"
                    type="number"
                    min="0"
                    step="any"
                    value={riskValue}
                    onChange={(e) => {
                      setRiskValue(e.target.value);
                      setResult(null);
                    }}
                  />
                </div>
              </div>
              <small className="field-hint">
                Amount at risk:{" "}
                <strong>{money(riskAmount, accountCurrency)}</strong>
              </small>
            </div>

            <label className="field">
              <span>Stop loss (pips / points)</span>
              <div className="input-with-suffix">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={stopLoss}
                  onChange={(e) => {
                    setStopLoss(e.target.value);
                    setResult(null);
                  }}
                  placeholder="20"
                />
                <span>
                  {selectedInstrument?.assetClass === "Forex" ?
                    "PIPS"
                  : "POINTS"}
                </span>
              </div>
            </label>

            <div className="field instrument-field">
              <span className="span-label">
                Currency pair / instrument
                {instrumentSearch.length ?
                  <X size={16} onClick={() => setInstrumentSearch("")} />
                : null}
              </span>
              <div className="search-wrap">
                <Search size={16} />
                <input
                  value={instrumentSearch}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setInstrumentSearch(e.target.value);
                    setDropdownOpen(true);
                    setSelectedSymbol("");
                    setResult(null);
                  }}
                  placeholder="Search pairs, metals, oil, indices, stocks..."
                  aria-label="Search instrument"
                />
                {dropdownOpen && (
                  <div className="instrument-dropdown">
                    <div className="filter-tabs">
                      {(
                        [
                          "All",
                          "Forex",
                          "Commodities",
                          "Crypto",
                          "Indices",
                          "Stocks",
                        ] as const
                      ).map((filter) => (
                        <button
                          key={filter}
                          className={assetFilter === filter ? "selected" : ""}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setAssetFilter(filter)}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>
                    <div className="instrument-options">
                      {filteredInstruments.slice(0, 80).map((item) => (
                        <button
                          key={item.symbol}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => chooseInstrument(item)}
                        >
                          <span className="instrument-symbol">
                            {item.symbol}
                          </span>
                          <span className="instrument-name">{item.name}</span>
                          <span className="asset-tag">{item.assetClass}</span>
                        </button>
                      ))}
                      {filteredInstruments.length === 0 && (
                        <div className="no-results">
                          No matching instruments found.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              {selectedInstrument && (
                <small className="field-hint">
                  <span className="asset-dot" /> {selectedInstrument.name} ·{" "}
                  {selectedInstrument.assetClass}
                </small>
              )}
            </div>

            {needsConversion && instrumentSearch.length && (
              <div className="field full conversion-card">
                <div className="conversion-top">
                  <div>
                    <span className="conversion-label">
                      {selectedInstrument?.quoteCurrency}/{accountCurrency}{" "}
                      conversion rate
                    </span>
                    <small>
                      Converts pip/point value into your account currency
                    </small>
                  </div>
                  <span className={`rate-state ${rateStatus}`}>
                    {rateStatus === "loading" ?
                      "Updating"
                    : rateStatus === "success" ?
                      "Available"
                    : rateStatus === "error" ?
                      "Unavailable"
                    : "—"}
                  </span>
                </div>
                <div className="conversion-value">
                  <strong>
                    {rateStatus === "success" && rate ?
                      number(rate, 8)
                    : rateStatus === "loading" ?
                      "Fetching rate…"
                    : "—"}
                  </strong>
                  <span>
                    1 {selectedInstrument?.quoteCurrency} ={" "}
                    {rateStatus === "success" && rate ?
                      `${number(rate, 8)} ${accountCurrency}`
                    : `— ${accountCurrency}`}
                  </span>
                </div>
                {rateStatus === "success" && (
                  <small className="rate-footnote">
                    {rateLabel} ·{" "}
                    {rateTimestamp ?
                      new Date(rateTimestamp).toLocaleString()
                    : ""}
                  </small>
                )}
                {rateStatus === "error" && (
                  <small className="rate-error">{rateError}</small>
                )}
              </div>
            )}

            <label className="field full">
              <span>Take profit (risk : reward)</span>
              <div className="rr-input">
                <span>1 :</span>
                <input
                  placeholder="2"
                  type="number"
                  min="0.01"
                  step="0.1"
                  value={rr}
                  onChange={(e) => {
                    setRr(e.target.value);
                    setResult(null);
                  }}
                />
                <span className="rr-example">e.g. 1 : 2</span>
              </div>
            </label>
          </div>

          {formError && <div className="form-error">{formError}</div>}
          <button
            className="calculate-button"
            onClick={calculate}
            disabled={needsConversion && rateStatus !== "success"}
          >
            <Calculator size={17} /> Calculate lot size
          </button>
          <p className="secure-note">
            {" "}
            <Check size={13} /> Calculations are performed locally in your
            browser
          </p>
        </section>

        <aside className="panel results-panel">
          <div className="panel-heading">
            <div className="heading-icon result-icon">
              <TrendingUp size={18} />
            </div>
            <div>
              <h2>Calculation results</h2>
              <p>Your trade breakdown</p>
            </div>
          </div>

          {!result ?
            <div className="empty-results">
              <div className="empty-icon">
                <ArrowDownUp size={24} />
              </div>
              <h3>Ready when you are</h3>
              <p>
                Enter your trade parameters and calculate to see your position
                size and potential reward.
              </p>
              <div className="preview-row">
                <span>Amount at risk</span>
                <strong>{money(riskAmount || 0, accountCurrency)}</strong>
              </div>
              <div className="preview-row">
                <span>Take profit</span>
                <strong>1 : {number(Number(rr) || 0, 2)}</strong>
              </div>
            </div>
          : <div className="result-content">
              <div className="risk-summary">
                <span>AMOUNT AT RISK</span>
                <strong>{money(result.riskAmount, accountCurrency)}</strong>
                <small>
                  {riskMode === "percentage" ?
                    `${riskValue}% of account balance`
                  : "Fixed risk amount"}
                </small>
              </div>
              <div className="profit-summary">
                <div>
                  <span>Possible profit</span>
                  <small>At 1 : {number(Number(rr), 2)} risk-to-reward</small>
                </div>
                <strong>{money(result.possibleProfit, accountCurrency)}</strong>
              </div>
              <div className="lot-section">
                <div className="lot-heading">
                  <h3>Position size</h3>
                  <span>Calculated volume</span>
                </div>
                <div className="lot-row featured">
                  <div>
                    <b>Standard lots</b>
                    <small>
                      {selectedInstrument?.assetClass === "Forex" ?
                        "100,000 base units per standard lot"
                      : `${number(selectedInstrument?.contractSize ?? 1, 4)} contract units per standard lot · broker-dependent`
                      }
                    </small>
                  </div>
                  <strong>{number(result.standardLots, 4)}</strong>
                </div>
                <div className="lot-row">
                  <div>
                    <b>Mini lots</b>
                    <small>0.1 standard lot</small>
                  </div>
                  <strong>{number(result.miniLots, 3)}</strong>
                </div>
                <div className="lot-row">
                  <div>
                    <b>Micro lots</b>
                    <small>0.01 standard lot</small>
                  </div>
                  <strong>{number(result.microLots, 2)}</strong>
                </div>
              </div>
              <div className="calculation-details">
                <div>
                  <span>Value per pip / point (1 standard lot)</span>
                  <strong>{money(result.valuePerPip, accountCurrency)}</strong>
                </div>
                <div>
                  <span>Approx. units / contracts</span>
                  <strong>{number(result.units, 0)}</strong>
                </div>
                {needsConversion && (
                  <div>
                    <span>
                      {selectedInstrument?.quoteCurrency}/{accountCurrency} rate
                    </span>
                    <strong>{number(rate || 0, 8)}</strong>
                  </div>
                )}
              </div>
              <button className="reset-button" onClick={() => setResult(null)}>
                Edit trade parameters
              </button>
            </div>
          }
          <div className="risk-disclaimer">
            {" "}
            <span>ⓘ</span> Results are estimates. Commodity, crypto, index and
            stock contract sizes and tick values vary by broker. Verify contract
            size, minimum volume and price-point convention before placing a
            trade.
          </div>
        </aside>
      </div>
      <footer>
        TRADECALC <span>·</span> PLAN THE RISK BEFORE THE TRADE
      </footer>
      {dropdownOpen && (
        <button
          className="dropdown-backdrop"
          aria-label="Close instrument list"
          onClick={() => setDropdownOpen(false)}
        />
      )}
    </main>
  );
}

export default App;
