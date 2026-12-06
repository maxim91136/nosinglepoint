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

const TITLE = "NoSinglePoint: Bitcoin and Tor decentralization by hosting provider";
const DESCRIPTION =
  "Interactive 3D map of how concentrated Bitcoin nodes, mining pools and Tor relays really are across hosting providers (ASNs). Daily snapshots, Nakamoto coefficient and HHI, open data.";

export const metadata: Metadata = {
  metadataBase: new URL("https://nosinglepoint.com"),
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/",
    types: { "application/atom+xml": [{ url: "/feed.xml", title: "NoSinglePoint changes" }] },
  },
  appleWebApp: { title: "NoSinglePoint" },
  openGraph: {
    type: "website",
    url: "https://nosinglepoint.com",
    siteName: "NoSinglePoint",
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
