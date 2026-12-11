import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportShell } from "../../reports/Chrome";
import { fmtShare, loadHosts, type Host } from "../data";
import "../hosts.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return loadHosts().map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const h = loadHosts().find((x) => x.slug === slug);
  if (!h) return {};
  return {
    title: `${h.name} (${h.asn}) in Bitcoin and Tor`,
    description: `${h.name} runs ${fmtShare(h.bitcoin.share)} of Bitcoin nodes with a visible host and ${fmtShare(h.tor.share)} of Tor relays. History, rank and what an outage would mean.`,
    alternates: { canonical: `/hosts/${h.slug}` },
  };
}

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

function day(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Both shares over time on one percentage axis, direct labels at the line ends. */
function ShareChart({ h, narrow = false }: { h: Host; narrow?: boolean }) {
  // Two drawings: a wide one for desktop and a narrow one for phones, so the
  // 12 px labels stay 12 px instead of shrinking with the viewBox.
  const W = narrow ? 360 : 760;
  const H = narrow ? 200 : 240;
  const L = 40;
  const R = narrow ? 84 : 70;
  const T = 12;
  const B = 28;
  const vals = h.series.flatMap((p) => [p.bitcoin, p.tor]).filter((v): v is number => v !== null);
  const max = Math.max(1, ...vals) * 1.15;
  const n = h.series.length;
  const x = (i: number) => L + (n === 1 ? 0 : (i / (n - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const step = max > 10 ? 5 : max > 4 ? 2 : max > 2 ? 1 : 0.5;
  const ticks: number[] = [];
  for (let v = 0; v <= max; v += step) ticks.push(v);

  const path = (key: "bitcoin" | "tor") => {
    let d = "";
    let pen = false;
    h.series.forEach((p, i) => {
      const v = p[key];
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const lastOf = (key: "bitcoin" | "tor") => {
    for (let i = n - 1; i >= 0; i--) if (h.series[i]![key] !== null) return { i, v: h.series[i]![key]! };
    return null;
  };
  const lb = lastOf("bitcoin");
  const lt = lastOf("tor");
  // Keep the two end labels apart.
  let yb = lb ? y(lb.v) : 0;
  let yt = lt ? y(lt.v) : 0;
  if (lb && lt && Math.abs(yb - yt) < 16) {
    const mid = (yb + yt) / 2;
    if (yb <= yt) {
      yb = mid - 8;
      yt = mid + 8;
    } else {
      yb = mid + 8;
      yt = mid - 8;
    }
  }

  return (
    <figure className={`host-chart ${narrow ? "host-chart-narrow" : "host-chart-wide"}`}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Share of ${h.name} from ${day(h.series[0]!.date)} to ${day(h.series[n - 1]!.date)}: Bitcoin ${lb ? fmtShare(lb.v) : "none"}, Tor ${lt ? fmtShare(lt.v) : "none"} at the end.`}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#23262c" strokeWidth={1} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#8d929a">
              {v}%
            </text>
          </g>
        ))}
        <path d={path("tor")} fill="none" stroke="#5b8ce6" strokeWidth={2} strokeLinejoin="round" />
        <path d={path("bitcoin")} fill="none" stroke="#d9862f" strokeWidth={2} strokeLinejoin="round" />
        {lb && (
          <text x={x(lb.i) + 8} y={yb + 4} fontSize="12" fill="#ecebe6">
            Bitcoin {fmtShare(lb.v)}
          </text>
        )}
        {lt && (
          <text x={x(lt.i) + 8} y={yt + 4} fontSize="12" fill="#ecebe6">
            Tor {fmtShare(lt.v)}
          </text>
        )}
        <text x={L} y={H - 6} fontSize="12" fill="#8d929a">
          {day(h.series[0]!.date)}
        </text>
        <text x={W - R} y={H - 6} fontSize="12" fill="#8d929a" textAnchor="end">
          {day(h.series[n - 1]!.date)}
        </text>
      </svg>
      <figcaption>
        Share of Bitcoin nodes with a visible host (amber) and of Tor relays (blue), one value per day. Gaps are days
        when Bitcoin node data could not be fetched.
      </figcaption>
    </figure>
  );
}

function Side({ name, side, unit, dot }: { name: string; side: Host["bitcoin"]; unit: string; dot: string }) {
  return (
    <div className="host-side">
      <div className="host-side-head">
        <span className={`dot ${dot}`} /> {name}
      </div>
      {side.count > 0 ? (
        <>
          <div className="host-big num">{fmtShare(side.share)}</div>
          <div className="host-sub">
            {fmt(side.count)} {unit}
            {side.rank !== null && <>, rank {side.rank}</>}
          </div>
        </>
      ) : (
        <>
          <div className="host-big num muted">0%</div>
          <div className="host-sub">No {unit} here</div>
        </>
      )}
    </div>
  );
}

export default async function HostPage({ params }: Props) {
  const { slug } = await params;
  const hosts = loadHosts();
  const i = hosts.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const h = hosts[i]!;
  const prev = hosts[i - 1];
  const next = hosts[i + 1];
  const both = h.bitcoin.count > 0 && h.tor.count > 0;

  return (
    <ReportShell>
      <div className="wrap report-head">
        <p className="report-kicker">
          <a href="/hosts">Hosting providers</a>
        </p>
        <h1>{h.name}</h1>
        <p className="report-meta">
          {h.asn}, registered in {h.country}. Number {h.rank} of the {hosts.length} providers that matter most to
          Bitcoin and Tor together.
        </p>
      </div>

      <div className="wrap host-grid">
        <Side name="Bitcoin" side={h.bitcoin} unit="nodes with a visible host" dot="dot-btc" />
        <Side name="Tor" side={h.tor} unit="relays" dot="dot-tor" />
        <div className="host-outage">
          <h2>If {h.name} went down</h2>
          <p>
            {both ? "Both networks would be hit at once. " : ""}
            {h.bitcoin.count > 0 && (
              <>
                Bitcoin would lose {fmtShare(h.bitcoin.share)} of its nodes with a visible host, and {h.bitcoin.moreToHalf}{" "}
                more providers would then take out half (normally {h.bitcoin.before}).{" "}
              </>
            )}
            {h.tor.count > 0 && (
              <>
                Tor would lose {fmtShare(h.tor.share)} of its relays, and {h.tor.moreToHalf} more providers would then
                take out half (normally {h.tor.before}).
              </>
            )}
          </p>
          <a className="btn" href={`/en#whatif=${h.asn}`}>
            Try it in the simulator
          </a>
        </div>
      </div>

      <div className="wrap host-history">
        <h2>Share over time</h2>
        <ShareChart h={h} />
        <ShareChart h={h} narrow />
      </div>

      <nav className="wrap report-pager" aria-label="Other providers">
        {prev ? (
          <a className="btn" href={`/hosts/${prev.slug}`}>
            Number {prev.rank}: {prev.name}
          </a>
        ) : (
          <a className="btn" href="/hosts">
            All providers
          </a>
        )}
        {next ? (
          <a className="btn" href={`/hosts/${next.slug}`}>
            Number {next.rank}: {next.name}
          </a>
        ) : (
          <a className="btn" href="/hosts">
            All providers
          </a>
        )}
      </nav>
    </ReportShell>
  );
}
