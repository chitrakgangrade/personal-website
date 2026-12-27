// Makes the drawings of a post: `npm run draw laptop` reads scripts/draw/laptop.mjs and writes public/blog-art/laptop/<name>.webp.
// It also puts all of them on one sheet, at the size of a phone, to look at: .draw/<post>.png (not in Git).
// `npm run draw laptop -- --sheet` makes only the sheet. Name one drawing after the post to make just that one.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { H, Scene, W } from "./draw/kit.mjs";

const here = dirname(fileURLToPath(import.meta.url));

export async function maker() {
  const { Resvg } = await import("@resvg/resvg-js");
  const options = { font: { fontFiles: ["caveat-brush.ttf", "patrick-hand.ttf"].map((f) => join(here, "draw/fonts", f)), loadSystemFonts: false, defaultFontFamily: "Patrick Hand" } }, known = {};
  const measure = (t, size, face) => size * (known[face + t] ??= (() => { const box = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="9000" height="300"><text x="0" y="200" font-size="100" font-family="${face === "brush" ? "Caveat Brush" : "Patrick Hand"}">${t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text></svg>`, options).getBBox(); return box ? (box.x + box.width) / 100 : 0; })());
  return { scene: () => new Scene(measure), png: (svg, width = W) => new Resvg(svg, { ...options, fitTo: { mode: "width", value: width } }).render().asPng() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [post, ...rest] = process.argv.slice(2), sheetOnly = rest.includes("--sheet"), only = rest.find((r) => !r.startsWith("--"));
  if (!/^[a-z0-9-]+$/.test(post ?? "")) { console.error("Which post? For example: npm run draw laptop"); process.exit(1); }
  const { default: drawings } = await import(`./draw/${post}.mjs`), { default: sharp } = await import("sharp"), { scene, png } = await maker();
  const names = Object.keys(drawings).filter((n) => !only || n === only), out = join(here, "../public/blog-art", post), tiles = []; let wrong = 0;
  if (!names.length) { console.error(`There is no drawing called ${only}.`); process.exit(1); }
  mkdirSync(join(here, "../.draw"), { recursive: true }); mkdirSync(out, { recursive: true });
  for (const name of names) {
    const s = scene(); drawings[name](s); const svg = s.svg();
    for (const p of s.problems()) { wrong++; console.log(`${name}: ${p}`); }
    if (!sheetOnly) await sharp(png(svg)).webp({ quality: 88, effort: 6 }).toFile(join(out, `${name}.webp`));
    tiles.push(png(svg, 335));
  }
  const cols = Math.min(4, tiles.length), h = Math.round(335 * H / W), sheet = join(here, "../.draw", `${post}.png`);
  await sharp({ create: { width: cols * 350, height: Math.ceil(tiles.length / cols) * (h + 15), channels: 3, background: "#fff" } }).composite(tiles.map((input, i) => ({ input, left: i % cols * 350, top: Math.floor(i / cols) * (h + 15) }))).png().toFile(sheet);
  console.log(`${names.length} drawing${names.length === 1 ? "" : "s"}${wrong ? `, ${wrong} to look at` : ", nothing obviously wrong"}. Look at them here: ${sheet}`);
}
