import type { Metadata } from "next";
import { ReportShell } from "./Chrome";
import { loadReports } from "./data";

export const metadata: Metadata = {
  title: "Monthly reports: the state of Bitcoin and Tor decentralization",
  description:
    "One report per month on how concentrated Bitcoin and Tor are by hosting provider: averages, changes, largest hosts and notable events.",
  alternates: { canonical: "/reports" },
};

export default function ReportsIndex() {
  const reports = loadReports();
  return (
    <ReportShell>
      <div className="wrap report-head">
        <h1>State of the networks</h1>
        <p className="report-lead">
          A short report at the end of every month: how concentrated Bitcoin and Tor were, what changed against the
          month before, and which hosting providers mattered most. Built automatically from the daily snapshots.
        </p>
      </div>
      <div className="wrap">
        <ol className="report-list">
          {reports.map((r) => (
            <li key={r.month}>
              <a href={`/reports/${r.month}`}>
                <span className="report-list-month">{r.label}</span>
                <span className="report-list-meta">
                  {r.days < r.daysInMonth ? `${r.days} of ${r.daysInMonth} days` : `${r.days} days`}
                </span>
                <span className="report-list-nums num">
                  <span>
                    <span className="dot dot-btc" /> {r.bitcoin.metrics.ni.avg}
                  </span>
                  <span>
                    <span className="dot dot-tor" /> {r.tor.metrics.ni.avg}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
        <p className="report-note">
          Numbers per month: the average count of hosting providers that together run more than half of the Bitcoin
          nodes with a visible host (<span className="dot dot-btc" />) and of all Tor relays (
          <span className="dot dot-tor" />
          ). Higher is more spread out. The current month gets its report once it is over. Raw data:{" "}
          <a href="/data/reports.json">reports.json</a>.
        </p>
      </div>
    </ReportShell>
  );
}
