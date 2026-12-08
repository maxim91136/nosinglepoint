// Third network: Lightning nodes by hosting provider (mempool.space), and how
// many of its largest providers also carry Bitcoin nodes and Tor relays.

import type { LightningSummary } from "./networkData";
import Fold from "./Fold";
import { fmtDec, fmtInt, useLang } from "./lang";
import "./lightning.css";

export default function Lightning({ l }: { l: LightningSummary }) {
  const lang = useLang();
  const de = lang === "de";
  const fmt = (n: number) => fmtInt(n, lang);
  const pc = (n: number) => `${fmtDec(n, lang, 1)}${de ? "\u00a0%" : "%"}`;
  const max = l.top[0]?.share ?? 1;
  const inAll = l.top.filter((h) => h.bitcoinNodes > 0 && h.torRelays > 0).length;
  // Providers with many nodes but almost no channel capacity distort the node count.
  const hollow = l.top.filter((h) => h.share >= 3 && h.capacityShare < 0.1).map((h) => h.name);

  return (
    <Fold id="lightning" title={de ? "Ein drittes Netz: Lightning" : "A third network: Lightning"} summary={de ? `${l.nakamoto_capacity} Hoster halten die Hälfte des Geldes` : `${l.nakamoto_capacity} providers hold half of the money`}>
      <div className="wrap section-grid" style={{ ["--net" as string]: "var(--ln)" }}>
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="lightning-title">{de ? "Ein drittes Netz: Lightning" : "A third network: Lightning"}</h2>
            <p>
              {de
                ? `Lightning ist das Zahlungsnetz, das auf Bitcoin aufbaut. Auch seine Knoten laufen auf gemieteten Servern. ${inAll === 0 ? "Keiner" : `${inAll} von ${l.top.length}`} der größten Hoster ${inAll <= 1 ? "betreibt" : "betreiben"} auch Bitcoin-Knoten und Tor-Relays.`
                : `Lightning is the payment network built on top of Bitcoin. Its nodes also rent servers, and ${inAll === 0 ? "none" : `${inAll} of its ${l.top.length}`} largest hosting providers also run Bitcoin nodes and Tor relays.`}
            </p>
            <p className="lt-method">
              {de ? (
                <>
                  {fmt(l.node_count)} Lightning-Knoten mit sichtbarem Hoster, gezählt von{" "}
                  <a href="https://mempool.space/lightning">mempool.space</a>. Etwa {fmtDec(l.tor_capacity_share, lang, 1)}&nbsp;% der
                  Kanal-Kapazität liegt auf reinen Tor-Knoten ohne sichtbaren Hoster. Täglich erfasst seit Dezember 2026.
                </>
              ) : (
                <>
                  {fmt(l.node_count)} Lightning nodes with a visible host, as counted by{" "}
                  <a href="https://mempool.space/lightning">mempool.space</a>. About {l.tor_capacity_share}% of the
                  channel capacity sits on Tor-only nodes with no visible host. Collected daily since December 2026.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="stage">
          <div className="lt-figures">
            <div>
              <div className="lt-big num">{l.nakamoto_capacity}</div>
              <p>{de ? "Hoster halten mehr als die Hälfte der Kanal-Kapazität, also des Geldes im Netz" : "hosting providers hold more than half of the channel capacity, the money in the network"}</p>
            </div>
            <div>
              <div className="lt-big num">{l.nakamoto_infra}</div>
              <p>{de ? "Hoster betreiben mehr als die Hälfte der Knoten" : "hosting providers run more than half of the nodes"}</p>
            </div>
            <div>
              <div className="lt-big num">{fmt(l.hhi_infra)}</div>
              <p>{de ? `Konzentration (HHI) über ${fmt(l.providers)} Hoster, von 0 bis 10.000` : `concentration (HHI) across ${fmt(l.providers)} providers, from 0 to 10,000`}</p>
            </div>
          </div>

          <table className="lt-table">
            <caption className="sr-only">{de ? "Größte Hoster von Lightning-Knoten" : "Largest hosting providers of Lightning nodes"}</caption>
            <thead>
              <tr>
                <th scope="col">{de ? "Hoster" : "Provider"}</th>
                <th scope="col" className="r">
                  {de ? "Lightning-Knoten" : "Lightning nodes"}
                </th>
                <th scope="col" className="lt-bar-col">
                  <span className="sr-only">{de ? "Anteil" : "Share"}</span>
                </th>
                <th scope="col" className="r">
                  {de ? "Kapazität" : "Capacity"}
                </th>
                <th scope="col" className="r">
                  {de ? "Betreibt auch" : "Also hosts"}
                </th>
              </tr>
            </thead>
            <tbody>
              {l.top.map((h) => (
                <tr key={h.asn}>
                  <th scope="row" title={h.asn}>
                    {h.name}
                  </th>
                  <td className="num r">
                    {fmt(h.nodes)}
                    <span className="lt-sub">{pc(h.share)}</span>
                  </td>
                  <td className="lt-bar-col" aria-hidden="true">
                    <span className="lt-bar">
                      <span style={{ width: `${(h.share / max) * 100}%` }} />
                    </span>
                  </td>
                  <td className="num r">{h.capacityShare < 0.1 ? (de ? "<0,1\u00a0%" : "<0.1%") : pc(h.capacityShare)}</td>
                  <td className="r lt-also">
                    {h.bitcoinNodes > 0 && (
                      <span>
                        <span className="dot dot-btc" /> {fmt(h.bitcoinNodes)}
                      </span>
                    )}
                    {h.torRelays > 0 && (
                      <span>
                        <span className="dot dot-tor" /> {fmt(h.torRelays)}
                      </span>
                    )}
                    {h.bitcoinNodes === 0 && h.torRelays === 0 && <span className="muted-txt">{de ? "keines" : "neither"}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {hollow.length > 0 && (
            <p className="lt-note lt-hollow">
              {de
                ? `${hollow.join(", ").replace(/, ([^,]*)$/, " und $1")} ${hollow.length === 1 ? "betreibt" : "betreiben"} viele Knoten, ${hollow.length === 1 ? "hält" : "halten"} aber kaum Kanal-Kapazität. Aussagekräftiger ist daher die Kapazität.`
                : `${hollow.join(", ").replace(/, ([^,]*)$/, " and $1")} ${hollow.length === 1 ? "runs" : "run"} many nodes but${hollow.length === 1 ? " holds" : " hold"} almost no channel capacity, so the capacity figure is the more telling one.`}
            </p>
          )}
          <p className="lt-note">
            {de ? "„Betreibt auch“" : "“Also hosts”"}: {de ? "Bitcoin-Knoten" : "Bitcoin nodes"} (<span className="dot dot-btc" />) {de ? "und Tor-Relays" : "and Tor relays"} (
            <span className="dot dot-tor" />) {de ? "beim selben Hoster heute. Kapazität: Anteil an der Kanal-Kapazität auf Knoten mit sichtbarem Hoster." : "at the same provider today. Capacity: share of channel capacity on nodes with a visible host."}
          </p>
        </div>
      </div>
    </Fold>
  );
}
