// Third network: Lightning nodes by hosting provider (mempool.space), and how
// many of its largest providers also carry Bitcoin nodes and Tor relays.

import type { LightningSummary } from "./networkData";
import Fold from "./Fold";
import "./lightning.css";

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

export default function Lightning({ l }: { l: LightningSummary }) {
  const max = l.top[0]?.share ?? 1;
  const inAll = l.top.filter((h) => h.bitcoinNodes > 0 && h.torRelays > 0).length;
  // Providers with many nodes but almost no channel capacity distort the node count.
  const hollow = l.top.filter((h) => h.share >= 3 && h.capacityShare < 0.1).map((h) => h.name);

  return (
    <Fold id="lightning" title="A third network: Lightning" summary={`${l.nakamoto_capacity} providers hold half of the money`}>
      <div className="wrap section-grid" style={{ ["--net" as string]: "var(--ln)" }}>
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="lightning-title">A third network: Lightning</h2>
            <p>
              Lightning is the payment network built on top of Bitcoin. Its nodes also rent servers, and{" "}
              {inAll === 0
                ? "none"
                : `${inAll} of its ${l.top.length}`}{" "}
              largest hosting providers also run Bitcoin nodes and Tor relays.
            </p>
            <p className="lt-method">
              {fmt(l.node_count)} Lightning nodes with a visible host, as counted by{" "}
              <a href="https://mempool.space/lightning">mempool.space</a>. About {l.tor_capacity_share}% of the
              channel capacity sits on Tor-only nodes with no visible host. Collected daily since December 2026.
            </p>
          </div>
        </div>

        <div className="stage">
          <div className="lt-figures">
            <div>
              <div className="lt-big num">{l.nakamoto_capacity}</div>
              <p>hosting providers hold more than half of the channel capacity, the money in the network</p>
            </div>
            <div>
              <div className="lt-big num">{l.nakamoto_infra}</div>
              <p>hosting providers run more than half of the nodes</p>
            </div>
            <div>
              <div className="lt-big num">{fmt(l.hhi_infra)}</div>
              <p>concentration (HHI) across {fmt(l.providers)} providers, from 0 to 10,000</p>
            </div>
          </div>

          <table className="lt-table">
            <caption className="sr-only">Largest hosting providers of Lightning nodes</caption>
            <thead>
              <tr>
                <th scope="col">Provider</th>
                <th scope="col" className="r">
                  Lightning nodes
                </th>
                <th scope="col" className="lt-bar-col">
                  <span className="sr-only">Share</span>
                </th>
                <th scope="col" className="r">
                  Capacity
                </th>
                <th scope="col" className="r">
                  Also hosts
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
                    <span className="lt-sub">{h.share}%</span>
                  </td>
                  <td className="lt-bar-col" aria-hidden="true">
                    <span className="lt-bar">
                      <span style={{ width: `${(h.share / max) * 100}%` }} />
                    </span>
                  </td>
                  <td className="num r">{h.capacityShare < 0.1 ? "<0.1%" : `${h.capacityShare}%`}</td>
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
                    {h.bitcoinNodes === 0 && h.torRelays === 0 && <span className="muted-txt">neither</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {hollow.length > 0 && (
            <p className="lt-note lt-hollow">
              {hollow.join(", ").replace(/, ([^,]*)$/, " and $1")} {hollow.length === 1 ? "runs" : "run"} many nodes but
              {hollow.length === 1 ? " holds" : " hold"} almost no channel capacity, so the capacity figure is the more
              telling one.
            </p>
          )}
          <p className="lt-note">
            “Also hosts”: Bitcoin nodes (<span className="dot dot-btc" />) and Tor relays (
            <span className="dot dot-tor" />) at the same provider today. Capacity: share of channel capacity on nodes with a visible host.
          </p>
        </div>
      </div>
    </Fold>
  );
}
