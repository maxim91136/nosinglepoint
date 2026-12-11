import type { Metadata } from "next";
import { ReportShell } from "../reports/Chrome";
import { fmtShare, loadHosts } from "./data";
import "./hosts.css";

export const metadata: Metadata = {
  title: "Hosting providers behind Bitcoin and Tor",
  description:
    "The 40 hosting providers (ASNs) that matter most to Bitcoin nodes and Tor relays together: share of each network, rank and history.",
  alternates: { canonical: "/hosts" },
};

export default function HostsIndex() {
  const hosts = loadHosts();
  const asOf = hosts[0]?.tor.asOf;
  return (
    <ReportShell>
      <div className="wrap report-head">
        <h1>The hosting providers behind Bitcoin and Tor</h1>
        <p className="report-lead">
          The {hosts.length} providers that matter most to both networks together, ranked by their combined share of
          Bitcoin nodes with a visible host and of Tor relays. Each has its own page with its history since August
          2026.
        </p>
      </div>
      <div className="wrap">
        <div className="hosts-scroll" role="region" aria-label="Hosting providers, scrolls sideways" tabIndex={0}>
          <table className="hosts-table">
            <thead>
              <tr>
                <th scope="col" className="num">
                  #
                </th>
                <th scope="col">Provider</th>
                <th scope="col">Country</th>
                <th scope="col" className="r">
                  <span className="dot dot-btc" /> Bitcoin
                </th>
                <th scope="col" className="r">
                  <span className="dot dot-tor" /> Tor
                </th>
              </tr>
            </thead>
            <tbody>
              {hosts.map((h) => (
                <tr key={h.asn}>
                  <td className="num muted">{h.rank}</td>
                  <th scope="row">
                    <a href={`/hosts/${h.slug}`}>{h.name}</a>
                    <span className="hosts-asn">{h.asn}</span>
                  </th>
                  <td className="muted">{h.country}</td>
                  <td className="num r">{h.bitcoin.count > 0 ? fmtShare(h.bitcoin.share) : "–"}</td>
                  <td className="num r">{h.tor.count > 0 ? fmtShare(h.tor.share) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="report-note">
          Shares as of {asOf}: of Bitcoin nodes with a visible hosting provider, and of all Tor relays. Raw data:{" "}
          <a href="/data/hosts.json">hosts.json</a>.
        </p>
      </div>
    </ReportShell>
  );
}
