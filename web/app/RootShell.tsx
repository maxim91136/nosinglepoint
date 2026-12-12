import type { Metadata } from "next";
import { Public_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const serif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const TITLE = "NoSinglePoint.com: how centralized Bitcoin, Tor, Lightning and Nostr really are";
const DESCRIPTION =
  "Daily, open data on how few hosting providers and countries run Bitcoin nodes, Tor relays, Lightning and Nostr: Nakamoto coefficient, HHI, an outage simulator, monthly reports and a 3D map.";

export const siteMetadata: Metadata = {
  metadataBase: new URL("https://nosinglepoint.com"),
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    types: { "application/atom+xml": [{ url: "/feed.xml", title: "NoSinglePoint.com changes" }] },
  },
  appleWebApp: { title: "NoSinglePoint.com" },
  openGraph: {
    type: "website",
    url: "https://nosinglepoint.com",
    siteName: "NoSinglePoint.com",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "NoSinglePoint.com" }],
  },
};

// Person node as in the Dreier Labs standard (no Organization). Inline, so validators need no lookup.
const STEVE = { "@type": "Person", "@id": "https://dreierlabs.com/#steve", name: "Steve Dreier", url: "https://dreierlabs.com/" };

// Structured data for search engines and AI assistants: the site and its open datasets.
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://nosinglepoint.com/#site",
      url: "https://nosinglepoint.com/",
      name: "NoSinglePoint",
      description: DESCRIPTION,
      inLanguage: ["en", "de"],
      publisher: STEVE,
    },
    {
      "@type": "Dataset",
      "@id": "https://nosinglepoint.com/#data",
      name: "NoSinglePoint: hosting and country concentration of Bitcoin, Tor, Lightning and Nostr",
      description:
        "Daily snapshots of how many hosting providers (ASNs) and countries run more than half of the Bitcoin nodes, Tor relays, Lightning nodes and Nostr relays, with Nakamoto coefficient and HHI.",
      url: "https://nosinglepoint.com/",
      creator: STEVE,
      license: "https://creativecommons.org/licenses/by/4.0/",
      isAccessibleForFree: true,
      temporalCoverage: "2026-08/..",
      measurementTechnique: "Nakamoto coefficient and Herfindahl-Hirschman Index per network, computed from public node and relay lists resolved to ASNs",
      distribution: [
        { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: "https://nosinglepoint.com/data/network.json" },
        { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: "https://nosinglepoint.com/data/reports.json" },
        { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: "https://nosinglepoint.com/data/hosts.json" },
      ],
    },
  ],
};

export function RootShell({ lang, children }: { lang: "de" | "en"; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`${serif.variable} ${sans.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        {/* Umzug zum 15.12.2026: gleiche Daten und Seiten im Bereich „Netze“ von NotSoDeFi. */}
        <p className="move-notice" role="note" lang={lang}>
          {lang === "de" ? (
            <>
              <strong>Umzug:</strong> NoSinglePoint zieht am 15. Dezember 2026 zu NotSoDeFi um. Alle Daten und Seiten gibt es schon
              jetzt unter <a href="https://notsodefi.com/de/networks">notsodefi.com/de/networks</a>.
            </>
          ) : (
            <>
              <strong>Moving:</strong> NoSinglePoint moves to NotSoDeFi on 15 December 2026. All data and pages are already at{" "}
              <a href="https://notsodefi.com/networks">notsodefi.com/networks</a>.
            </>
          )}
        </p>
        {children}
        <script src="/frisch.js" defer />
      </body>
    </html>
  );
}
