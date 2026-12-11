// Läuft nach "next build": entfernt die twitter:-Meta-Tags, die Next.js aus openGraph ableitet.
// Dreier Labs nutzt X nicht mehr (Steve, 11.12.2026); Vorschaukarten kommen allein aus Open Graph.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = new URL("../out", import.meta.url).pathname;
const TAG = /<meta name="twitter:[^"]*" content="[^"]*"\/?>/g;
let n = 0;
(function lauf(ordner) {
  for (const name of readdirSync(ordner)) {
    const p = join(ordner, name);
    if (statSync(p).isDirectory()) { lauf(p); continue; }
    if (!name.endsWith(".html")) continue;
    const alt = readFileSync(p, "utf8"), neu = alt.replace(TAG, "");
    if (neu !== alt) { writeFileSync(p, neu); n++; }
  }
})(OUT);
console.log(`Ohne X: twitter-Tags aus ${n} Seiten entfernt`);
