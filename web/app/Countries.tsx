// Country level: in which countries the hosting providers of Bitcoin nodes
// and Tor relays are registered, and how few countries hold half.

import type { CountrySide, NetworkData } from "./networkData";
import Fold from "./Fold";
import { fmtDec, useLang, type Lang } from "./lang";
import "./countries.css";

const regionNames = (lang: Lang) => {
  try {
    return new Intl.DisplayNames([lang], { type: "region", style: lang === "de" ? "short" : "long" });
  } catch {
    return null;
  }
};

function country(cc: string, lang: Lang): string {
  try {
    return regionNames(lang)?.of(cc) ?? cc;
  } catch {
    return cc;
  }
}

function listNames(codes: string[], lang: Lang): string {
  if (lang === "de") {
    // Bare names, no articles: German case endings ("in den Niederlanden") would need a table per country.
    const names = codes.map((cc) => country(cc, lang));
    if (names.length <= 1) return names.join("");
    return `${names.slice(0, -1).join(", ")} und ${names.at(-1)}`;
  }
  // "the United States", "the Netherlands", "the United Kingdom"
  const names = codes.map((cc) => (["US", "NL", "GB", "AE", "CZ"].includes(cc) ? `the ${country(cc, lang)}` : country(cc, lang)));
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function Column({ name, unit, side, dot, lang }: { name: string; unit: string; side: CountrySide; dot: string; lang: Lang }) {
  const max = side.top[0]?.share ?? 1;
  let acc = 0;
  return (
    <div className="ctry-col">
      <div className="ctry-head">
        <span className={`dot ${dot}`} /> {name}
      </div>
      <div className="ctry-big num">{side.nakamoto}</div>
      <p className="ctry-big-label">
        {lang === "de"
          ? `${side.nakamoto === 1 ? "Land hält" : "Länder halten"} mehr als die Hälfte der ${unit}, verteilt auf insgesamt ${side.countries} Länder`
          : `${side.nakamoto === 1 ? "country holds" : "countries hold"} more than half of the ${unit}, spread over ${side.countries} countries in total`}
      </p>
      <ol className="ctry-list">
        {side.top.map((c, i) => {
          acc += c.share;
          const inHalf = acc - c.share <= 50;
          return (
            <li key={c.cc} className={inHalf && i < side.nakamoto ? "is-half" : undefined}>
              <span className="ctry-name">{country(c.cc, lang)}</span>
              <span className="ctry-bar" aria-hidden="true">
                <span style={{ width: `${(c.share / max) * 100}%` }} className={dot.replace("dot-", "bar-")} />
              </span>
              <span className="ctry-share num">{fmtDec(c.share, lang, 1)}{lang === "de" ? "\u00a0%" : "%"}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function Countries({ data }: { data: NetworkData }) {
  const lang = useLang();
  const de = lang === "de";
  const c = data.countries;
  if (!c) return null;
  const btcHalf = c.bitcoin.top.slice(0, c.bitcoin.nakamoto).map((x) => x.cc);
  const torHalf = c.tor.top.slice(0, c.tor.nakamoto).map((x) => x.cc);
  const same = btcHalf.length === torHalf.length && btcHalf.every((x) => torHalf.includes(x));

  return (
    <Fold id="countries" title={de ? "Welche Länder" : "Which countries"} summary={same ? (de ? `${listNames(btcHalf, lang)} halten die Hälfte beider Netze` : `${listNames(btcHalf, lang).replace(/^the /, "The ")} hold half of both`) : de ? `${btcHalf.length} Länder bei Bitcoin, ${torHalf.length} bei Tor` : `${btcHalf.length} countries for Bitcoin, ${torHalf.length} for Tor`}>
      <div className="wrap section-grid">
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="countries-title">{de ? "Welche Länder" : "Which countries"}</h2>
            <p>
              {de
                ? same
                  ? `${listNames(btcHalf, lang)} beherbergen allein mehr als die Hälfte beider Netze.`
                  : `Mehr als die Hälfte von Bitcoin liegt bei Hostern in diesen Ländern: ${listNames(btcHalf, lang)}. Bei Tor sind es: ${listNames(torHalf, lang)}.`
                : same
                  ? `${listNames(btcHalf, lang).replace(/^the /, "The ")} alone host more than half of both networks.`
                  : `More than half of Bitcoin sits in ${listNames(btcHalf, lang)}; more than half of Tor in ${listNames(torHalf, lang)}.`}{" "}
              {de
                ? "Eine Regierung, ein Gerichtsbeschluss oder ein Gesetz kann alles erreichen, was dort gehostet wird."
                : "One government, one court order or one law can reach everything hosted there."}
            </p>
            <p className="ctry-method">
              {de
                ? "Jeder Hoster zählt in dem Land, in dem die meisten seiner IP-Adressen registriert sind. Hervorgehobene Zeilen sind die Länder, die zusammen über die Hälfte kommen."
                : "Each hosting provider is counted in the country most of its IP addresses are registered in. Highlighted rows are the countries that together pass half."}
            </p>
          </div>
        </div>
        <div className="stage ctry-grid">
          <Column name="Bitcoin" unit={de ? "Knoten mit sichtbarem Hoster" : "nodes with a visible host"} side={c.bitcoin} dot="dot-btc" lang={lang} />
          <Column name="Tor" unit={de ? "Relays" : "relays"} side={c.tor} dot="dot-tor" lang={lang} />
        </div>
      </div>
    </Fold>
  );
}
