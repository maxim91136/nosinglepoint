import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportShell } from "../Chrome";
import { loadReports, type MetricStats, type MonthReport, type SideReport } from "../data";

type Props = { params: Promise<{ month: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return loadReports().map((r) => ({ month: r.month }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { month } = await params;
  const r = loadReports().find((x) => x.month === month);
  if (!r) return {};
  return {
    title: `State of the networks: ${r.label}`,
    description: r.summary.slice(0, 2).join(" "),
    alternates: { canonical: `/reports/${r.month}` },
  };
}

function fmt(n: number, digits = 0): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function day(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** Server-rendered line for one metric over the month. */
function Line({ values, color, label }: { values: number[]; color: string; label: string }) {
  if (values.length < 2) return null;
  const W = 240;
  const H = 40;
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const pts = values
    .map((v, i) => `${((i / (values.length - 1)) * W).toFixed(1)},${(4 + (1 - (v - min) / (max - min)) * (H - 8)).toFixed(1)}`)
    .join(" ");
  return (
    <svg className="report-line" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

function Change({ m, better, prevLabel }: { m: MetricStats; better: 1 | -1; prevLabel: string | null }) {
  if (m.prevAvg === null || prevLabel === null) return <span className="report-change">first month</span>;
  const diff = Math.round((m.avg - m.prevAvg) * 10) / 10;
  if (diff === 0) return <span className="report-change">same as {prevLabel}</span>;
  const good = Math.sign(diff) === better;
  return (
    <span className={`report-change ${good ? "is-good" : "is-bad"}`}>
      <span aria-hidden="true">{diff > 0 ? "▲" : "▼"}</span> {diff > 0 ? "+" : "−"}
      {fmt(Math.abs(diff), 1)} vs {prevLabel}
      <span className="sr-only">{good ? ", more spread out" : ", more concentrated"}</span>
    </span>
  );
}

const ROWS: { key: "ni" | "hhi" | "nn"; name: (side: "bitcoin" | "tor") => string; better: 1 | -1; digits: number }[] = [
  { key: "ni", name: () => "Nakamoto coefficient, hosting", better: 1, digits: 1 },
  { key: "hhi", name: () => "Concentration (HHI), hosting", better: -1, digits: 0 },
  {
    key: "nn",
    name: (side) => (side === "bitcoin" ? "Nakamoto coefficient, mining pools" : "Nakamoto coefficient, relay families"),
    better: 1,
    digits: 1,
  },
];

function SideBlock({ r, side }: { r: MonthReport; side: "bitcoin" | "tor" }) {
  const s: SideReport = r[side];
  const color = side === "bitcoin" ? "var(--btc)" : "var(--tor)";
  const prevLabel = r.previous ? r.previous && new Date(r.previous + "-01T00:00:00Z").toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }) : null;
  return (
    <section className="report-side" aria-labelledby={`${side}-h`}>
      <h2 id={`${side}-h`}>
        <span className={`dot dot-${side === "bitcoin" ? "btc" : "tor"}`} /> {side === "bitcoin" ? "Bitcoin" : "Tor"}
      </h2>
      <table className="report-table">
        <thead>
          <tr>
            <th scope="col">Metric</th>
            <th scope="col">Average</th>
            <th scope="col">Range</th>
            <th scope="col">
              <span className="sr-only">Daily values</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const m = s.metrics[row.key];
            if (m.avg === undefined) return null;
            return (
              <tr key={row.key}>
                <th scope="row">
                  {row.name(side)}
                  <Change m={m} better={row.better} prevLabel={prevLabel} />
                </th>
                <td className="num report-avg" style={{ color }}>
                  {fmt(m.avg, row.digits)}
                </td>
                <td className="num">
                  {fmt(m.min)}–{fmt(m.max)}
                </td>
                <td>
                  <Line values={s.series[row.key]} color={color} label={`${row.name(side)}, daily values in ${r.label}`} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {s.topHosts.length > 0 && (
        <>
          <h3>Largest hosting providers at month end</h3>
          <ol className="report-hosts">
            {s.topHosts.map((h) => {
              const d = Math.round((h.shareEnd - h.shareStart) * 10) / 10;
              return (
                <li key={h.asn}>
                  <span className="report-host-name" title={h.asn}>
                    {h.name}
                  </span>
                  <span className="report-host-bar" aria-hidden="true">
                    <span style={{ width: `${Math.min(100, h.shareEnd * 5)}%`, background: color }} />
                  </span>
                  <span className="num report-host-share">{fmt(h.shareEnd, 1)}%</span>
                  <span className="num report-host-delta">
                    {d === 0 ? "±0" : `${d > 0 ? "+" : "−"}${fmt(Math.abs(d), 1)}`}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="report-small">Share of {side === "bitcoin" ? "nodes with a visible host" : "relays"}, and change since {day(r.from)}. Bar scale: full width is 20%.</p>
        </>
      )}
    </section>
  );
}

export default async function ReportPage({ params }: Props) {
  const { month } = await params;
  const reports = loadReports();
  const i = reports.findIndex((x) => x.month === month);
  if (i < 0) notFound();
  const r = reports[i]!;
  const newer = reports[i - 1];
  const older = reports[i + 1];

  return (
    <ReportShell>
      <div className="wrap report-head">
        <p className="report-kicker">
          <a href="/reports">Monthly report</a>
        </p>
        <h1>State of the networks: {r.label}</h1>
        <p className="report-meta">
          {r.days} daily snapshots, {day(r.from)} to {day(r.to)}
          {r.days < r.daysInMonth
            ? ` (${r.daysInMonth - r.days} ${r.daysInMonth - r.days === 1 ? "day" : "days"} without a snapshot)`
            : ""}.
          {r.staleDays > 0 &&
            ` On ${r.staleDays} ${r.staleDays === 1 ? "day" : "days"} the Bitcoin node data could not be fetched; those days are left out of the Bitcoin hosting numbers.`}
        </p>
        <ul className="report-summary">
          {r.summary.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div className="wrap report-sides">
        <SideBlock r={r} side="bitcoin" />
        <SideBlock r={r} side="tor" />
      </div>

      <div className="wrap report-events">
        <h2>What changed this month</h2>
        {r.events.length === 0 ? (
          <p className="report-small">No notable shifts this month.</p>
        ) : (
          <ol>
            {[...r.events].reverse().map((e, k) => (
              <li key={k}>
                <time dateTime={e.date}>{day(e.date)}</time>
                <span>{e.title}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <nav className="wrap report-pager" aria-label="Other months">
        {older ? (
          <a className="btn" href={`/reports/${older.month}`}>
            Previous: {older.label}
          </a>
        ) : (
          <span />
        )}
        {newer ? (
          <a className="btn" href={`/reports/${newer.month}`}>
            Next: {newer.label}
          </a>
        ) : (
          <a className="btn" href="/en">
            Today’s live data
          </a>
        )}
      </nav>
    </ReportShell>
  );
}
