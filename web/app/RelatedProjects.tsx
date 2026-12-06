import pkg from "../package.json";
import { Wordmark } from "./Logo";
import "./footer.css";

const PROJECTS = [
  {
    name: "SatoshisGrid",
    url: "https://satoshisgrid.com",
    description: "Bitcoin network visualization",
  },
  {
    name: "NotSoDeFi",
    url: "https://notsodefi.com",
    description: "DeFi decentralization framework",
  },
  {
    name: "Bittensor-Labs",
    url: "https://bittensor-labs.com",
    description: "Bittensor network & subnet dashboard",
  },
];

export default function RelatedProjects() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-brand">
            <Wordmark />
            <p>Daily, open data on how concentrated Bitcoin and Tor really are.</p>
          </div>
          <div className="footer-series">
            <p className="footer-head">Part of a series on network decentralization</p>
            <ul>
              {PROJECTS.map((p) => (
                <li key={p.url}>
                  <a href={p.url}>{p.name}</a>
                  <span>{p.description}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            A project by <a href="https://dreierlabs.com">Dreier Labs™</a>
          </span>
          <a href="https://dreierlabs.com/impressum.html">Impressum</a>
          <a href="https://dreierlabs.com/datenschutz.html">Datenschutz</a>
          <a href="https://github.com/maxim91136/nosinglepoint">Source on GitHub</a>
          <a href="/reports">Monthly reports</a>
          <a href="/hosts">Hosting providers</a>
          <a href="/embed">Embed</a>
          <a href="/feed.xml">Feed</a>
          <a href={`https://github.com/maxim91136/nosinglepoint/releases/tag/v${pkg.version}`}>v{pkg.version}</a>
          {/* Dreier-Labs-360-Siegel: Bild liegt als /dl360.svg auf dieser Seite, täglicher Abgleich per .github/workflows/dl360.yml (Vorgabe Dreier Labs) */}
          <a
            id="dl360-marke"
            className="footer-seal"
            href="https://dreierlabs.com/en/audit/#dl360-nosinglepoint.com"
            title="Dreier Labs 360 Seal: current result on dreierlabs.com"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/dl360.svg" width={36} height={36} alt="" />
            Dreier Labs 360 Seal
          </a>
        </div>
      </div>
    </footer>
  );
}
