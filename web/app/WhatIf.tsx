"use client";

// "What if" simulator: switch off one or more hosting providers and see what
// both networks lose at once. Same maths as the pipeline (Nakamoto, HHI),
// applied to what is left. The selection lives in the URL hash so a result
// can be shared as a link.

import { useEffect, useMemo, useState } from "react";
import { COLOR_BITCOIN, COLOR_TOR } from "./colors";

/** Shown switched off on first load so the effect is visible at once (Hetzner). */
const DEFAULT_OFF = "AS24940";
import type { NetworkData, NetworkNode, Side } from "./networkData";
import Fold from "./Fold";
import { fmtDec, fmtInt, useLang, type Lang } from "./lang";
import "./whatif.css";

const CHOICES = 12;
const HASH_KEY = "whatif=";


export function hostName(n: NetworkNode): string {
  return n.providerName ?? n.asName ?? (n.category !== "Unknown" ? n.category : n.asn);
}

/** Short display name: legal suffixes and brackets dropped, full name stays in the tooltip. */
function shortName(n: NetworkNode): string {
  return hostName(n)
    .replace(/\s*\(.*?\)/g, "")
    .replace(/,?\s+(LLC|Inc\.?|GmbH|SAS|SE|AG|B\.V\.|Ltd\.?|Corporation|Communications|Enterprises|Consulting|Encrypted Openness)\b.*$/i, "")
    .replace(/,$/, "")
    .trim();
}

/** Fewest entities whose combined share exceeds half (same rule as the pipeline). */
function nakamoto(shares: number[]): number {
  const total = shares.reduce((a, b) => a + b, 0);
  if (total <= 0) return 0;
  const sorted = [...shares].sort((a, b) => b - a);
  let sum = 0;
  let k = 0;
  for (const s of sorted) {
    sum += s;
    k += 1;
    if (sum > total / 2) break;
  }
  return k;
}

/** HHI on the 0-10000 scale. */
function hhi(shares: number[]): number {
  const total = shares.reduce((a, b) => a + b, 0);
  if (total <= 0) return 0;
  return shares.reduce((acc, s) => acc + ((s / total) * 100) ** 2, 0);
}

interface Outcome {
  total: number;
  lost: number;
  left: number;
  lostShare: number;
  nakamotoBefore: number;
  nakamotoAfter: number;
  hhiBefore: number;
  hhiAfter: number;
  /** Further largest providers that would have to fail to take out more than half of the original. */
  moreToHalf: number;
}

function outcome(nodes: NetworkNode[], side: Side, off: Set<string>): Outcome {
  const count = (n: NetworkNode) => (side === "bitcoin" ? n.bitcoinCount : n.torCount);
  const all = nodes.map(count).filter((c) => c > 0);
  const remaining = nodes.filter((n) => !off.has(n.asn)).map(count).filter((c) => c > 0);
  const total = all.reduce((a, b) => a + b, 0);
  const left = remaining.reduce((a, b) => a + b, 0);
  const lost = total - left;

  let moreToHalf = 0;
  let gone = lost;
  for (const c of [...remaining].sort((a, b) => b - a)) {
    if (gone > total / 2) break;
    gone += c;
    moreToHalf += 1;
  }

  return {
    total,
    lost,
    left,
    lostShare: total > 0 ? (lost / total) * 100 : 0,
    nakamotoBefore: nakamoto(all),
    nakamotoAfter: nakamoto(remaining),
    hhiBefore: hhi(all),
    hhiAfter: hhi(remaining),
    moreToHalf,
  };
}

function readHash(valid: Set<string>): Set<string> {
  if (typeof window === "undefined") return new Set();
  const h = window.location.hash.slice(1);
  if (!h.startsWith(HASH_KEY)) return new Set();
  return new Set(h.slice(HASH_KEY.length).split(",").filter((a) => valid.has(a)));
}

function Result({
  name,
  color,
  unit,
  o,
  note,
  lang,
}: {
  lang: Lang;
  name: string;
  color: string;
  unit: string;
  o: Outcome;
  note?: string;
}) {
  const nothing = o.lost === 0;
  const de = lang === "de";
  const fmt = (n: number) => fmtInt(n, lang);
  const pct = (n: number) => `${fmtDec(n, lang, n < 10 ? 1 : 0)}${de ? "\u00a0%" : "%"}`;
  return (
    <div className="whatif-result">
      <div className="whatif-result-head">
        <span className="whatif-swatch" style={{ background: color }} />
        {name}
      </div>
      <div className="whatif-big">
        {nothing ? "0%" : `−${pct(o.lostShare)}`}
        <span>
          {de
            ? `der ${unit} ${nothing ? "verloren" : `weg (${fmt(o.lost)} von ${fmt(o.total)})`}`
            : `of ${unit} ${nothing ? "lost" : `gone (${fmt(o.lost)} of ${fmt(o.total)})`}`}
        </span>
      </div>
      <div
        className="whatif-bar"
        role="img"
        aria-label={de ? `${pct(100 - o.lostShare)} der ${unit} übrig` : `${pct(100 - o.lostShare)} of ${unit} left`}
      >
        <span style={{ width: `${100 - o.lostShare}%`, background: color }} />
        <i style={{ left: "50%" }} aria-hidden="true" />
      </div>
      <dl className="whatif-facts">
        <div>
          <dt>{de ? "Hoster, um die Hälfte auszuschalten" : "Providers to take out half"}</dt>
          <dd>
            {nothing ? (
              fmt(o.moreToHalf)
            ) : o.lostShare > 50 ? (
              <strong>{de ? "schon mehr als die Hälfte" : "already more than half"}</strong>
            ) : (
              <>
                {fmt(o.moreToHalf)} {de ? "weitere" : "more"} <span>({de ? "vorher" : "was"} {fmt(o.nakamotoBefore)})</span>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>{de ? "Konzentration (HHI) des Rests" : "Concentration (HHI) of the rest"}</dt>
          <dd>
            {fmt(o.hhiAfter)}
            {!nothing && <span> ({de ? "vorher" : "was"} {fmt(o.hhiBefore)})</span>}
          </dd>
        </div>
      </dl>
      {note && <p className="whatif-note">{note}</p>}
    </div>
  );
}

export default function WhatIf({ data }: { data: NetworkData }) {
  const lang = useLang();
  const de = lang === "de";
  const fmt = (n: number) => fmtInt(n, lang);
  const pct = (n: number) => `${fmtDec(n, lang, n < 10 ? 1 : 0)}${de ? "\u00a0%" : "%"}`;
  // A shared link may name a provider outside the top list (e.g. from a provider page): add it as an extra button.
  const [extra, setExtra] = useState<string[]>([]);
  const choices = useMemo(() => {
    const bt = data.bitcoin.resolved_count ?? data.bitcoin.node_count;
    const tt = data.tor.relay_count;
    const top = [...data.nodes]
      .map((n) => ({ node: n, weight: n.bitcoinCount / bt + n.torCount / tt }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, CHOICES)
      .map((c) => c.node);
    const more = extra
      .filter((a) => !top.some((n) => n.asn === a))
      .map((a) => data.nodes.find((n) => n.asn === a))
      .filter((n): n is NetworkNode => Boolean(n));
    return [...top, ...more];
  }, [data, extra]);

  const known = useMemo(() => new Set(data.nodes.map((n) => n.asn)), [data]);
  const valid = known;
  const [off, setOff] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [allChips, setAllChips] = useState(true);
  useEffect(() => {
    if (window.matchMedia("(max-width: 900px)").matches) setAllChips(false);
  }, []);

  useEffect(() => {
    const fromHash = readHash(valid);
    if (fromHash.size > 0) {
      setExtra([...fromHash]);
      setOff(fromHash);
      document.getElementById("whatif")?.scrollIntoView();
    } else if (valid.has(DEFAULT_OFF)) {
      setOff(new Set([DEFAULT_OFF]));
    }
  }, [valid]);

  const update = (next: Set<string>) => {
    setOff(next);
    setCopied(false);
    const url = next.size > 0 ? `#${HASH_KEY}${[...next].join(",")}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  };

  const toggle = (asn: string) => {
    const next = new Set(off);
    if (next.has(asn)) next.delete(asn);
    else next.add(asn);
    update(next);
  };

  const btc = outcome(data.nodes, "bitcoin", off);
  const tor = outcome(data.nodes, "tor", off);
  const unresolved = data.bitcoin.node_count - btc.total;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Fold id="whatif" className="whatif" title={de ? "Was, wenn ein Hoster ausfällt?" : "What if a provider goes down?"} summary={off.size > 0 ? (de ? `${off.size} aus: Bitcoin −${pct(btc.lostShare)}, Tor −${pct(tor.lostShare)}` : `${off.size} off: Bitcoin −${pct(btc.lostShare)}, Tor −${pct(tor.lostShare)}`) : de ? "Hoster ausschalten" : "Switch providers off"}>
      <div className="wrap section-grid">
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="whatif-title">{de ? "Was, wenn ein Hoster ausfällt?" : "What if a provider goes down?"}</h2>
            <p>
              {de
                ? "Ein Ausfall, ein Gerichtsbeschluss oder geänderte Nutzungsbedingungen können einen ganzen Hoster vom Netz nehmen. Schalte Hoster aus und sieh, was Bitcoin und Tor gleichzeitig verlieren."
                : "An outage, a court order or a change of terms can take a whole provider offline. Switch providers off and see what Bitcoin and Tor lose at the same time."}
            </p>
            <p className="whatif-model">
              {de ? "Einfaches Modell: Alles bei einem Hoster fällt mit ihm aus, nichts zieht anderswohin um." : "Simple model: everything at a provider goes down with it, nothing moves elsewhere."}
            </p>
            <p>
              <a href="/hosts">{de ? "Profile der 40 wichtigsten Hoster" : "Profiles of the 40 most important providers"}</a>
            </p>
            <div className="whatif-actions">
              <button type="button" className="btn" onClick={() => update(new Set(choices.slice(0, 3).map((c) => c.asn)))}>
                {de ? "Top 3" : "Top 3"}
              </button>
              <button type="button" className="btn" onClick={() => update(new Set())} disabled={off.size === 0}>
                {de ? "Zurücksetzen" : "Reset"}
              </button>
              <button type="button" className="btn" onClick={share} disabled={off.size === 0}>
                {copied ? (de ? "Link kopiert" : "Link copied") : de ? "Link kopieren" : "Copy link"}
              </button>
            </div>
          </div>
        </div>

        <div className="stage">
          <div className="whatif-results" aria-live="polite">
            <Result
              name="Bitcoin"
              color={COLOR_BITCOIN}
              lang={lang}
              unit={de ? "Knoten mit sichtbarem Hoster" : "nodes with a visible host"}
              o={btc}
              note={
                unresolved > 0
                  ? de
                    ? `${fmt(unresolved)} weitere Bitcoin-Knoten sind nur über Tor, I2P oder CJDNS erreichbar und haben keinen sichtbaren Hoster.`
                    : `${fmt(unresolved)} more Bitcoin nodes are only reachable over Tor, I2P or CJDNS and have no visible host.`
                  : undefined
              }
            />
            <Result name="Tor" color={COLOR_TOR} unit="Relays" o={tor} lang={lang} />
          </div>

          <p className="whatif-pick">
            {de
              ? `${off.size === 0 ? "Wähle Hoster zum Ausschalten." : `${off.size} ausgeschaltet. Zum Wiedereinschalten anklicken.`} Die ${CHOICES} Hoster, die beiden Netzen zusammen am wichtigsten sind:`
              : `${off.size === 0 ? "Pick providers to switch off." : `${off.size} switched off. Click to switch back on.`} The ${CHOICES} providers that matter most to both networks together:`}
          </p>
          <div className="whatif-chips" role="group" aria-label={de ? "Hoster" : "Hosting providers"}>
            {(allChips ? choices : choices.filter((n, i) => i < 6 || off.has(n.asn))).map((n) => {
              const pressed = off.has(n.asn);
              return (
                <button
                  key={n.asn}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => toggle(n.asn)}
                  title={`${hostName(n)} (${n.asn}, ${n.country})`}
                >
                  <span className="whatif-switch" aria-hidden="true" />
                  <span className="whatif-chip-name">{shortName(n)}</span>
                  <span className="whatif-chip-counts num">
                    <span>
                      <span className="dot dot-btc" /> {fmt(n.bitcoinCount)}
                    </span>
                    <span>
                      <span className="dot dot-tor" /> {fmt(n.torCount)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {!allChips && (
            <button type="button" className="btn whatif-more" onClick={() => setAllChips(true)}>
              {de ? `Alle ${choices.length} Hoster zeigen` : `Show all ${choices.length} providers`}
            </button>
          )}
        </div>
      </div>
    </Fold>
  );
}
