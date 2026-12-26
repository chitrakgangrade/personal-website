// Small things made once and used many times: windows, bikes, people, cars, boats, lamps. Units are metres, y is up, and everything faces +z.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), Z = new T.Vector3(), C = new T.Color();
// Gives a shape one colour and a place, and drops what it does not need, so that shapes can be joined. Pure white means: take the colour of each copy.
export const put = (g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => {
  const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!["position", "normal"].includes(k)) q.deleteAttribute(k);
  Z.set(...(Array.isArray(s) ? s : [s, s, s])); q.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Z)); C.set(color); const n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); q.setAttribute("color", new T.BufferAttribute(a, 3)); return q;
};
export const join = (l) => mergeGeometries(l.filter(Boolean));
export const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const ball = (r, a = 12, b = 8) => new T.SphereGeometry(r, a, b), pill = (r, l, a = 4, b = 8) => new T.CapsuleGeometry(r, l, a, b), rod = (r, l, n = 6, r2 = r) => new T.CylinderGeometry(r2, r, l, n), ring = (r, t, a = 5, b = 20) => new T.TorusGeometry(r, t, a, b);
const between = (a, b, r, color, n = 5) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = rod(r, l, n), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.applyQuaternion(q); return put(g, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
// A side view pushed out to a width, with soft edges. Used for cars and boats.
const slab = (pts, width, bevel = 0.08, curve = true) => { const s = new T.Shape(); pts.forEach((p, i) => { if (!i) s.moveTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]); }); const g = new T.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: curve ? 6 : 1 }); g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g; };

// ---------- windows and doors, one metre square; they are stretched to fit ----------
const WHITE = "#fdf8ec";
export const windowFrame = () => join([put(box(1.16, 0.1, 0.12), WHITE, 0, 0.5, 0.03), put(box(1.24, 0.07, 0.22), WHITE, 0, -0.52, 0.08), put(box(0.1, 1, 0.1), WHITE, -0.5, 0, 0.02), put(box(0.1, 1, 0.1), WHITE, 0.5, 0, 0.02), put(box(0.92, 0.06, 0.08), WHITE, 0, 0.1, 0.02), put(box(0.045, 0.4, 0.05), WHITE, 0, 0.3, 0.01), put(box(0.035, 0.55, 0.04), WHITE, 0, -0.2, 0.005)]);
export const lintel = () => put(box(1.3, 0.13, 0.07), "#ffffff", 0, 0.62, 0.02);
export const door = () => join([put(box(1, 1, 0.08), "#ffffff", 0, 0, 0), ...[-0.24, 0.24].flatMap((x) => [put(box(0.34, 0.3, 0.05), "#d8d8d8", x, 0.12, 0.04), put(box(0.34, 0.28, 0.05), "#d8d8d8", x, -0.26, 0.04)]), put(ball(0.045, 8, 6), "#f2c14e", 0.4, -0.05, 0.09)]);
export const doorFrame = () => join([put(box(0.13, 1.3, 0.2), WHITE, -0.56, 0.12, 0.03), put(box(0.13, 1.3, 0.2), WHITE, 0.56, 0.12, 0.03), put(box(1.42, 0.12, 0.34), WHITE, 0, 0.82, 0.08), put(box(1, 0.05, 0.12), WHITE, 0, 0.52, 0.03)]);
export const steps = () => join([put(box(1.7, 0.18, 1.0), "#b9b4aa", 0, 0.09, 0.42), put(box(1.6, 0.18, 0.68), "#c4bfb4", 0, 0.27, 0.28), put(box(1.5, 0.18, 0.36), "#cdc8bd", 0, 0.45, 0.14)]);
export const hoist = () => join([put(box(0.16, 0.2, 1.15), "#4a3528", 0, 0, 0.5), put(ring(0.08, 0.02, 4, 8), "#2b2b2b", 0, -0.2, 0.95)]);
export const awning = () => { const l = []; for (let i = 0; i < 10; i++) { const c = i % 2 ? "#fff6e6" : "#ffffff"; l.push(put(box(0.1, 0.04, 1.15), i % 2 ? c : "#ffffff", -0.45 + i * 0.1, -0.22, 0.52, 0.42), put(box(0.1, 0.2, 0.03), i % 2 ? c : "#ffffff", -0.45 + i * 0.1, -0.54, 1.03)); } return join(l); };
export const planter = () => { const l = [put(box(0.95, 0.2, 0.24), "#8a5a3c", 0, 0, 0)]; for (let i = 0; i < 9; i++) l.push(put(ball(0.11, 7, 5), ["#5da04c", "#76b85c", "#4c8f45"][i % 3], -0.42 + i * 0.105, 0.14 + (i % 2) * 0.05, (i % 3) * 0.05 - 0.04)); for (let i = 0; i < 8; i++) l.push(put(ball(0.065, 7, 5), ["#ff7f9f", "#ffd24a", "#fefefe", "#e8463c"][i % 4], -0.4 + i * 0.115, 0.24 + (i % 3) * 0.04, 0.08 - (i % 2) * 0.09)); return join(l); };
export const pot = () => join([put(rod(0.17, 0.32, 10, 0.23), "#b8623e", 0, 0.16, 0), put(ball(0.3, 9, 7), "#5da04c", 0, 0.58, 0), put(ball(0.2, 8, 6), "#7cbd62", 0.13, 0.78, 0.06), put(ball(0.07, 6, 5), "#ff8fae", 0.1, 0.92, 0.2), put(ball(0.07, 6, 5), "#ff8fae", -0.16, 0.76, 0.2), put(ball(0.06, 6, 5), "#ffd24a", 0.27, 0.66, 0.16)]);

// ---------- on the street ----------
export const lamp = () => join([put(rod(0.2, 0.5, 10, 0.13), "#29433a", 0, 0.25), put(rod(0.085, 2.9, 8, 0.055), "#2f4d42", 0, 1.9), put(ring(0.1, 0.03, 5, 10), "#2f4d42", 0, 0.62, 0, Math.PI / 2), put(box(0.62, 0.05, 0.05), "#2f4d42", 0, 3.1), put(rod(0.12, 0.14, 6, 0.17), "#29433a", 0, 3.42), put(rod(0.3, 0.2, 6, 0.1), "#29433a", 0, 4.13), put(ball(0.07, 6, 5), "#d9a93a", 0, 4.3)]);
export const lantern = () => rod(0.17, 0.55, 6, 0.28).translate(0, 3.75, 0);
export const bollard = () => join([put(rod(0.1, 0.78, 8, 0.085), "#6e2f28", 0, 0.39), put(ball(0.1, 8, 5), "#7c362d", 0, 0.8), put(rod(0.108, 0.05, 8), "#8a4036", 0, 0.66), ...[0.3, 0.42, 0.54].map((y) => put(box(0.05, 0.05, 0.02), "#f3e6cf", 0, y, 0.095, 0, 0, Math.PI / 4))]);
export const bike = (wheels = true) => { const f = "#ffffff", k = "#26262b", l = [...(wheels ? [-0.55, 0.55].flatMap((z) => [put(ring(0.34, 0.028, 5, 18), k, 0, 0.36, z, 0, Math.PI / 2), put(ring(0.31, 0.01, 3, 14), "#cfd2d6", 0, 0.36, z, 0, Math.PI / 2)]) : []), between([0, 0.36, -0.55], [0, 0.34, -0.06], 0.02, f), between([0, 0.34, -0.06], [0, 0.88, -0.22], 0.024, f), between([0, 0.36, -0.55], [0, 0.76, -0.19], 0.017, f), between([0, 0.34, -0.06], [0, 0.78, 0.4], 0.026, f), between([0, 0.36, 0.55], [0, 1.06, 0.35], 0.022, f), between([-0.27, 1.1, 0.22], [0, 1.08, 0.36], 0.017, k), between([0.27, 1.1, 0.22], [0, 1.08, 0.36], 0.017, k), put(pill(0.07, 0.13, 3, 7), "#5a3a28", 0, 0.93, -0.25, Math.PI / 2), put(box(0.13, 0.03, 0.42), k, 0, 0.75, -0.56), put(ball(0.05, 7, 5), "#fff2b8", 0, 0.88, 0.47), put(ball(0.035, 6, 4), "#ff3b30", 0, 0.68, -0.8)]; return join(l); };
export const crate = () => join([put(box(0.42, 0.24, 0.32), "#c8955a", 0, 0.98, 0.58), put(ball(0.09, 6, 5), "#ff7f6b", -0.1, 1.14, 0.58), put(ball(0.09, 6, 5), "#ffd24a", 0.06, 1.15, 0.52), put(ball(0.09, 6, 5), "#ff9fbb", 0.1, 1.13, 0.66), put(ball(0.1, 6, 5), "#5da04c", 0, 1.12, 0.62)]);
export const wheel = () => join([put(ring(0.34, 0.028, 6, 22), "#26262b", 0, 0, 0, 0, Math.PI / 2), ...Array.from({ length: 6 }, (_, i) => put(box(0.008, 0.62, 0.012), "#cfd2d6", 0, 0, 0, (i / 6) * Math.PI))]);
export const car = (kind = 0) => {
  const body = kind === 1 ? [[-2.3, 0.35], [-2.35, 1.0, -2.38, 0.6], [-2.2, 1.9, -2.36, 1.7], [0.9, 2.02, -0.6, 2.06], [1.5, 1.2, 1.3, 1.7], [2.3, 0.98, 2.1, 1.12], [2.36, 0.35, 2.42, 0.6]] : [[-1.8, 0.34], [-1.86, 0.86, -1.92, 0.6], [-1.2, 1.0, -1.7, 0.98], [1.0, 0.98, 0, 1.02], [1.78, 0.78, 1.7, 0.94], [1.8, 0.34, 1.9, 0.5]];
  const w = kind === 1 ? 1.85 : 1.68, x = kind === 1 ? 1.45 : 1.15, l = [put(slab(body, w, 0.12), "#ffffff")];
  if (kind === 0) l.push(put(slab([[-1.62, 0.92], [-1.3, 1.46, -1.6, 1.38], [0.25, 1.5, -0.5, 1.58], [1.08, 0.94, 0.75, 1.32]], w - 0.2, 0.12), "#2a3a48"), put(slab([[-1.35, 1.4], [-1.15, 1.52, -1.3, 1.5], [0.12, 1.55, -0.5, 1.6], [0.28, 1.46, 0.24, 1.53]], w - 0.26, 0.08), "#ffffff"));
  else l.push(put(slab([[0.75, 1.24], [0.72, 1.82], [0.92, 1.9, 0.86, 1.9], [1.42, 1.22, 1.25, 1.62]], w + 0.02, 0.02), "#2a3a48"));
  for (const z of [-x, x]) for (const s of [-1, 1]) l.push(put(rod(0.33, 0.2, 14), "#222226", s * (w / 2 - 0.1), 0.33, z, 0, 0, Math.PI / 2), put(rod(0.17, 0.22, 10), "#c9ced4", s * (w / 2 - 0.1), 0.33, z, 0, 0, Math.PI / 2));
  const front = kind === 1 ? 2.34 : 1.82; for (const s of [-1, 1]) l.push(put(ball(0.12, 8, 6), "#fff6d0", s * (w / 2 - 0.3), 0.72, front - 0.03, 0, 0, 0, [1.3, 0.8, 0.5]), put(box(0.24, 0.12, 0.05), "#e23b30", s * (w / 2 - 0.26), 0.78, -front - 0.02)); l.push(put(box(0.5, 0.12, 0.03), "#ffd24a", 0, 0.48, front + 0.06), put(box(0.5, 0.12, 0.03), "#ffd24a", 0, 0.5, -front - 0.06)); return join(l);
};
export const houseboat = (kind = 0) => {
  const l = [put(slab([[-6.4, 0], [-6.6, 0.9, -6.7, 0.5], [6.1, 0.9], [6.9, 1.25, 6.6, 1.0], [6.3, 0, 6.7, 0.3]], 3.7, 0.12), "#ffffff"), put(box(3.55, 0.08, 12.6), "#c99b66", 0, 1.02, -0.2)];
  const len = [8.4, 9.4, 7.2][kind], h = [1.65, 1.95, 1.5][kind], col = ["#fbf3e2", "#7fae9b", "#d98e5f"][kind]; l.push(put(box(2.9, h, len), col, 0, 1.05 + h / 2, -0.9), put(box(3.15, 0.14, len + 0.3), "#4d5560", 0, 1.1 + h, -0.9));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) l.push(put(box(0.06, h * 0.52, len / 7), "#fffaf0", s * 1.46, 1.1 + h * 0.56, -0.9 + (i - 2) * len / 5.4), put(box(0.08, h * 0.4, len / 9), "#35506a", s * 1.47, 1.1 + h * 0.56, -0.9 + (i - 2) * len / 5.4));
  for (let i = 0; i < 6; i++) l.push(put(ball(0.26, 8, 6), ["#5da04c", "#7cbd62", "#ff8fae"][i % 3], (i % 2 ? 1 : -1) * 0.9, 1.3 + h, -3.6 + i * 1.1)); l.push(put(rod(0.1, 0.7, 8), "#30343a", 0.7, 1.5 + h, 1), put(box(0.9, 0.42, 0.42), "#8a5a3c", 0.7, 1.24, 4.6), put(ball(0.3, 8, 6), "#6fb257", 0.7, 1.6, 4.6)); return join(l);
};
export const sloep = () => join([put(slab([[-2.9, 0.1], [-3.0, 0.78, -3.15, 0.4], [2.4, 0.74], [3.3, 1.0, 2.9, 0.8], [2.5, 0.05, 3.1, 0.3]], 1.95, 0.2), "#ffffff"), put(box(1.6, 0.05, 4.7), "#d8a86c", 0, 0.9, -0.3), put(box(1.5, 0.22, 0.5), "#f7ecd8", 0, 1.0, -2.0), put(box(1.5, 0.22, 0.5), "#f7ecd8", 0, 1.0, 0.8), put(rod(0.02, 1.1, 5), "#fefefe", 0, 1.4, -2.75), put(box(0.02, 0.13, 0.55), "#d8342c", 0, 1.87, -3.02), put(box(0.02, 0.13, 0.55), "#fefefe", 0, 1.74, -3.02), put(box(0.02, 0.13, 0.55), "#2b4ea0", 0, 1.61, -3.02)]);
export const cruise = () => { const l = [put(slab([[-8.6, 0], [-8.9, 0.95, -9, 0.5], [8, 0.95], [9.4, 1.2, 8.9, 1.0], [8.4, 0, 9.1, 0.3]], 4, 0.18), "#fdf8ec"), put(slab([[-8.7, 0.46], [-8.85, 0.74], [9.0, 0.78], [8.8, 0.46]], 4.06, 0.02), "#d8342c"), put(box(3.3, 0.9, 13.4), "#9fd0e4", 0, 1.55, -0.6), put(box(3.5, 0.1, 13.8), "#fefefe", 0, 2.05, -0.6)]; for (let i = 0; i < 11; i++) for (const s of [-1, 1]) l.push(put(box(0.07, 0.95, 0.1), "#fefefe", s * 1.66, 1.55, -7 + i * 1.3)); return join(l); };
export const table = () => join([put(rod(0.36, 0.04, 14), "#f5efe2", 0, 0.74), put(rod(0.03, 0.72, 6), "#3a3d42", 0, 0.37), put(rod(0.2, 0.03, 10), "#3a3d42", 0, 0.02), put(rod(0.05, 0.16, 8, 0.06), "#f2b233", 0.12, 0.84, 0.05), put(rod(0.055, 0.04, 8, 0.06), "#fff8ea", 0.12, 0.93, 0.05), put(rod(0.05, 0.09, 8), "#fefefe", -0.13, 0.8, -0.06), ...[0, 1, 2].flatMap((i) => { const a = i * 2.1 + 0.4, x = Math.sin(a) * 0.72, z = Math.cos(a) * 0.72; return [put(box(0.4, 0.05, 0.4), "#c98f4e", x, 0.46, z, 0, a), put(box(0.4, 0.4, 0.05), "#c98f4e", Math.sin(a) * 0.92, 0.72, Math.cos(a) * 0.92, 0, a), put(rod(0.02, 0.46, 5), "#3a3d42", x, 0.23, z)]; })]);
export const parasol = () => join([put(rod(0.03, 2.5, 6), "#e8dcc4", 0, 1.25), ...Array.from({ length: 8 }, (_, i) => { const g = new T.ConeGeometry(1.45, 0.5, 2, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4); return put(g, i % 2 ? "#fff6e6" : "#ffffff", 0, 2.55, 0); })]);
export const rail = () => join([put(box(0.06, 1, 0.06), "#2f4d42", 0, 0.5), put(ball(0.055, 7, 5), "#2f4d42", 0, 1.02)]);

// ---------- people, in parts, so that they can walk and pedal ----------
export const PART = {
  coat: () => join([put(pill(0.19, 0.36, 5, 12), "#ffffff", 0, 1.12, 0, 0, 0, 0, [1.05, 1, 0.8]), put(rod(0.285, 0.3, 14, 0.2), "#ffffff", 0, 0.9, 0, 0, 0, 0, [1, 1, 0.9])]),
  head: () => join([put(ball(0.215, 18, 13), "#ffffff", 0, 1.67, 0.01), put(rod(0.06, 0.1, 8), "#ffffff", 0, 1.45, 0), put(ball(0.032, 7, 5), "#ffffff", 0, 1.645, 0.222), put(ball(0.045, 8, 6), "#f29a86", -0.115, 1.61, 0.17, 0, 0, 0, [1, 0.7, 0.45]), put(ball(0.045, 8, 6), "#f29a86", 0.115, 1.61, 0.17, 0, 0, 0, [1, 0.7, 0.45])]),
  face: () => join([put(ball(0.025, 8, 6), "#2a2020", -0.078, 1.69, 0.202, 0, 0, 0, [1, 1.3, 0.6]), put(ball(0.025, 8, 6), "#2a2020", 0.078, 1.69, 0.202, 0, 0, 0, [1, 1.3, 0.6])]),
  hair: () => join([put(new T.SphereGeometry(0.236, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), "#ffffff", 0, 1.695, -0.022, -0.5)]),
  bun: () => put(ball(0.105, 10, 8), "#ffffff", 0, 1.93, -0.1),
  leg: () => join([put(pill(0.082, 0.56, 4, 8), "#ffffff", 0, -0.38, 0), put(pill(0.075, 0.13, 3, 8), "#f6f2ea", 0, -0.78, 0.06, Math.PI / 2)]),
  arm: () => join([put(pill(0.06, 0.42, 4, 8), "#ffffff", 0, -0.24, 0), put(ball(0.062, 8, 6), "#ffd9b8", 0, -0.54, 0)]),
  thigh: () => put(pill(0.085, 0.32, 4, 8), "#ffffff", 0, -0.2, 0), shin: () => join([put(pill(0.07, 0.32, 4, 8), "#ffffff", 0, -0.2, 0), put(pill(0.07, 0.13, 3, 8), "#f6f2ea", 0, -0.44, 0.06, Math.PI / 2)]),
  bag: () => join([put(box(0.3, 0.38, 0.17), "#ffffff", 0, 1.16, -0.25), put(box(0.22, 0.16, 0.06), "#dddddd", 0, 1.06, -0.35)]),
  umbrella: () => join([...Array.from({ length: 8 }, (_, i) => put(new T.SphereGeometry(0.78, 3, 4, (i / 8) * Math.PI * 2, Math.PI / 4, 0, Math.PI * 0.36), "#ffffff", 0, 1.62, 0)), put(rod(0.014, 1.2, 5), "#d8d8d8", 0, 1.8, 0)]),
};
