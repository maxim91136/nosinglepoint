// Fourth network: Nostr relays by hosting provider (from NIP-66 monitors).

import type { NostrSummary } from "./networkData";
import Fold from "./Fold";
import { fmtDec, fmtInt, useLang } from "./lang";
import "./lightning.css";

export default function Nostr({ n }: { n: NostrSummary }) {
  const lang = useLang();
  const de = lang === "de";
  const fmt = (v: number) => fmtInt(v, lang);
  const pc = (v: number) => `${fmtDec(v, lang, 1)}${de ? "\u00a0%" : "%"}`;
  const max = n.top[0]?.share ?? 1;
  const lead = n.top[0];
  const inBoth = n.top.filter((h) => h.bitcoinNodes > 0 && h.torRelays > 0).length;

  return (
    <Fold
      id="nostr"
      title={de ? "Ein viertes Netz: Nostr" : "A fourth network: Nostr"}
      summary={de ? `${n.nakamoto_infra} Hoster betreiben die Hälfte der Relays${lead ? `, allein ${lead.name} ${pc(lead.share)}` : ""}` : `${n.nakamoto_infra} providers run half of the relays${lead ? `, ${lead.name} alone ${lead.share}%` : ""}`}
    >
      <div className="wrap section-grid" style={{ ["--net" as string]: "var(--nostr)" }}>
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="nostr-title">{de ? "Ein viertes Netz: Nostr" : "A fourth network: Nostr"}</h2>
            <p>
              {de
                ? `Nostr ist ein offenes Protokoll für soziale Medien ohne zentrale Plattform. Beiträge liegen auf Relays, die jeder betreiben kann. ${inBoth > 0 ? `${inBoth} der ${n.top.length} größten Relay-Hoster ${inBoth === 1 ? "betreibt" : "betreiben"} auch Bitcoin-Knoten und Tor-Relays.` : ""}`
                : `Nostr is an open protocol for social media without a central platform. Posts live on relays that anyone can run. ${inBoth > 0 ? `${inBoth} of its ${n.top.length} largest relay hosts also run Bitcoin nodes and Tor relays.` : ""}`}
            </p>
            <p className="lt-method">
              {de
                ? `${fmt(n.relay_count)} von ${fmt(n.relays_listed)} Clearnet-Relays, die öffentliche Monitore (NIP-66) online sahen, ließen sich einem Hoster zuordnen. Ein Relay hinter einem Content-Delivery-Netz zählt bei diesem Netz, denn von dieser Firma hängt es ab. Täglich erfasst seit Dezember 2026.`
                : `${fmt(n.relay_count)} of ${fmt(n.relays_listed)} clearnet relays that public monitors (NIP-66) saw online could be traced to a provider. A relay behind a content delivery network counts at that network, because that is the company it depends on. Collected daily since December 2026.`}
            </p>
          </div>
        </div>

        <div className="stage">
          <div className="lt-figures">
            <div>
              <div className="lt-big num">{n.nakamoto_infra}</div>
              <p>{de ? "Hoster betreiben mehr als die Hälfte der Relays" : "hosting providers run more than half of the relays"}</p>
            </div>
            {lead && (
              <div>
                <div className="lt-big num">{pc(lead.share)}</div>
                <p>{de ? `der Relays liegen bei einem einzigen Hoster: ${lead.name}` : `of the relays sit at a single provider, ${lead.name}`}</p>
              </div>
            )}
            <div>
              <div className="lt-big num">{fmt(n.hhi_infra)}</div>
              <p>{de ? `Konzentration (HHI) über ${fmt(n.providers)} Hoster, von 0 bis 10.000` : `concentration (HHI) across ${fmt(n.providers)} providers, from 0 to 10,000`}</p>
            </div>
          </div>

          <table className="lt-table">
            <caption className="sr-only">{de ? "Größte Hoster von Nostr-Relays" : "Largest hosting providers of Nostr relays"}</caption>
            <thead>
              <tr>
                <th scope="col">{de ? "Hoster" : "Provider"}</th>
                <th scope="col" className="r">
                  Relays
                </th>
                <th scope="col" className="lt-bar-col">
                  <span className="sr-only">{de ? "Anteil" : "Share"}</span>
                </th>
                <th scope="col" className="r">
                  {de ? "Betreibt auch" : "Also hosts"}
                </th>
              </tr>
            </thead>
            <tbody>
              {n.top.map((h) => (
                <tr key={h.asn}>
                  <th scope="row" title={h.asn}>
                    {h.name}
                  </th>
                  <td className="num r">
                    {fmt(h.relays)}
                    <span className="lt-sub">{pc(h.share)}</span>
                  </td>
                  <td className="lt-bar-col" aria-hidden="true">
                    <span className="lt-bar">
                      <span style={{ width: `${(h.share / max) * 100}%` }} />
                    </span>
                  </td>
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
          <p className="lt-note">
            {de ? "„Betreibt auch“" : "“Also hosts”"}: {de ? "Bitcoin-Knoten" : "Bitcoin nodes"} (<span className="dot dot-btc" />) {de ? "und Tor-Relays" : "and Tor relays"} (
            <span className="dot dot-tor" />) {de ? "beim selben Hoster heute." : "at the same provider today."}
          </p>
        </div>
      </div>
    </Fold>
  );
}
