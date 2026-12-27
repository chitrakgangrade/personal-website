// The pen for the stick figure drawings in blog posts. Every line wobbles a little, the same way each time, so a drawing can be made again.
// A drawing is 1080 wide and 950 high. (0, 0) is the top left. The ground is at GROUND, and people stand on it.
// A post's drawings live in scripts/draw/<post>.mjs. `npm run draw <post>` makes the pictures. See laptop.mjs for examples.
export const W = 1080, H = 950, GROUND = 880;
export const INK = "#12170f", WHITE = "#ffffff", GREEN = "#42d18c", PINK = "#ffabc4", YELLOW = "#ffd129", NAVY = "#141f45", RED = "#ed4540", GREY = "#b8c2bd", PAPER = "#fbf8ee", BLUE = "#5999f2", BOARD = "#212e2b", WOOD = "#734d33", SCREEN = "#404a54";

const rad = (d) => d * Math.PI / 180, n1 = (x) => +x.toFixed(1);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// The same "random" numbers every time.
const NOISE = (() => { let a = 7; return Array.from({ length: 997 }, () => { const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1; }; return [r(), r()]; }); })();

// How somebody holds their arms and legs: [upper, lower] angles in degrees. 0 hangs down, 90 points out to that side, 180 points up.
// l is the left of the picture and r the right. lean tips the body to the right.
export const STAND = { la: [-22, -12], ra: [22, 12], ll: [-9, -7], rl: [9, 7], lean: 0, tilt: 0 };
export const SHRUG = { ...STAND, la: [-55, -150], ra: [55, 150] };
export const HANDS_ON_HIPS = { ...STAND, la: [-60, 60], ra: [60, -60] };
export const CHEER = { ...STAND, la: [-130, -160], ra: [130, 160] };
export const THINK = { ...STAND, ra: [35, 165], la: [-15, 60], tilt: 6 };
export const BEHIND_A_DESK = { la: [-40, 50], ra: [40, -50], ll: [0, 0], rl: [0, 0], lean: 0, tilt: 0 };

export class Scene {
  /** measure(text, size, face) gives the width of a word. The maker passes it in, so this file needs no packages. */
  constructor(measure) { this.measure = measure; this.out = []; this.ink = INK; this.wobble = 2.6; this.at = [{ x: 0, y: 0, k: 1, r: 0 }]; this.heads = []; this.words = []; }
  background(colour) { this.out.push(`<rect width="${W}" height="${H}" fill="${colour}"/>`); }
  ground(y = GROUND) { this.poly([[60, y], [300, y], [700, y], [1020, y]], { w: 8 }); }

  // ---- where the pen is. Everything between push and pop is moved, turned (degrees) and scaled together.
  push(x, y, scale = 1, turn = 0) { const a = this.at.at(-1), c = Math.cos(rad(a.r)), s = Math.sin(rad(a.r)); this.at.push({ x: a.x + (x * c - y * s) * a.k, y: a.y + (x * s + y * c) * a.k, k: a.k * scale, r: a.r + turn }); this.out.push(`<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(${scale})">`); }
  pop() { this.at.pop(); this.out.push("</g>"); }
  real(x, y) { const a = this.at.at(-1), c = Math.cos(rad(a.r)), s = Math.sin(rad(a.r)); return [a.x + (x * c - y * s) * a.k, a.y + (x * s + y * c) * a.k, a.k]; }

  // ---- lines and shapes. o: w line width (0 for none), fill, col line colour, closed, smooth
  shaky(pts, closed, seed) {
    const out = [], n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], m = Math.max(1, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 45)); for (let j = 0; j < m; j++) out.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]); }
    if (!closed) out.push(pts.at(-1));
    return out.map(([x, y], i) => { const z = NOISE[(seed + i) % 997]; return [x + z[0] * this.wobble, y + z[1] * this.wobble]; });
  }
  poly(pts, { w = 10, fill = "none", col = this.ink, closed = false, smooth = false } = {}) {
    const p = this.shaky(pts, closed, Math.abs(Math.round(pts[0][0] * 3 + pts[0][1] * 7 + pts.length * 31)) % 900), xy = ([x, y]) => `${n1(x)} ${n1(y)}`, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let d;
    if (smooth && p.length > 2) {
      if (closed) d = `M${xy(mid(p.at(-1), p[0]))}` + p.map((q, i) => `Q${xy(q)} ${xy(mid(q, p[(i + 1) % p.length]))}`).join("");
      else d = `M${xy(p[0])}` + p.slice(1, -1).map((q, i) => `Q${xy(q)} ${xy(i === p.length - 3 ? p.at(-1) : mid(q, p[i + 2]))}`).join("");
    } else d = `M${p.map(xy).join("L")}`;
    this.out.push(`<path d="${d}${closed ? "Z" : ""}" fill="${fill}"${w ? ` stroke="${col}" stroke-width="${n1(w)}"` : ""}/>`);
  }
  line(x1, y1, x2, y2, w = 10, col) { this.poly([[x1, y1], [x2, y2]], { w, col }); }
  rect(x, y, w, h, o = {}) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { ...o, closed: true }); }
  circle(x, y, rx, o = {}) { const ry = o.ry ?? rx, n = Math.min(40, Math.max(10, Math.round((rx + ry) / 9))), old = this.wobble; this.wobble = Math.min(old, rx * .05 + .3); this.poly(Array.from({ length: n }, (_, i) => [x + Math.cos(i * 2 * Math.PI / n) * rx, y + Math.sin(i * 2 * Math.PI / n) * ry]), { ...o, closed: true, smooth: true }); this.wobble = old; }
  dot(x, y, r, col = this.ink) { this.out.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${col}"/>`); }

  // ---- words. face "brush" is for signs and speech, "hand" for small print. y is the middle of the line.
  text(t, x, y, size = 60, { col = this.ink, face = "hand", align = "middle" } = {}) {
    const w = this.measure(t, size, face), left = align === "middle" ? x - w / 2 : align === "end" ? x - w : x, [rx, ry, k] = this.real(left, y);
    this.words.push({ t, x: rx, y: ry - size * k * .4, w: w * k, h: size * k * .8, size: size * k });
    this.out.push(`<text x="${n1(x)}" y="${n1(y + size * .32)}" font-family="${face === "brush" ? "Caveat Brush" : "Patrick Hand"}" font-size="${size}" text-anchor="${align}" fill="${col}">${esc(t)}</text>`);
  }
  /** A sign: a box that fits its words. */
  sign(t, x, y, { size = 58, fill = WHITE, col = INK, line = INK, face = "hand" } = {}) { const w = this.measure(t, size, face) + size, h = size * 1.5; this.rect(x - w / 2, y - h / 2, w, h, { w: 9, fill, col: line }); this.text(t, x, y, size, { col, face }); }
  /** Something said, or thought. lines: one or two. The tail goes from the bubble to (tx, ty). */
  bubble(lines, x, y, tx, ty, { size = 72, think = false } = {}) {
    lines = [lines].flat(); const w = Math.max(...lines.map((l) => this.measure(l, size, "brush"))) + size * (think ? 2 : 1.1), h = lines.length * size + size * (think ? 1.2 : .7);
    if (think) {
      for (const [q, r] of [[.45, 20], [.8, 12]]) { const ey = y + Math.sign(ty - y) * h * .5; this.circle(x + (tx - x) * q, ey + (ty - ey) * q, r, { w: 8, fill: WHITE, col: INK }); }
      this.poly(Array.from({ length: 22 }, (_, i) => { const a = i * 2 * Math.PI / 22, k = 1 + .09 * (i % 2); return [x + Math.cos(a) * w / 2 * k, y + Math.sin(a) * h / 2 * k]; }), { w: 9, fill: WHITE, col: INK, closed: true, smooth: true });
    } else {
      const e = y + Math.sign(ty - y) * h / 2, bx = Math.max(x - w / 2 + 50, Math.min(x + w / 2 - 50, x + (tx - x) * .4)), tail = ty > y ? [[bx + 32, e], [tx, ty], [bx - 32, e]] : [[bx - 32, e], [tx, ty], [bx + 32, e]], [a, b, c, d] = [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
      this.poly(ty > y ? [a, b, c, ...tail, d] : [a, ...tail, b, c, d], { w: 9, fill: WHITE, col: INK, closed: true });
    }
    lines.forEach((l, i) => this.text(l, x, y + (i - (lines.length - 1) / 2) * size, size, { face: "brush", col: INK }));
  }

  // ---- people
  /** Our man. He has three hairs, and nobody else does. (x, y) is where he stands. Returns where his head and hands ended up. */
  man(x, y, pose = STAND, { scale = 1, eyes = "dot", mouth = "flat", look = [0, 0], hair = true, body, limbs = this.ink } = {}) {
    const go = ([a, b], deg, l) => [a + Math.sin(rad(deg)) * l, b + Math.cos(rad(deg)) * l], w = 13, up = 180 - pose.lean, ink = this.ink; this.ink = limbs; this.push(x, y, scale);
    const reach = Math.max(...[pose.ll, pose.rl].map(([a, b]) => (Math.cos(rad(a)) + Math.cos(rad(b))) * 105)), hip = [0, -reach], shoulder = go(hip, up, 185), neck = go(shoulder, up, 14), arms = go(hip, up, 160), hands = [];
    for (const g of ["ll", "rl"]) { const knee = go(hip, pose[g][0], 105), foot = go(knee, pose[g][1], 105); this.poly([hip, knee, foot], { w }); this.line(...foot, foot[0] + (g === "rl" ? 26 : -26), foot[1], w); }
    this.line(...hip, ...neck, w); body?.(this, hip, shoulder);
    for (const g of ["la", "ra"]) { const elbow = go(arms, pose[g][0], 88), hand = go(elbow, pose[g][1], 88); this.poly([arms, elbow, hand], { w }); hands.push(this.real(...hand).slice(0, 2)); }
    this.ink = INK; const head = go(neck, up - pose.tilt, 82); this.face(...head, 82, { eyes, mouth, look, hair });
    const top = this.real(...head).slice(0, 2); this.pop(); this.ink = ink; return { head: top, left: hands[0], right: hands[1] };
  }
  /** eyes: dot, wide, shut, half, x. mouth: flat, smile, sad, o, wavy. look moves the face: [-14, 6] looks down to the left. */
  face(x, y, r, { eyes = "dot", mouth = "flat", look = [0, 0], hair = false, fill = WHITE } = {}) {
    const k = r / 82, thick = Math.min(1, k * 1.2), [hx, hy, hk] = this.real(x, y); this.heads.push({ x: hx, y: hy, r: r * hk });
    this.circle(x, y, r, { w: 13 * thick, fill });
    if (hair) for (const d of [-1, 0, 1]) this.poly([[x + d * 10 * k, y - r], [x + d * 22 * k, y - r - 38 * k + Math.abs(d) * 8 * k]], { w: 9.75 * thick });
    const ey = y - 8 * k + look[1] * k, my = y + 34 * k, mx = x + look[0] * .7 * k;
    for (const d of [-1, 1]) {
      const cx = x + look[0] * k + d * 28 * k;
      if (eyes === "dot") this.dot(cx, ey, 9.5 * k);
      if (eyes === "wide") { this.circle(cx, ey, 19 * k, { w: 6 * k, fill: WHITE }); this.dot(cx + look[0] * .12 * k, ey, 7 * k); }
      if (eyes === "shut") this.poly([[cx - 14 * k, ey], [cx, ey + 9 * k], [cx + 14 * k, ey]], { w: 7 * k, smooth: true });
      if (eyes === "half") { this.dot(cx, ey + 3 * k, 9 * k); this.line(cx - 18 * k, ey - 6 * k, cx + 18 * k, ey - 6 * k, 8 * k); }
      if (eyes === "x") { this.line(cx - 12 * k, ey - 12 * k, cx + 12 * k, ey + 12 * k, 7 * k); this.line(cx + 12 * k, ey - 12 * k, cx - 12 * k, ey + 12 * k, 7 * k); }
    }
    const curve = (pts, w = 8) => this.poly(pts.map(([a, b]) => [mx + a * k, my + b * k]), { w: w * k, smooth: true });
    if (mouth === "flat") curve([[-18, 0], [18, 0]]);
    if (mouth === "smile") curve([[-26, -8], [0, 14], [26, -8]]);
    if (mouth === "sad") curve([[-24, 9], [0, -11], [24, 9]]);
    if (mouth === "wavy") curve([[-26, 0], [-12, -9], [0, 5], [12, -9], [26, 0]], 7);
    if (mouth === "o") this.circle(mx, my, 13 * k, { ry: 16 * k, w: 6 * k, fill: INK });
  }
  /** Stands for any machine. mood: happy, flat, panic. arms: degrees, 0 down and 180 up. */
  robot(x, y, { scale = 1, mood = "flat", arms = [15, 15], col = GREY } = {}) {
    const E = mood === "panic" ? RED : GREEN; this.push(x, y, scale);
    for (const d of [-45, 45]) this.circle(d, -18, 20, { w: 9, fill: INK });
    this.rect(-75, -190, 150, 150, { fill: col }); this.rect(-40, -150, 80, 50, { w: 7, fill: WHITE }); [RED, YELLOW, GREEN].forEach((c, i) => this.dot(-22 + i * 22, -125, 7, c));
    [-1, 1].forEach((d, i) => { const a = rad(arms[i]), ex = d * (75 + Math.sin(a) * 105), ey = -150 + Math.cos(a) * 105; this.line(d * 75, -150, ex, ey); this.poly([[ex - 14, ey - 16], [ex, ey], [ex + 14, ey - 16]], { w: 8 }); });
    this.rect(-90, -330, 180, 130, { fill: col }); this.line(0, -330, 0, -370, 8); this.dot(0, -380, 13, YELLOW); this.rect(-68, -310, 136, 90, { w: 6, fill: BOARD });
    for (const d of [-32, 32]) { if (mood === "happy") this.poly([[d - 14, -268], [d, -284], [d + 14, -268]], { w: 8, col: E }); else if (mood === "panic") this.circle(d, -276, 15, { w: 7, col: E }); else this.dot(d, -274, 9, E); }
    if (mood === "happy") this.poly([[-20, -246], [0, -236], [20, -246]], { w: 7, col: E }); else if (mood === "panic") this.circle(0, -243, 13, { ry: 9, w: 6, col: E }); else this.line(-16, -242, 16, -242, 7, E);
    this.pop();
  }

  svg() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" stroke-linecap="round" stroke-linejoin="round">${this.out.join("")}</svg>`; }

  /** What usually goes wrong, found without looking: words off the edge, words over a face or over other words, words too small for a phone. */
  problems() {
    const out = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    this.words.forEach((a, i) => {
      if (a.x < 20 || a.x + a.w > W - 20 || a.y < 10 || a.y + a.h > H - 10) out.push(`"${a.t}" runs off the edge`);
      if (a.size < 42) out.push(`"${a.t}" is too small to read on a phone`);
      for (const h of this.heads) if (hit(a, { x: h.x - h.r, y: h.y - h.r, w: h.r * 2, h: h.r * 2 })) out.push(`"${a.t}" covers a face`);
      for (const b of this.words.slice(i + 1)) if (hit(a, b)) out.push(`"${a.t}" is on top of "${b.t}"`);
    });
    for (const h of this.heads) if (h.x - h.r < 0 || h.x + h.r > W || h.y - h.r < 0) out.push("a head is cut off");
    return out;
  }
}
