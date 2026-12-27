// Draws the tab icon: "CG" made of dots on a rounded square. One place defines the
// shape, so the SVG file, the PNGs, the preview page and the colour-changing script agree.
export const FACE_COLOURS = { work: "#ffa9c2", make: "#3fcf8a", walk: "#ffcd1f", read: "#4f74e3" };
export const DARK = "#16130f";

// "CG" on a 7 by 5 grid: a C, a gap column, then a G. Each X is one dot. The same rows, pitch
// and radius are copied into public/site/tab-icon.js (a test checks they match).
export const CG_ROWS = ["XXX.XXX", "X...X..", "X...X.X", "X...X.X", "XXX.XXX"];
export const PITCH = 8.5, X0 = 6.5, Y0 = 15, R = 3.7;
export const C_DOTS = CG_ROWS.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === "X" ? [[X0 + x * PITCH, Y0 + y * PITCH]] : [])));

/** @param {{ square?: string, dot: string, shape?: "c" | "dot", round?: boolean }} o */
export function iconSvg({ square = DARK, dot, shape = "c", round = true }) {
  const dots = shape === "dot" ? [[32, 32, 19]] : C_DOTS.map(([x, y]) => [x, y, R]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">`
    + `<rect width="64" height="64"${round ? ' rx="14"' : ""} fill="${square}"/>`
    + dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${dot}"/>`).join("")
    + `</svg>`;
}
