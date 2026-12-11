import type { Metadata } from "next";
import { ReportShell } from "../reports/Chrome";
import { fmtDate, loadCards } from "./data";
import "../embed/embed.css";
import "./share.css";

export const metadata: Metadata = {
  title: "Share cards: one number per network",
  description:
    "Ready-made images for Bitcoin, Tor, Lightning and Nostr: how many hosting providers hold more than half, with the date of the data. Rebuilt with every daily update.",
  alternates: { canonical: "/share" },
};

export default function SharePage() {
  const cards = loadCards();
  return (
    <ReportShell>
      <div className="wrap report-head">
        <h1>Share cards</h1>
        <p className="report-lead">
          One number per network, always with the date of the data. The images are rebuilt with every daily update, so they
          show the latest day. Free to share; a link back is appreciated.
        </p>
      </div>
      <div className="wrap embed-list">
        {cards.map((c) => (
          <section key={c.id} className="embed-item" aria-labelledby={`share-${c.id}`}>
            <h2 id={`share-${c.id}`}>{c.network}</h2>
            <figure className="share-fig">
              <img
                src={`/share/card/${c.id}.png`}
                width={1200}
                height={630}
                loading="lazy"
                alt={`${c.network}: ${c.n} hosting provider${c.n === 1 ? "" : "s"} hold more than half. Data of ${fmtDate(c.date)}.`}
              />
            </figure>
            <p className="share-caption">{c.caption}</p>
            <p>
              <a href={`/share/card/${c.id}.png`} download={`nosinglepoint-${c.id}.png`}>
                Download the image (PNG)
              </a>
            </p>
          </section>
        ))}
      </div>
    </ReportShell>
  );
}
