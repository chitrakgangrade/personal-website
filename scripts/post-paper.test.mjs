// Checks that the paper behind posts (violet) and behind the versions list (the side's colour) is a clear tint and that text on it stays readable.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const face = (name) => {
  const line = html.split("\n").find((l) => l.includes(`[data-face="${name}"] {`) || (name === "work" && l.startsWith(":root, ")));
  const get = (v) => line.match(new RegExp(`--${v}: (#[0-9a-fA-F]{6})`))[1];
  return { paper: get("paper"), ink: get("ink"), soft: get("soft"), on: get("on") };
};
const linkColour = (name) => {
  const m = html.match(new RegExp(`\\[data-face="${name}"\\] \\.reading \\{ --on: (#[0-9a-fA-F]{6})`));
  return m && m[1];
};

const tints = { work: "#ffcddb", make: "#a9e6c8", walk: "#ffe58f", blog: "#dcd0ff" };

for (const [name, tint] of Object.entries(tints)) {
  test(`${name}: paper is a tint of its own colour, not near-white`, () => {
    const f = face(name);
    assert.equal(f.paper.toLowerCase(), tint);
    assert.ok(lum(f.paper) < 0.85, "too pale");
  });
  test(`${name}: text and links are readable on the tint`, () => {
    const f = face(name);
    assert.ok(ratio(f.ink, f.paper) >= 7, "body text");
    assert.ok(ratio(f.soft, f.paper) >= 4.5, "small text");
    assert.ok(ratio(linkColour(name) ?? f.on, f.paper) >= 4.5, "links");
  });
}
