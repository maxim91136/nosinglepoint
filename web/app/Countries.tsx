// Country level: in which countries the hosting providers of Bitcoin nodes
// and Tor relays are registered, and how few countries hold half.

import type { CountrySide, NetworkData } from "./networkData";
import Fold from "./Fold";
import "./countries.css";

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
})();

function country(cc: string): string {
  try {
    return regionNames?.of(cc) ?? cc;
  } catch {
    return cc;
  }
}

function listNames(codes: string[]): string {
  // "the United States", "the Netherlands", "the United Kingdom"
  const names = codes.map((cc) => (["US", "NL", "GB", "AE", "CZ"].includes(cc) ? `the ${country(cc)}` : country(cc)));
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function Column({ name, unit, side, dot }: { name: string; unit: string; side: CountrySide; dot: string }) {
  const max = side.top[0]?.share ?? 1;
  let acc = 0;
  return (
    <div className="ctry-col">
      <div className="ctry-head">
        <span className={`dot ${dot}`} /> {name}
      </div>
      <div className="ctry-big num">{side.nakamoto}</div>
      <p className="ctry-big-label">
        {side.nakamoto === 1 ? "country holds" : "countries hold"} more than half of the {unit}, spread over{" "}
        {side.countries} countries in total
      </p>
      <ol className="ctry-list">
        {side.top.map((c, i) => {
          acc += c.share;
          const inHalf = acc - c.share <= 50;
          return (
            <li key={c.cc} className={inHalf && i < side.nakamoto ? "is-half" : undefined}>
              <span className="ctry-name">{country(c.cc)}</span>
              <span className="ctry-bar" aria-hidden="true">
                <span style={{ width: `${(c.share / max) * 100}%` }} className={dot.replace("dot-", "bar-")} />
              </span>
              <span className="ctry-share num">{c.share.toLocaleString("en-US", { maximumFractionDigits: 1 })}%</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function Countries({ data }: { data: NetworkData }) {
  const c = data.countries;
  if (!c) return null;
  const btcHalf = c.bitcoin.top.slice(0, c.bitcoin.nakamoto).map((x) => x.cc);
  const torHalf = c.tor.top.slice(0, c.tor.nakamoto).map((x) => x.cc);
  const same = btcHalf.length === torHalf.length && btcHalf.every((x) => torHalf.includes(x));

  return (
    <Fold id="countries" title="Which countries" summary={same ? `${listNames(btcHalf).replace(/^the /, "The ")} hold half of both` : `${btcHalf.length} countries for Bitcoin, ${torHalf.length} for Tor`}>
      <div className="wrap section-grid">
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="countries-title">Which countries</h2>
            <p>
              {same
                ? `${listNames(btcHalf).replace(/^the /, "The ")} alone host more than half of both networks.`
                : `More than half of Bitcoin sits in ${listNames(btcHalf)}; more than half of Tor in ${listNames(torHalf)}.`}{" "}
              One government, one court order or one law can reach everything hosted there.
            </p>
            <p className="ctry-method">
              Each hosting provider is counted in the country most of its IP addresses are registered in. Highlighted
              rows are the countries that together pass half.
            </p>
          </div>
        </div>
        <div className="stage ctry-grid">
          <Column name="Bitcoin" unit="nodes with a visible host" side={c.bitcoin} dot="dot-btc" />
          <Column name="Tor" unit="relays" side={c.tor} dot="dot-tor" />
        </div>
      </div>
    </Fold>
  );
}
