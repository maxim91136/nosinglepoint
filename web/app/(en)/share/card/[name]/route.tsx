// Share card as a PNG (1200x630): one number, one sentence, the date. Drawn at build time.
import { ImageResponse } from "next/og";
import { CARD_IDS, fmtDate, loadCards } from "../../data";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return loadCards().map((c) => ({ name: `${c.id}.png` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const id = name.replace(/\.png$/, "");
  const c = loadCards().find((x) => x.id === id && CARD_IDS.includes(x.id))!;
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
        <div style={{ display: "flex", fontSize: 32, color: "#8d929a" }}>
          <span style={{ color: c.color, fontWeight: 700, marginRight: 16 }}>{c.network}</span>
          <span>NoSinglePoint</span>
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 320, fontWeight: 700, color: c.color, marginRight: 56, lineHeight: 1 }}>
            {c.n}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 44, lineHeight: 1.25, width: 640 }}>{c.headline}</div>
            {c.lines.map((l) => (
              <div key={l} style={{ display: "flex", fontSize: 28, color: "#8d929a", marginTop: 20 }}>
                {l}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#8d929a" }}>
          Data of {fmtDate(c.date)} · nosinglepoint.com · open data, no tracking
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
