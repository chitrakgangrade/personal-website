// Writes the tab icon files in public/: node scripts/make-icons.mjs
// The phone icon has a square, opaque background, because phones round the corners themselves.
import { writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import { DARK, FACE_COLOURS, iconSvg } from "../src/utils/tab-icon.js";

const png = (svg, size) => new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();
const pink = FACE_COLOURS.work;

writeFileSync("public/favicon-v2.svg", iconSvg({ dot: pink }) + "\n");
writeFileSync("public/favicon-v2-32x32.png", png(iconSvg({ dot: pink }), 32));
writeFileSync("public/apple-touch-icon-v2.png", png(iconSvg({ dot: pink, round: false }), 180));
console.log("Wrote favicon-v2.svg, favicon-v2-32x32.png, apple-touch-icon-v2.png", DARK);
