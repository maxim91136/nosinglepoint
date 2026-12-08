"use client";

// Trend section: how each headline number moved over the collected daily
// snapshots. One small line chart per network and metric (never two scales
// on one axis), with the change over 7 and 30 days spelled out in words.

import { useMemo, useState, type PointerEvent } from "react";
import { COLOR_BITCOIN, COLOR_LIGHTNING, COLOR_NOSTR, COLOR_TOR } from "./colors";
import type { HistoryDay, HistoryPoint, Side } from "./networkData";
import Fold from "./Fold";
import { fmtInt, fmtShortDate, useLang, type Lang } from "./lang";
import "./trends.css";

type MetricKey = "count" | "nn" | "ni" | "hhi" | "nc";

interface Metric {
  key: MetricKey;
  label: (side: TrendSide, de: boolean) => string;
  hint: { en: string; de: string };
  /** +1: higher means more decentralized, -1: lower does, 0: neither. */
  better: 1 | -1 | 0;
  /** Day values that are carried over (stale) say nothing new; skip them. */
  skipStale: boolean;
}

const METRICS: Metric[] = [
  {
    key: "ni",
    label: (_side, de) => (de ? "Nakamoto, Hosting" : "Nakamoto, hosting"),
    hint: { en: "Fewest hosting providers holding more than half", de: "Wie wenige Hoster mehr als die Hälfte halten" },
    better: 1,
    skipStale: true,
  },
  {
    key: "hhi",
    label: (_side, de) => (de ? "HHI, Hosting" : "HHI, hosting"),
    hint: { en: "Concentration index, 0 = spread out, 10,000 = one provider", de: "Konzentrationsindex, 0 = breit verteilt, 10.000 = ein Hoster" },
    better: -1,
    skipStale: true,
  },
  {
    key: "nn",
    label: (side, de) =>
      side === "bitcoin" ? (de ? "Nakamoto, Mining-Pools" : "Nakamoto, mining pools") : de ? "Nakamoto, Relay-Familien" : "Nakamoto, relay families",
    hint: { en: "Fewest entities holding more than half of the network itself", de: "Wie wenige Akteure mehr als die Hälfte des Netzes selbst halten" },
    better: 1,
    skipStale: false,
  },
  {
    key: "nc",
    label: (side, de) =>
      side === "lightning" ? (de ? "Nakamoto, Kanal-Kapazität" : "Nakamoto, channel capacity") : de ? "Nakamoto, Länder" : "Nakamoto, countries",
    hint: { en: "Fewest countries holding more than half", de: "Wie wenige Länder mehr als die Hälfte halten" },
    better: 1,
    skipStale: true,
  },
  {
    key: "count",
    label: (side, de) =>
      side === "bitcoin"
        ? de ? "Erreichbare Knoten" : "Reachable nodes"
        : side === "tor" || side === "nostr"
          ? "Relays"
          : de ? "Knoten mit sichtbarem Hoster" : "Nodes with a visible host",
    hint: { en: "How many were counted that day", de: "Wie viele an dem Tag gezählt wurden" },
    better: 0,
    skipStale: true,
  },
];

const RANGES = [
  { days: 30, en: "30 days", de: "30 Tage" },
  { days: 90, en: "90 days", de: "90 Tage" },
  { days: 0, en: "All", de: "Alles" },
] as const;

type TrendSide = Side | "lightning" | "nostr";

const SIDES: { side: TrendSide; name: string; color: string }[] = [
  { side: "bitcoin", name: "Bitcoin", color: COLOR_BITCOIN },
  { side: "tor", name: "Tor", color: COLOR_TOR },
  { side: "lightning", name: "Lightning", color: COLOR_LIGHTNING },
  { side: "nostr", name: "Nostr", color: COLOR_NOSTR },
];

interface Point {
  date: string;
  value: number;
}

function series(history: HistoryDay[], side: TrendSide, metric: Metric): Point[] {
  const out: Point[] = [];
  for (const day of history) {
    const p = day[side] as Partial<HistoryPoint> | undefined;
    if (!p) continue;
    if (metric.skipStale && p.stale) continue;
    if ((side === "lightning" || side === "nostr") && metric.key === "nn") continue;
    const v = p[metric.key];
    if (v === undefined) continue;
    out.push({ date: day.date, value: v });
  }
  return out;
}

/** Value on or before `days` days before the last point, or null if history is too short. */
function valueDaysAgo(points: Point[], days: number): number | null {
  if (points.length === 0) return null;
  const last = new Date(points[points.length - 1]!.date + "T00:00:00Z").getTime();
  const cutoff = last - days * 86_400_000;
  for (let i = points.length - 1; i >= 0; i--) {
    const t = new Date(points[i]!.date + "T00:00:00Z").getTime();
    if (t <= cutoff) return points[i]!.value;
  }
  return null;
}

function Delta({ now, then, days, better, lang }: { now: number; then: number | null; days: number; better: Metric["better"]; lang: Lang }) {
  const de = lang === "de";
  const fmt = (n: number) => fmtInt(n, lang);
  if (then === null) return null;
  const diff = now - then;
  let tone = "flat";
  let word = de ? "keine Änderung" : "no change";
  if (diff !== 0) {
    const sign = diff > 0 ? "+" : "−";
    word = `${sign}${fmt(Math.abs(diff))}`;
    if (better !== 0) tone = Math.sign(diff) === better ? "up" : "down";
  }
  const arrow = diff > 0 ? "▲" : diff < 0 ? "▼" : "";
  const meaning =
    tone === "up" ? (de ? ", breiter verteilt" : ", more spread out") : tone === "down" ? (de ? ", stärker gebündelt" : ", more concentrated") : "";
  return (
    <span className={`trend-delta trend-delta-${tone}`} title={de ? `Änderung über ${days} Tage${meaning}` : `Change over ${days} days${meaning}`}>
      <span aria-hidden="true">{arrow}</span> {word} <span className="trend-delta-days">{days}{de ? "T" : "d"}</span>
      <span className="sr-only">{meaning}</span>
    </span>
  );
}

const W = 300;
const H = 64;
const PAD_Y = 6;

function Sparkline({ points, color, label, lang }: { points: Point[]; color: string; label: string; lang: Lang }) {
  const de = lang === "de";
  const fmt = (n: number) => fmtInt(n, lang);
  const shortDate = (iso: string) => fmtShortDate(iso, lang);
  const [hover, setHover] = useState<number | null>(null);

  const geom = useMemo(() => {
    const values = points.map((p) => p.value);
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const x = (i: number) => (points.length === 1 ? W / 2 : (i / (points.length - 1)) * W);
    const y = (v: number) => PAD_Y + (1 - (v - min) / (max - min)) * (H - 2 * PAD_Y);
    const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join("");
    return { x, y, d, min: Math.min(...values), max: Math.max(...values) };
  }, [points]);

  if (points.length < 2) return <div className="trend-empty">{de ? "Noch zu wenig Verlauf" : "Not enough history yet"}</div>;

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = (e.clientX - rect.left) / rect.width;
    const i = Math.round(frac * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };

  const last = points.length - 1;
  const h = hover ?? null;

  return (
    <>
    <div className="trend-chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={de ? `${label}: von ${fmt(points[0]!.value)} am ${shortDate(points[0]!.date)} auf ${fmt(points[last]!.value)} am ${shortDate(points[last]!.date)}, Spanne ${fmt(geom.min)} bis ${fmt(geom.max)}` : `${label}: from ${fmt(points[0]!.value)} on ${shortDate(points[0]!.date)} to ${fmt(points[last]!.value)} on ${shortDate(points[last]!.date)}, range ${fmt(geom.min)} to ${fmt(geom.max)}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <path d={`${geom.d}L${W},${H}L0,${H}Z`} fill={color} opacity={0.05} />
        <path d={geom.d} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {h !== null && (
          <line x1={geom.x(h)} x2={geom.x(h)} y1={0} y2={H} stroke="#8a84a0" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      {/* Dots live outside the stretched SVG so they stay round. */}
      <span
        className="trend-dot"
        style={{
          left: `${(geom.x(h ?? last) / W) * 100}%`,
          top: `${(geom.y(points[h ?? last]!.value) / H) * 100}%`,
          background: color,
        }}
      />
      {h !== null && (
        <div className="trend-tip" style={{ left: `${(geom.x(h) / W) * 100}%` }}>
          <strong>{fmt(points[h]!.value)}</strong> · {shortDate(points[h]!.date)}
        </div>
      )}
    </div>
      <div className="trend-axis">
        <span>{shortDate(points[0]!.date)}</span>
        <span>
          {de ? "Spanne" : "range"} {fmt(geom.min)}–{fmt(geom.max)}
        </span>
        <span>{shortDate(points[last]!.date)}</span>
      </div>
    </>
  );
}

export default function Trends({ history }: { history: HistoryDay[] }) {
  const lang = useLang();
  const de = lang === "de";
  const fmt = (n: number) => fmtInt(n, lang);
  const shortDate = (iso: string) => fmtShortDate(iso, lang);
  const [range, setRange] = useState<number>(90);
  const [net, setNet] = useState<TrendSide>("bitcoin");

  const visible = useMemo(() => {
    if (range === 0 || history.length === 0) return history;
    const last = new Date(history[history.length - 1]!.date + "T00:00:00Z").getTime();
    const cutoff = last - range * 86_400_000;
    return history.filter((d) => new Date(d.date + "T00:00:00Z").getTime() > cutoff);
  }, [history, range]);

  if (history.length < 2) return null;
  const shownSides = SIDES.filter(
    ({ side }) => (side !== "lightning" && side !== "nostr") || history.filter((d) => d[side]).length >= 7,
  );

  return (
    <Fold id="trends" className="trends" title={de ? "Verlauf" : "Over time"} summary={de ? `${history.length} Tage Verlauf` : `${history.length} days of history`}>
      <div className="wrap section-grid">
        <div className="rail">
          <div className="rail-sticky">
            <h2 id="trends-title">{de ? "Verlauf" : "Over time"}</h2>
            <p>
              {de
                ? `${history.length} Tagesstände seit ${shortDate(history[0]!.date).replace(/\.$/, "")}. Grün heißt: ein Netz ist breiter verteilt, rot: stärker gebündelt.`
                : `${history.length} daily snapshots since ${shortDate(history[0]!.date)}. Green means a network got more spread out, red more concentrated.`}
            </p>
            <div className="seg trends-net" role="group" aria-label={de ? "Netz" : "Network"}>
              {shownSides.map(({ side, name }) => (
                <button key={side} type="button" aria-pressed={net === side} onClick={() => setNet(side)}>
                  {name}
                </button>
              ))}
            </div>
            <div className="seg" role="group" aria-label={de ? "Zeitraum" : "Time range"}>
              {RANGES.map((r) => (
                <button key={r.en} type="button" aria-pressed={range === r.days} onClick={() => setRange(r.days)}>
                  {de ? r.de : r.en}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="stage">
        {SIDES.filter(({ side }) => side === net).map(({ side, name, color }) => (
          <div key={side} className="trends-network">
            <h3>
              <span className="trends-swatch" style={{ background: color }} />
              {name}
            </h3>
            <div className="trends-grid">
              {METRICS.map((m) => {
                const all = series(history, side, m);
                const pts = series(visible, side, m);
                if (all.length === 0) return null;
                const now = all[all.length - 1]!.value;
                return (
                  <div key={m.key} className="trend-card">
                    <div className="trend-label" title={de ? m.hint.de : m.hint.en}>
                      {m.label(side, de)}
                    </div>
                    <div className="trend-top">
                    <div className="trend-value num">{fmt(now)}</div>
                    <div className="trend-deltas">
                      <Delta now={now} then={valueDaysAgo(all, 7)} days={7} better={m.better} lang={lang} />
                      <Delta now={now} then={valueDaysAgo(all, 30)} days={30} better={m.better} lang={lang} />
                    </div>
                    </div>
                    <Sparkline points={pts} color={color} label={`${name}, ${m.label(side, de)}`} lang={lang} />
                    <div className="trend-hint">{de ? m.hint.de : m.hint.en}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        </div>
      </div>
    </Fold>
  );
}
