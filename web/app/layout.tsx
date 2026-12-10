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

export const metadata: Metadata = {
  metadataBase: new URL("https://nosinglepoint.com"),
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/",
    types: { "application/atom+xml": [{ url: "/feed.xml", title: "NoSinglePoint.com changes" }] },
  },
  appleWebApp: { title: "NoSinglePoint.com" },
  openGraph: {
    type: "website",
    url: "https://nosinglepoint.com",
    siteName: "NoSinglePoint.com",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        {children}
        <script src="/frisch.js" defer />
      </body>
    </html>
  );
}
