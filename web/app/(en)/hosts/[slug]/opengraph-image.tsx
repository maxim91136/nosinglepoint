// Preview card for a shared provider page: its name and its share in Bitcoin and Tor.
// Drawn at build time from the same data as the page; own colours, no logos.
import { ImageResponse } from "next/og";
import { fmtShare, loadHosts } from "../data";

export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Share of Bitcoin nodes and Tor relays at one hosting provider";

export function generateStaticParams() {
  return loadHosts().map((h) => ({ slug: h.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const h = loadHosts().find((x) => x.slug === slug)!;
  const stat = (label: string, value: string, color: string) => (
    <div style={{ display: "flex", flexDirection: "column", marginRight: 90 }}>
      <div style={{ fontSize: 120, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 34, color: "#8d929a" }}>{label}</div>
    </div>
  );
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0b0c0e",
          color: "#ece9e1",
        }}
      >
        <div style={{ display: "flex", fontSize: 32, color: "#8d929a" }}>NoSinglePoint · hosting provider</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 700 }}>{h.name}</div>
          <div style={{ display: "flex", fontSize: 34, color: "#8d929a", marginBottom: 40 }}>
            {h.asn} · {h.country}
          </div>
          <div style={{ display: "flex" }}>
            {stat("of Bitcoin nodes", fmtShare(h.bitcoin.share), "#d9862f")}
            {stat("of Tor relays", fmtShare(h.tor.share), "#5b8ce6")}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#8d929a" }}>nosinglepoint.com · daily open data</div>
      </div>
    ),
    size,
  );
}
