// Draws the tab icon: a "C" made of seven dots on a rounded square. One place defines the
// shape, so the SVG file, the PNGs, the preview page and the colour-changing script agree.
export const FACE_COLOURS = { work: "#ffa9c2", make: "#3fcf8a", walk: "#ffcd1f", read: "#4f74e3" };
export const DARK = "#16130f";

// A 3 by 3 grid with the middle and the right-hand middle left out reads as a C, even at 16 px.
const AT = [14, 32, 50];
export const C_DOTS = [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 2], [2, 2]].map(([x, y]) => [AT[x], AT[y]]);

/** @param {{ square?: string, dot: string, shape?: "c" | "dot", round?: boolean }} o */
export function iconSvg({ square = DARK, dot, shape = "c", round = true }) {
  const dots = shape === "dot" ? [[32, 32, 19]] : C_DOTS.map(([x, y]) => [x, y, 7]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">`
    + `<rect width="64" height="64"${round ? ' rx="14"' : ""} fill="${square}"/>`
    + dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${dot}"/>`).join("")
    + `</svg>`;
}
