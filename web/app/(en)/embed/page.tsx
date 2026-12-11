import type { Metadata } from "next";
import { existsSync } from "node:fs";
import path from "node:path";
import { ReportShell } from "../reports/Chrome";
import CopyBox from "./CopyBox";
import "./embed.css";

export const metadata: Metadata = {
  title: "Embed the numbers: badges and cards",
  description:
    "Free badges and cards that show how many hosting providers hold half of Bitcoin, Tor and Lightning, updated every day.",
  alternates: { canonical: "/embed" },
};

const SITE = "https://nosinglepoint.com";
const NETWORKS = [
  { id: "bitcoin", name: "Bitcoin" },
  { id: "tor", name: "Tor" },
  { id: "lightning", name: "Lightning" },
  { id: "nostr", name: "Nostr" },
];

export default function EmbedPage() {
  const available = NETWORKS.filter((n) => existsSync(path.join(process.cwd(), "public", "badge", `${n.id}.svg`)));
  return (
    <ReportShell>
      <div className="wrap report-head">
        <h1>Embed the numbers</h1>
        <p className="report-lead">
          Show on your own site or README how many hosting providers hold half of a network. The images update every
          day and link back here. Free to use, no tracking, no script: just an image.
        </p>
      </div>
      <div className="wrap embed-list">
        {available.map((n) => {
          const badge = `${SITE}/badge/${n.id}.svg`;
          const card = `${SITE}/badge/${n.id}-card.svg`;
          return (
            <section key={n.id} className="embed-item" aria-labelledby={`embed-${n.id}`}>
              <h2 id={`embed-${n.id}`}>{n.name}</h2>
              <div className="embed-previews">
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/badge/${n.id}.svg`} alt={`${n.name} hosting badge`} />
                  <figcaption>Badge</figcaption>
                </figure>
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/badge/${n.id}-card.svg`} alt={`${n.name} hosting card`} width={340} height={120} />
                  <figcaption>Card</figcaption>
                </figure>
              </div>
              <div className="embed-codes">
                <CopyBox label="Markdown (badge)" code={`[![${n.name} hosting](${badge})](${SITE})`} />
                <CopyBox
                  label="HTML (card)"
                  code={`<a href="${SITE}"><img src="${card}" width="340" height="120" alt="${n.name}: hosting providers that hold half, from NoSinglePoint.com"></a>`}
                />
              </div>
            </section>
          );
        })}
      </div>
      <div className="wrap">
        <p className="report-note">
          The values are the hosting Nakamoto coefficient of the latest daily snapshot (for Lightning: by channel
          capacity). Images are cached for up to an hour. Need the raw numbers instead? Use{" "}
          <a href="/data/network.json">network.json</a>. Code and methodology are open on{" "}
          <a href="https://github.com/maxim91136/nosinglepoint">GitHub</a>.
        </p>
      </div>
    </ReportShell>
  );
}
