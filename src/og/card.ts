// The picture people see when a page is shared on WhatsApp, LinkedIn and the like: 1200 by 630,
// in the page's own colours, with the full stop in the colour of the next side. Same look as public/og-image.png.
import { Resvg } from "@resvg/resvg-js";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { join } from "node:path";

const COLOURS: Record<string, { bg: string; ink: string; dot: string }> = {
  work: { bg: "#ffa9c2", ink: "#35061a", dot: "#3fcf8a" },
  make: { bg: "#3fcf8a", ink: "#04291a", dot: "#ffcd1f" },
  walk: { bg: "#ffcd1f", ink: "#271c00", dot: "#1b3c9c" },
  read: { bg: "#1b3c9c", ink: "#f5f3ff", dot: "#ffa9c2" },
  blog: { bg: "#b9a2ff", ink: "#1c0a42", dot: "#ffa9c2" },
  stats: { bg: "#ff8a4c", ink: "#2e1000", dot: "#ffcd1f" },
};
// The build runs from another folder than the source, so the fonts are found from the project's root.
const font = (name: string) => {
  const file = join(process.cwd(), "src/og", name);
  return existsSync(file) ? file : fileURLToPath(new URL(name, import.meta.url));
};
const options = {
  font: { fontFiles: [font("mona-sans-bold.ttf"), font("mona-sans-medium.ttf")], loadSystemFonts: false, defaultFontFamily: "Mona Sans bold" },
};
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const text = (s: string, x: number, y: number, size: number, ink: string, family = "bold") =>
  `<text x="${x}" y="${y}" font-family="Mona Sans ${family}" font-size="${size}" letter-spacing="${family === "bold" ? -size * 0.032 : -0.3}" fill="${ink}">${esc(s)}</text>`;
// Where the ink of a line ends, measured from where the line starts.
const width = (s: string, size: number) => {
  const box = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="300">${text(s, 0, 200, size, "#000")}</svg>`, options).getBBox();
  return box ? box.x + box.width : 0;
};

const LEFT = 80, ROOM = 1040, TALLEST = 330;

/** Splits a title over lines: as large as fits, and never one short word alone at the end if it can be helped. */
function fit(title: string) {
  const words = title.split(/\s+/);
  for (let size = 104; ; size -= 4) {
    const wrap = (room: number) => words.reduce<string[]>((lines, w) => {
      const last = lines.at(-1);
      if (last !== undefined && width(`${last} ${w}`, size) <= room) lines[lines.length - 1] = `${last} ${w}`;
      else lines.push(w);
      return lines;
    }, []);
    // Room for the coloured full stop.
    let lines = wrap(ROOM - size * 0.3);
    if (size > 40 && (lines.length * size > TALLEST || lines.some((l) => width(l, size) > ROOM - size * 0.3))) continue;
    for (let room = ROOM - 60; room > ROOM / 2; room -= 40) {
      const tighter = wrap(room);
      if (tighter.length > lines.length) break;
      lines = tighter;
    }
    return { size, lines };
  }
}

export function card(o: { title: string; side: string; foot: string }): Buffer {
  const c = COLOURS[o.side] ?? COLOURS.read;
  const { size, lines } = fit(o.title);
  const top = 315 - ((lines.length - 1) * size) / 2 + size * 0.36;
  const last = top + (lines.length - 1) * size;
  const ends = /[.?!…]$/.test(o.title);
  const r = size * 0.1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="${c.bg}"/>
    ${text("Chitrak Gangrade", LEFT, 105, 31, c.ink)}
    ${lines.map((l, i) => text(l, LEFT, top + i * size, size, c.ink)).join("\n")}
    ${ends ? "" : `<circle cx="${LEFT + width(lines.at(-1)!, size) + r * 1.7}" cy="${last - r}" r="${r}" fill="${c.dot}"/>`}
    ${text(o.foot, LEFT, 549, 28, c.ink, "medium")}
  </svg>`;
  return Buffer.from(new Resvg(svg, options).render().asPng());
}
