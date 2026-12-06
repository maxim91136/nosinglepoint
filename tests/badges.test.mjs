import { test } from "node:test";
import assert from "node:assert/strict";
import { badgeSvg, cardSvg, textWidth } from "../web/scripts/badges.mjs";

test("badges: width grows with text", () => {
  assert.ok(textWidth("35 providers hold half") > textWidth("35"));
  assert.ok(textWidth("WWW") > textWidth("iii"));
});

test("badges: badge is valid-looking SVG with escaped text and title", () => {
  const svg = badgeSvg({ label: "Bitcoin <hosting>", value: "35 & more", color: "#e0913a", title: "t" });
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="\d+" height="22"/);
  assert.match(svg, /Bitcoin &lt;hosting&gt;/);
  assert.match(svg, /35 &amp; more/);
  assert.doesNotMatch(svg, /<hosting>/);
});

test("badges: card carries number, both lines and date", () => {
  const svg = cardSvg({ network: "Tor", number: "13", line: "hosting providers run|more than half of all relays", date: "6 Dec 2026", color: "#7196e6" });
  assert.match(svg, />13</);
  assert.match(svg, /hosting providers run/);
  assert.match(svg, /more than half of all relays/);
  assert.match(svg, /6 Dec 2026/);
});
