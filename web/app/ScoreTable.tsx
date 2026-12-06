// Today's scores as a head-to-head comparison of Bitcoin and Tor, with the
// 7-day average beside each value and a few supporting facts underneath.

import type { NetworkData, NetworkNode, Side } from "./networkData";
import Fold from "./Fold";
import "./scores.css";

function fmt(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function fmtAvg(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function fmtPct(n: number): string {
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;
}

function longDate(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Readable host name: curated name, registered AS name, category, then the bare ASN. */
function hostLabel(node: NetworkNode): string {
  if (node.providerName) return node.providerName;
  if (node.asName) return node.asName;
  if (node.category !== "Unknown") return node.category;
  return node.asn;
}

const count = (n: NetworkNode, side: Side) => (side === "bitcoin" ? n.bitcoinCount : n.torCount);

function topHost(nodes: NetworkNode[], side: Side) {
  let best: NetworkNode | null = null;
  let total = 0;
  for (const n of nodes) {
    total += count(n, side);
    if (!best || count(n, side) > count(best, side)) best = n;
  }
  return best ? { name: hostLabel(best), asn: best.asn, share: total > 0 ? (count(best, side) / total) * 100 : 0 } : null;
}

function distinct(nodes: NetworkNode[], side: Side, key: "asn" | "country"): number {
  const set = new Set<string>();
  for (const n of nodes) {
    if (count(n, side) <= 0) continue;
    const v = key === "asn" ? n.asn : n.country;
    if (v !== "??") set.add(v);
  }
  return set.size;
}

/** Name linked to the provider's own page when it has one. */
function HostLink({ data, asn, name }: { data: NetworkData; asn: string; name: string }) {
  return data.hostSlugs?.includes(asn.toLowerCase()) ? <a href={`/hosts/${asn.toLowerCase()}`}>{name}</a> : <>{name}</>;
}

interface Metric {
  name: string;
  what: string;
  direction: string;
  btc: number;
  btcAvg: number;
  tor: number;
  torAvg: number;
}

function MetricRow({ m, showAvg }: { m: Metric; showAvg: boolean }) {
  return (
    <div className="score-row">
      <div className="score-label">
        <div className="score-name">{m.name}</div>
        <div className="score-what">{m.what}</div>
        <div className="score-direction">{m.direction}</div>
      </div>
      {(
        [
          ["Bitcoin", m.btc, m.btcAvg, "btc"],
          ["Tor", m.tor, m.torAvg, "tor"],
        ] as const
      ).map(([name, v, avg, key]) => (
        <div key={key} className={`score-value score-${key}`}>
          <span className="score-net">
            <span className={`dot dot-${key}`} />
            {name}
          </span>
          <span className="score-big num">{fmt(v)}</span>
          {showAvg && <span className="score-avg num">7-day average {fmtAvg(avg)}</span>}
        </div>
      ))}
    </div>
  );
}

export default function ScoreTable({ data }: { data: NetworkData }) {
  const showAvg = data.rollingAverage.window_days > 1;
  const ra = data.rollingAverage;

  const network: Metric[] = [
    {
      name: "Nakamoto coefficient, network",
      what: "Fewest mining pools (Bitcoin) or relay families (Tor) that together hold more than half.",
      direction: "Higher is more spread out.",
      btc: data.bitcoin.nakamoto_network,
      btcAvg: ra.bitcoin.avg_nakamoto_network,
      tor: data.tor.nakamoto_network,
      torAvg: ra.tor.avg_nakamoto_network,
    },
  ];
  const hosting: Metric[] = [
    {
      name: "Nakamoto coefficient, hosting",
      what: "Fewest hosting providers that together run more than half of the nodes or relays.",
      direction: "Higher is more spread out.",
      btc: data.bitcoin.nakamoto_infra,
      btcAvg: ra.bitcoin.avg_nakamoto_infra,
      tor: data.tor.nakamoto_infra,
      torAvg: ra.tor.avg_nakamoto_infra,
    },
    {
      name: "Concentration (HHI), hosting",
      what: "How concentrated hosting is across all providers, from 0 to 10,000 (one provider).",
      direction: "Lower is more spread out.",
      btc: data.bitcoin.hhi_infra,
      btcAvg: ra.bitcoin.avg_hhi_infra,
      tor: data.tor.hhi_infra,
      torAvg: ra.tor.avg_hhi_infra,
    },
  ];

  const btcTop = topHost(data.nodes, "bitcoin");
  const torTop = topHost(data.nodes, "tor");
  const shared = data.connections[0] ? data.nodes.find((n) => n.asn === data.connections[0]!.asn) : undefined;

  return (
    <Fold id="scores" title="Today’s scores" summary={`Bitcoin ${data.bitcoin.nakamoto_infra}, Tor ${data.tor.nakamoto_infra}: providers that hold half`}>
      <div className="wrap section-grid">
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="scores-title">Today’s scores</h2>
            <p>
              Snapshot of {longDate(data.snapshot_date)}. Two levels: who controls each protocol, and which companies
              host the computers it runs on.
            </p>
            {data.bitcoin.stale_since && (
              <p className="score-stale">
                Bitcoin node data could not be fetched today, so the hosting values are carried over from{" "}
                {longDate(data.bitcoin.stale_since)}. The mining score is current.
              </p>
            )}
          </div>
        </div>

        <div className="stage">
          <h3 className="score-group">Who controls the protocol</h3>
          {network.map((m) => (
            <MetricRow key={m.name} m={m} showAvg={showAvg} />
          ))}
          <h3 className="score-group">Who hosts the computers</h3>
          {hosting.map((m) => (
            <MetricRow key={m.name} m={m} showAvg={showAvg} />
          ))}

          <details className="score-more">
            <summary className="btn">More figures: counts, largest hosts, countries</summary>
          <table className="score-facts">
            <caption className="sr-only">Supporting facts</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Fact</span>
                </th>
                <th scope="col">
                  <span className="dot dot-btc" /> Bitcoin
                </th>
                <th scope="col">
                  <span className="dot dot-tor" /> Tor
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Counted today</th>
                <td className="num">
                  {fmt(data.bitcoin.node_count)} nodes
                  {data.bitcoin.resolved_count !== undefined && (
                    <span className="fact-sub">{fmt(data.bitcoin.resolved_count)} with a visible host</span>
                  )}
                </td>
                <td className="num">{fmt(data.tor.relay_count)} relays</td>
              </tr>
              <tr>
                <th scope="row">Largest host</th>
                <td>
                  {btcTop && <HostLink data={data} asn={btcTop.asn} name={btcTop.name} />}
                  <span className="fact-sub num">{btcTop && fmtPct(btcTop.share)}</span>
                </td>
                <td>
                  {torTop && <HostLink data={data} asn={torTop.asn} name={torTop.name} />}
                  <span className="fact-sub num">{torTop && fmtPct(torTop.share)}</span>
                </td>
              </tr>
              <tr>
                <th scope="row">Hosting providers</th>
                <td className="num">{fmt(distinct(data.nodes, "bitcoin", "asn"))}</td>
                <td className="num">{fmt(distinct(data.nodes, "tor", "asn"))}</td>
              </tr>
              <tr>
                <th scope="row">Countries</th>
                <td className="num">{fmt(distinct(data.nodes, "bitcoin", "country"))}</td>
                <td className="num">{fmt(distinct(data.nodes, "tor", "country"))}</td>
              </tr>
            </tbody>
          </table>
          </details>

          {shared && (
            <p className="score-shared">
              <span className="legend-line" aria-hidden="true" />
              <span>
                The provider that matters most to both networks together is <strong><HostLink data={data} asn={shared.asn} name={hostLabel(shared)} /></strong>, with{" "}
                {fmt(shared.bitcoinCount)} Bitcoin nodes and {fmt(shared.torCount)} Tor relays.
              </span>
            </p>
          )}

          <p className="score-sources">
            Sources: <a href="https://bitnodes.io">bitnodes.io</a> (Bitcoin nodes),{" "}
            <a href="https://mempool.space">mempool.space</a> (mining pools),{" "}
            <a href="https://metrics.torproject.org">Tor Project Onionoo</a> (relays),{" "}
            <a href="https://www.team-cymru.com/ip-asn-mapping">Team Cymru</a> (IP to ASN).
          </p>
        </div>
      </div>
    </Fold>
  );
}
