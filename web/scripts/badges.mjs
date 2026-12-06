// Embeddable SVG badges and cards with the current hosting Nakamoto values.
// Pure string builders, tested in tests/badges.test.mjs at the repo root.

const esc = (t) =>
  String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Rough text width for 11 px sans-serif, good enough to size a badge. */
export function textWidth(text, size = 11) {
  let w = 0;
  for (const ch of String(text)) {
    if ("il.,:;|!' ".includes(ch)) w += 0.3;
    else if ("mwMW".includes(ch)) w += 0.85;
    else if (ch >= "A" && ch <= "Z") w += 0.68;
    else if (ch >= "0" && ch <= "9") w += 0.6;
    else w += 0.55;
  }
  return Math.ceil(w * size);
}

const MARK = (x, y, s, fill) => {
  const step = s / 3;
  const r = step * 0.32;
  let out = "";
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++) {
      if (row === 1 && col === 1) continue;
      out += `<circle cx="${(x + step * (col + 0.5)).toFixed(1)}" cy="${(y + step * (row + 0.5)).toFixed(1)}" r="${r.toFixed(2)}" fill="${fill}"/>`;
    }
  return out;
};

/** Small two-part badge: "Bitcoin hosting | 35 providers hold half". */
export function badgeSvg({ label, value, color, title }) {
  const lw = textWidth(label) + 34;
  const vw = textWidth(value) + 16;
  const w = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" viewBox="0 0 ${w} 22" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<rect width="${w}" height="22" rx="4" fill="#0b0c0e"/>
<rect x="${lw}" width="${vw}" height="22" rx="4" fill="${color}"/>
<rect x="${lw}" width="6" height="22" fill="${color}"/>
${MARK(8, 5, 12, "#ecebe6")}
<g font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="11">
<text x="26" y="15" fill="#ecebe6">${esc(label)}</text>
<text x="${lw + 8}" y="15" fill="#0b0c0e" font-weight="600">${esc(value)}</text>
</g>
</svg>
`;
}

/** Larger card: network, big number, what it means, date. */
export function cardSvg({ network, number, line, date, color }) {
  const W = 340;
  const H = 120;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${network}: ${number} ${line}. NoSinglePoint, ${date}.`)}">
<title>${esc(`${network}: ${number} ${line}`)}</title>
<rect width="${W}" height="${H}" rx="10" fill="#0b0c0e"/>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="9.5" fill="none" stroke="#33373f"/>
<g font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
<circle cx="22" cy="24" r="4" fill="${color}"/>
<text x="32" y="28" font-size="13" font-weight="600" fill="#ecebe6">${esc(network)}</text>
<text x="20" y="80" font-family="Georgia,'Times New Roman',serif" font-size="48" font-weight="600" fill="${color}">${esc(number)}</text>
<text x="${20 + textWidth(number, 48) * 0.95 + 12}" y="62" font-size="12" fill="#c3c5c9">${esc(line.split("|")[0] ?? "")}</text>
<text x="${20 + textWidth(number, 48) * 0.95 + 12}" y="78" font-size="12" fill="#c3c5c9">${esc(line.split("|")[1] ?? "")}</text>
<text x="20" y="106" font-size="11" fill="#8d929a">nosinglepoint.com · ${esc(date)}</text>
</g>
${MARK(W - 34, 14, 16, "#ecebe6")}
</svg>
`;
}
