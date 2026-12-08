// Today's scores as a head-to-head comparison of Bitcoin and Tor, with the
// 7-day average beside each value and a few supporting facts underneath.

import type { NetworkData, NetworkNode, Side } from "./networkData";
import Fold from "./Fold";
import { fmtDec, fmtInt, fmtLongDate, useLang, type Lang } from "./lang";
import "./scores.css";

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

function MetricRow({ m, showAvg, lang }: { m: Metric; showAvg: boolean; lang: Lang }) {
  const fmt = (n: number) => fmtInt(n, lang);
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
          {showAvg && <span className="score-avg num">{lang === "de" ? "7-Tage-Schnitt" : "7-day average"} {fmtDec(avg, lang, 1, 1)}</span>}
        </div>
      ))}
    </div>
  );
}

export default function ScoreTable({ data }: { data: NetworkData }) {
  const lang = useLang();
  const de = lang === "de";
  const fmt = (n: number) => fmtInt(n, lang);
  const fmtPct = (n: number) => `${fmtDec(n, lang, 1)}${de ? "\u00a0%" : "%"}`;
  const longDate = (iso: string) => fmtLongDate(iso, lang);
  const showAvg = data.rollingAverage.window_days > 1;
  const ra = data.rollingAverage;

  const network: Metric[] = [
    {
      name: de ? "Nakamoto-Koeffizient, Netz" : "Nakamoto coefficient, network",
      what: de ? "Wie wenige Mining-Pools (Bitcoin) oder Relay-Familien (Tor) zusammen mehr als die Hälfte halten." : "Fewest mining pools (Bitcoin) or relay families (Tor) that together hold more than half.",
      direction: de ? "Höher heißt breiter verteilt." : "Higher is more spread out.",
      btc: data.bitcoin.nakamoto_network,
      btcAvg: ra.bitcoin.avg_nakamoto_network,
      tor: data.tor.nakamoto_network,
      torAvg: ra.tor.avg_nakamoto_network,
    },
  ];
  const hosting: Metric[] = [
    {
      name: de ? "Nakamoto-Koeffizient, Hosting" : "Nakamoto coefficient, hosting",
      what: de ? "Wie wenige Hoster zusammen mehr als die Hälfte der Knoten oder Relays betreiben." : "Fewest hosting providers that together run more than half of the nodes or relays.",
      direction: de ? "Höher heißt breiter verteilt." : "Higher is more spread out.",
      btc: data.bitcoin.nakamoto_infra,
      btcAvg: ra.bitcoin.avg_nakamoto_infra,
      tor: data.tor.nakamoto_infra,
      torAvg: ra.tor.avg_nakamoto_infra,
    },
    {
      name: de ? "Konzentration (HHI), Hosting" : "Concentration (HHI), hosting",
      what: de ? "Wie stark sich das Hosting bei einzelnen Hostern bündelt, von 0 bis 10.000 (ein einziger Hoster)." : "How concentrated hosting is across all providers, from 0 to 10,000 (one provider).",
      direction: de ? "Niedriger heißt breiter verteilt." : "Lower is more spread out.",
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
    <Fold id="scores" title={de ? "Die Werte von heute" : "Today’s scores"} summary={de ? `Bitcoin ${data.bitcoin.nakamoto_infra}, Tor ${data.tor.nakamoto_infra}: Hoster für die Hälfte` : `Bitcoin ${data.bitcoin.nakamoto_infra}, Tor ${data.tor.nakamoto_infra}: providers that hold half`}>
      <div className="wrap section-grid">
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="scores-title">{de ? "Die Werte von heute" : "Today’s scores"}</h2>
            <p>
              {de
                ? `Stand vom ${longDate(data.snapshot_date)}. Zwei Ebenen: wer das Protokoll kontrolliert und bei welchen Firmen die Rechner laufen.`
                : `Snapshot of ${longDate(data.snapshot_date)}. Two levels: who controls each protocol, and which companies host the computers it runs on.`}
            </p>
            {data.bitcoin.stale_since && (
              <p className="score-stale">
                {de
                  ? `Die Bitcoin-Knotendaten ließen sich heute nicht abrufen. Die Hosting-Werte stammen daher vom ${longDate(data.bitcoin.stale_since)}. Der Mining-Wert ist aktuell.`
                  : `Bitcoin node data could not be fetched today, so the hosting values are carried over from ${longDate(data.bitcoin.stale_since)}. The mining score is current.`}
              </p>
            )}
          </div>
        </div>

        <div className="stage">
          <h3 className="score-group">{de ? "Wer das Protokoll kontrolliert" : "Who controls the protocol"}</h3>
          {network.map((m) => (
            <MetricRow key={m.name} m={m} showAvg={showAvg} lang={lang} />
          ))}
          <h3 className="score-group">{de ? "Wer die Rechner hostet" : "Who hosts the computers"}</h3>
          {hosting.map((m) => (
            <MetricRow key={m.name} m={m} showAvg={showAvg} lang={lang} />
          ))}

          <details className="score-more">
            <summary className="btn">{de ? "Weitere Zahlen: Anzahl, größte Hoster, Länder" : "More figures: counts, largest hosts, countries"}</summary>
          <table className="score-facts">
            <caption className="sr-only">{de ? "Weitere Kennzahlen" : "Supporting facts"}</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{de ? "Kennzahl" : "Fact"}</span>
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
                <th scope="row">{de ? "Heute gezählt" : "Counted today"}</th>
                <td className="num">
                  {fmt(data.bitcoin.node_count)} {de ? "Knoten" : "nodes"}
                  {data.bitcoin.resolved_count !== undefined && (
                    <span className="fact-sub">{fmt(data.bitcoin.resolved_count)} {de ? "mit sichtbarem Hoster" : "with a visible host"}</span>
                  )}
                </td>
                <td className="num">{fmt(data.tor.relay_count)} Relays</td>
              </tr>
              <tr>
                <th scope="row">{de ? "Größter Hoster" : "Largest host"}</th>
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
                <th scope="row">{de ? "Hoster" : "Hosting providers"}</th>
                <td className="num">{fmt(distinct(data.nodes, "bitcoin", "asn"))}</td>
                <td className="num">{fmt(distinct(data.nodes, "tor", "asn"))}</td>
              </tr>
              <tr>
                <th scope="row">{de ? "Länder" : "Countries"}</th>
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
                {de ? "Der Hoster, der beiden Netzen zusammen am wichtigsten ist, ist " : "The provider that matters most to both networks together is "}
                <strong><HostLink data={data} asn={shared.asn} name={hostLabel(shared)} /></strong>
                {de
                  ? ` mit ${fmt(shared.bitcoinCount)} Bitcoin-Knoten und ${fmt(shared.torCount)} Tor-Relays.`
                  : `, with ${fmt(shared.bitcoinCount)} Bitcoin nodes and ${fmt(shared.torCount)} Tor relays.`}
              </span>
            </p>
          )}

          <p className="score-sources">
            {de ? "Quellen" : "Sources"}: <a href="https://bitnodes.io">bitnodes.io</a> ({de ? "Bitcoin-Knoten" : "Bitcoin nodes"}),{" "}
            <a href="https://mempool.space">mempool.space</a> ({de ? "Mining-Pools" : "mining pools"}),{" "}
            <a href="https://metrics.torproject.org">Tor Project Onionoo</a> (Relays),{" "}
            <a href="https://www.team-cymru.com/ip-asn-mapping">Team Cymru</a> ({de ? "IP zu ASN" : "IP to ASN"}).
          </p>
        </div>
      </div>
    </Fold>
  );
}
