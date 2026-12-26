// The real city, at street level: measured buildings (3DBAG), water and roads (OpenStreetMap) and trees (City of Amsterdam) along each day's route.
// One file per day in public/site/city, made by scripts/ams-city/pack.py. Units are metres; x is east, y is north, z is up.
const AMS_CITY = (() => {
  const { clamp, lerp, mix } = AMS, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;

  // ---------- reading a day ----------
  const unzip = async (buf) => new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const parse = (raw) => {
    const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), P = {}; let o = 4 + n;
    for (const [k, len] of head.parts) { P[k] = raw.slice(o, o + len); o += len + (-len & 3); }
    const i16 = (k) => new Int16Array(P[k].buffer), sum = (k, l = i16(k)) => { const out = new Float32Array(l.length); let v = 0; for (let i = 0; i < l.length; i++) { v = (v + l[i]) << 16 >> 16; out[i] = v / 10; } return out; };
    const gi = new Int32Array(P.gi.buffer); for (let i = 1; i < gi.length; i++) gi[i] += gi[i - 1];
    return { ...head, bn: new Uint16Array(P.bn.buffer), bm: P.bm, bx: sum("bx"), by: sum("by"), bz: i16("bz"), gx: sum("gx"), gy: sum("gy"), gc: P.gc, gi, qx: sum("qx"), qy: sum("qy"), boats: i16("ob"), tx: sum("tx"), ty: sum("ty"), tz: i16("tz") };
  };

  // ---------- a road to ride ----------
  // The corners are rounded, so the camera never jerks. at(s) gives where you are after s metres, and which way you look.
  const path = (flat) => {
    const raw = []; for (let i = 0; i < flat.length; i += 2) raw.push([flat[i], flat[i + 1]]);
    const walk = (pts, gap) => { const out = [pts[0]]; let left = gap; for (let i = 1; i < pts.length; i++) { let [ax, ay] = pts[i - 1]; const [bx, by] = pts[i]; let d = Math.hypot(bx - ax, by - ay); while (d >= left) { const k = left / d; ax += (bx - ax) * k; ay += (by - ay) * k; out.push([ax, ay]); d -= left; left = gap; } left -= d; } out.push(pts[pts.length - 1]); return out; };
    let p = walk(raw, 1.5); for (let n = 0; n < 6; n++) p = p.map((q, i) => (i === 0 || i === p.length - 1 ? q : [(p[i - 1][0] + q[0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + q[1] * 2 + p[i + 1][1]) / 4])); p = walk(p, 1);
    const all = p.length - 1; return { all, at: (s) => { const v = clamp(s, 0, all), i = Math.min(all - 1, Math.floor(v)), k = v - i, a = p[i], b = p[i + 1] ?? a, over = s - v, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [lerp(a[0], b[0], k) + dx / l * over, lerp(a[1], b[1], k) + dy / l * over]; } };
  };

  // ---------- triangles ----------
  const BRICK = [["#7a3b2a", "#53342a", "#37302f", "#8a4a38", "#5e4437", "#f1e8d4", "#b5573a", "#3f5246", "#dccba8", "#6b2f24", "#96543c", "#24395e"], ["#a65a3e", "#8a4a32", "#b5704a", "#94503a", "#c2875a", "#7a4030"], ["#b98a64", "#cfc4b0", "#9a9590", "#a65a3e", "#d9d3c6", "#8fa3a8"]];
  const LAND = { rijks: "#b5573a", nemo: "#2f9f78", paradiso: "#8a4a38", tusch: "#6e5347", gogh: "#d9d3c6", gooyer: "#5a3f2b", kriterion: "#b5573a", sense: "#c2703a", madras: "#1d6b4f", smalle: "#1d6b4f", black: "#4a2d12", dilet: "#6b3f86", otemba: "#c8203c", five: "#1b3c9c", tigris: "#c2703a", sham: "#1b3c9c" };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // Ears off, one at a time. Good enough for the shape of a roof.
  const ears = (x, y) => {
    const v = x.map((_, i) => i), out = [], cross = (a, b, c) => (x[b] - x[a]) * (y[c] - y[a]) - (y[b] - y[a]) * (x[c] - x[a]); let stuck = 0, i = 0;
    while (v.length > 3 && stuck < v.length) { const n = v.length, a = v[(i + n - 1) % n], b = v[i % n], c = v[(i + 1) % n]; if (cross(a, b, c) > 1e-4 && !v.some((q) => q !== a && q !== b && q !== c && cross(a, b, q) >= 0 && cross(b, c, q) >= 0 && cross(c, a, q) >= 0)) { out.push(a, b, c); v.splice(i % n, 1); stuck = 0; } else { stuck++; i++; } i %= v.length; }
    for (let k = 1; k < v.length - 1; k++) out.push(v[0], v[k], v[k + 1]); return out;
  };
  const GROUND = ["#d8c4a0", "#a8948a", "#c4452f", "#6fbf5e", "#2b7fae"], ROUTE = "#d8402a";
  // Every vertex: x y z u L H (tenths of a metre), then colour and kind, then which way it faces, and a number that makes houses differ.
  // Kinds: 0 wall, 1 roof, 2 ground, 3 water, 4 the wall of a place on the page, 5 plain.
  const build = (D) => {
    let cap = 1 << 16, n = 0, buf = new ArrayBuffer(cap * 20), I16 = new Int16Array(buf), U8 = new Uint8Array(buf), I8 = new Int8Array(buf); const idx = [];
    const put = (x, y, z, u, L, H, c, kind, nx, ny, seed) => { if (n === cap) { cap *= 2; const b = new ArrayBuffer(cap * 20); new Uint8Array(b).set(U8); buf = b; I16 = new Int16Array(b); U8 = new Uint8Array(b); I8 = new Int8Array(b); } I16.set([x * 10, y * 10, z * 10, u * 10, L * 10, H * 10], n * 10); U8.set([c[0], c[1], c[2], kind], n * 20 + 12); I8.set([nx * 127, ny * 127], n * 20 + 16); U8[n * 20 + 18] = seed; return n++; };
    const wall = (ax, ay, bx, by, z0, za, zb, c, kind, seed) => { const L = Math.hypot(bx - ax, by - ay); if (L < 0.05) return; const nx = (by - ay) / L, ny = -(bx - ax) / L, H = Math.min(za, zb), a = put(ax, ay, z0, 0, L, H, c, kind, nx, ny, seed), b = put(bx, by, z0, L, L, H, c, kind, nx, ny, seed), d = put(bx, by, zb, L, L, H, c, kind, nx, ny, seed), e = put(ax, ay, za, 0, L, H, c, kind, nx, ny, seed); idx.push(a, b, d, a, d, e); };
    for (let i = 0; i < D.gx.length; i++) { const k = D.gc[i]; put(D.gx[i], D.gy[i], k === 4 ? -1.5 : 0, 0, 0, 0, rgb(GROUND[k]), k === 4 ? 3 : 2, 0, 0, k); } for (const i of D.gi) idx.push(i);
    for (let i = 0; i < D.qx.length; i += 2) wall(D.qx[i], D.qy[i], D.qx[i + 1], D.qy[i + 1], -1.6, 0, 0, rgb("#8a5a48"), 5, 0);
    const N = D.bn.length, edge = new Map(), key = (a, b) => `${D.bx[a]} ${D.by[a]} ${D.bx[b]} ${D.by[b]}`;
    for (let p = 0, o = 0; p < N; o += D.bn[p++]) for (let i = 0; i < D.bn[p]; i++) { const a = o + i, b = o + (i + 1) % D.bn[p]; edge.set(key(a, b), [D.bz[a], D.bz[b]]); }
    for (let p = 0, o = 0; p < N; o += D.bn[p++]) {
      const m = D.bn[p], meta = D.bm[p], f = D.bm[N + p], who = D.names[(f >> 1) - 1], pal = BRICK[Math.min(2, meta >> 6)], seed = meta & 63, c = rgb(who ? LAND[who] ?? "#c2703a" : pal[seed % pal.length]), base = f & 1 ? 5 : 0, xs = [], ys = [];
      for (let i = 0; i < m; i++) { const a = o + i, b = o + (i + 1) % m; xs.push(D.bx[a]); ys.push(D.by[a]); const back = edge.get(key(b, a)); if (back && back[1] >= D.bz[a] - 1 && back[0] >= D.bz[b] - 1) continue; wall(D.bx[a], D.by[a], D.bx[b], D.by[b], base, D.bz[a] / 10, D.bz[b] / 10, c, who ? (who === "nemo" || who === "gooyer" ? 5 : 4) : 0, seed); }
      const t = ears(xs, ys), flat = Math.abs(Math.max(...D.bz.subarray(o, o + m)) - Math.min(...D.bz.subarray(o, o + m))) < 6, roof = rgb(who === "nemo" ? "#3fbf90" : flat ? "#8d8a86" : ["#a8482e", "#4a4a58", "#8a3f2c", "#5b6b7c"][seed % 4]); 
      // Which way the roof faces decides how much light it gets.
      const [i0, i1, i2] = t, A = [xs[i1] - xs[i0], ys[i1] - ys[i0], (D.bz[o + i1] - D.bz[o + i0]) / 10], B = [xs[i2] - xs[i0], ys[i2] - ys[i0], (D.bz[o + i2] - D.bz[o + i0]) / 10], nx = A[1] * B[2] - A[2] * B[1], ny = A[2] * B[0] - A[0] * B[2], nz = A[0] * B[1] - A[1] * B[0], l = Math.hypot(nx, ny, nz) || 1, first = n;
      for (let i = 0; i < m; i++) put(xs[i], ys[i], D.bz[o + i] / 10, 0, 0, 0, roof, 1, nx / l, ny / l, seed); for (const i of t) idx.push(first + i);
    }
    // Houseboats: a hull, a cabin, and a little strip of deck.
    const box = (x, y, dx, dy, a, b, z0, z1, c) => { const q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => [x + dx * i - dy * j, y + dy * i + dx * j]); q.forEach((v, i) => { const w = q[(i + 1) % 4]; wall(v[0], v[1], w[0], w[1], z0, z1, z1, c, 5, 0); }); const f = n; for (const v of q) put(v[0], v[1], z1, 0, 0, 0, c.map((k) => Math.min(255, k * 1.12)), 5, 0, 0, 0); idx.push(f, f + 1, f + 2, f, f + 2, f + 3); };
    for (let i = 0; i < D.boats.length; i += 4) { const [x, y, dx, dy] = [D.boats[i] / 10, D.boats[i + 1] / 10, D.boats[i + 2] / 100, D.boats[i + 3] / 100], k = (i / 4) % 5; box(x, y, dx, dy, 6.4, 2, -1.6, -0.5, rgb(["#271c00", "#1b3c9c", "#8a1a12", "#1d6b4f", "#40302a"][k])); box(x - dx, y - dy, dx, dy, 4.4, 1.6, -0.5, 1.2, rgb(["#fff3dc", "#c2703a", "#e8d8b8", "#ffcd1f", "#8fb8a0"][k])); }
    return { verts: new Uint8Array(buf, 0, n * 20), idx: new Uint32Array(idx), n };
  };
  // Trees and people are made of round dots that always face you: x y z radius, then a colour.
  const LEAF = { spring: ["#ff9fbb", "#a8d878", "#86cf6c", "#6fbf5e"], summer: ["#2f8f4a", "#4fae58", "#86cf6c", "#3b9b50"], autumn: ["#d9571f", "#f2a640", "#ffcd1f", "#a8642a"], winter: ["#6b5140", "#8a6d58", "#5a4436", "#a08a78"] };
  const dots = (D, season, paths, lean) => {
    const f = [], c = [], add = (x, y, z, r, col, tall = 255) => { f.push(x, y, z, r); c.push(...rgb(col), tall); }, leaf = LEAF[season];
    for (let i = 0; i < D.tx.length; i++) {
      const x = D.tx[i], y = D.ty[i], h = D.tz[i] / 10, bare = season === "winter"; let lx = 0, ly = 0;
      if (lean) { let best = 1e9, bx = 0, by = 0; if (Math.hypot(x - lean.x, y - lean.y) < 190) { for (const [px, py] of lean.pts) { const d = Math.hypot(px - x, py - y); if (d < best) { best = d; bx = px; by = py; } } if (best < 14) { lx = (bx - x) * 0.8; ly = (by - y) * 0.8; } } }
      const T = 22; if (!lx && !ly) add(x, y, 0, h * 0.012 + 0.1, "#5e4330", Math.round(Math.min(25, h * 0.6) * 10)); else for (let k = 0; k < T; k++) { const u = k / T; add(x + lx * u * u * 0.6, y + ly * u * u * 0.6, 0.1 + u * h * 0.55, h * 0.012 + 0.1, "#5e4330"); }
      const R = h * 0.27, m = bare ? 0 : 34;
      if (bare) for (let b = 0; b < 8; b++) for (let k = 0; k < 9; k++) { const u = k / 8, a = b * 2.4 + i, out = u * R * (b % 2 ? 1.25 : 0.8); add(x + lx * 0.6 + cos(a + u * 0.5) * out, y + ly * 0.6 + sin(a + u * 0.5) * out, h * (0.42 + (b % 4) * 0.05 + u * (0.32 + (b % 3) * 0.06)), 0.045 + (1 - u) * h * 0.007, leaf[(b + i) % 4]); }
      for (let k = 0; k < m; k++) { const a = k * 2.4 + i, v = 1 - 2 * (k + 0.5) / m, q = Math.sqrt(1 - v * v); add(x + lx * 0.7 + cos(a) * q * R, y + ly * 0.7 + sin(a) * q * R, h * 0.66 + v * R * 1.1, R * 0.31, leaf[(k + i) % 4]); }
    }
    // The Magere Brug: two white gates over the road, with the beams that lift it, and bulbs.
    if (D.places.magere) { const [x, y] = D.places.magere, p = paths.find((q) => Math.hypot(q.at(q.all)[0] - x, q.at(q.all)[1] - y) < 60); if (p) { const a = p.at(p.all - 14), b = p.at(p.all), l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, bar = (u0, v0, z0, u1, v1, z1, r, col) => { const m = Math.ceil(Math.hypot(u1 - u0, v1 - v0, z1 - z0) / (r * 1.5)); for (let i = 0; i <= m; i++) { const u = lerp(u0, u1, i / m), v = lerp(v0, v1, i / m); add(b[0] + dx * u - dy * v, b[1] + dy * u + dx * v, lerp(z0, z1, i / m), r, col); } };
      for (const s of [-1, 1]) { const u = s * 8 + 4; for (const v of [-3.4, 3.4]) { bar(u, v, 0, u, v, 8.4, 0.22, "#ffffff"); bar(u + s * 6.5, v, 8.9, u - s * 7, v, 7.9, 0.2, "#ffffff"); bar(u - s * 7, v, 7.9, u - s * 7, v, 0.4, 0.07, "#e2d9f5"); bar(u - 12, v, 1, u + 12, v, 1, 0.09, "#ffffff"); for (let k = -12; k <= 12; k += 1.5) add(b[0] + dx * (u + k) - dy * v, b[1] + dy * (u + k) + dx * v, 1.25, 0.13, "#ffe27a"); } bar(u, -3.4, 8.4, u, 3.4, 8.4, 0.22, "#ffffff"); bar(u, -3.4, 7, u, 3.4, 7, 0.14, "#ffffff"); for (let k = -3; k <= 3; k += 0.75) add(b[0] + dx * u - dy * k, b[1] + dy * u + dx * k, 8.9, 0.13, "#ffe27a"); } } }
    const coat = ["#ffcd1f", "#e5342b", "#3fcf8a", "#ffa9c2", "#b9a2ff", "#fff3dc"], skin = ["#c98a5e", "#e8b48c", "#8a5a3c", "#5e3a24"]; let n = 0;
    for (const p of paths) for (let s = 3; s < p.all; s += 2.2) { const a = p.at(s); add(a[0], a[1], 0.1, 0.1, "#ffcd1f"); }
    for (const p of paths) for (let s = 12; s < p.all; s += 23 + (n * 7) % 19) { const a = p.at(s), b = p.at(s + 1), w = (n % 2 ? 1 : -1) * (3.1 + (n % 3) * 0.5), x = a[0] - (b[1] - a[1]) * w, y = a[1] + (b[0] - a[0]) * w; for (let k = 0; k < 6; k++) add(x, y, 0.14 + k * 0.14, 0.15, "#24305e"); for (let k = 0; k < 3; k++) add(x, y, 1 + k * 0.2, 0.25, coat[n % 6]); add(x, y, 1.62, 0.17, skin[(n * 3) % 4]); add(x, y, 1.74, 0.14, n % 2 ? "#271c00" : "#7a4522"); n++; }
    return { at: new Float32Array(f), col: new Uint8Array(c), n: f.length / 4 };
  };

  // ---------- the picture ----------
  const HEAD = `#version 300 es
  precision highp float; uniform mat4 M; uniform vec3 eye;`;
  const V = `${HEAD}
  layout(location=0) in vec3 p; layout(location=1) in vec3 q; layout(location=2) in vec4 col; layout(location=3) in vec4 nm;
  out vec3 w; out vec3 uv; out vec3 c; flat out float kind; flat out vec3 n;
  void main(){ w = p * .1; uv = q * .1; c = col.rgb; kind = floor(col.a * 255. + .5); n = vec3(nm.xy / 127., nm.z); gl_Position = M * vec4(w, 1.); }`;
  const F = `${HEAD}
  uniform float t, night; uniform vec3 fog; uniform vec2 far;
  in vec3 w; in vec3 uv; in vec3 c; flat in float kind; flat in vec3 n; out vec4 o;
  float h2(vec2 a){ return fract(sin(dot(a, vec2(12.99, 78.23))) * 43758.5); }
  // One dot in every cell; far away it melts into a flat colour.
  float dotted(vec2 a, float r){ vec2 f = fract(a) - .5; float e = max(fwidth(a.x), fwidth(a.y)), m = 1. - smoothstep(r - e * .7, r + e * .7, length(f)); return mix(m, .82, smoothstep(.3, .75, e)); }
  void main(){
    float d = distance(w, eye); if (d < 2.6) discard; vec3 k = c, glow = vec3(0.); float light = 1.;
    if (kind < .5 || (kind > 3.5 && kind < 4.5)) {
      float s = .25; vec2 g = vec2(uv.x, w.z) / s, a = (floor(g) + .5) * s; float L = uv.y, H = uv.z, seed = n.z; bool shop = kind > 3.;
      light = .74 + .26 * dot(n.xy, vec2(-.55, -.83)) + .1; k *= .94 + .1 * h2(floor(g) + seed);
      float each = 1.75 + mod(seed, 3.) * .22, m = floor(L / each); float up = 3.4, fh = 2.9 + mod(seed, 4.) * .16;
      if (m > 0.) { float cw = L / m, fx = abs(fract(a.x / cw) - .5) * cw, z = a.y - up, row = floor(z / fh), fy = (z - row * fh);
        float id = h2(vec2(floor(a.x / cw) + seed, row + L)); bool win = false, frame = false;
        if (z > 0. && a.y < H - .5) { win = fx < .42 && fy > .7 && fy < 2.25; frame = !win && fx < .76 && fy > .4 && fy < 2.6; }
        else if (z <= 0. && L > 2.) { win = fx < .55 && a.y > .75 && a.y < 2.6; frame = !win && fx < .88 && a.y > .4 && a.y < 2.95; if (a.y > 2.95 && a.y < 3.3) k = mix(k, vec3(1., .95, .86), .75); if (shop && a.y > 2.9 && a.y < 3.7) k = mod(floor(a.x / .68), 2.) < .5 ? vec3(1., .8, .12) : vec3(1., .96, .88); }
        if (frame) k = vec3(.98, .95, .88) * (.94 + .06 * light); if (win) { float lit = step(shop && z <= 0. ? .0 : .52, id) * night; k = mix(vec3(.16, .2, .27) + .16 * id, vec3(.16, .2, .27), night); glow = vec3(1., .82, .42) * lit; } }
      if (a.y > H - .5 && a.y < H + .05) k = mix(k, vec3(1., .96, .88), .8);
      k *= mix(.7, 1., dotted(g, .47));
    } else if (kind < 1.5) { light = .8 + .3 * dot(n.xy, vec2(-.55, -.83)); k *= mix(.76, 1., dotted(vec2(w.x + w.y * .3, w.z * 1.4 + w.y) / .42, .47)); }
    else if (kind < 2.5) { float s = n.z > 2.5 ? .36 : .42; vec2 g = w.xy / s; k *= .95 + .1 * h2(floor(g)); if (n.z > 2.5) k = mix(k, vec3(.55, .82, .42), step(.72, h2(floor(g) + 3.))); k *= mix(.86, 1., dotted(g, .47)); }
    else if (kind < 3.5) { vec2 g = w.xy / .8; vec2 a = floor(g) + .5; float v = .5 + .5 * sin(a.x * .9 + a.y * .5 + t * 1.8) * sin(a.y * 1.1 - t * 1.1); k = mix(k, vec3(.72, .9, .97), dotted(g, .2 + .22 * v) * .55 * v); glow = vec3(1., .72, .3) * night * .22 * v; }
    else { light = .86 + .2 * dot(n.xy, vec2(-.55, -.83)); k *= mix(.82, 1., dotted(vec2(w.x + w.y, w.z * 1.2 + w.x * .2) / .34, .47)); }
    k *= light; k = mix(k, k * vec3(.4, .38, .72) + vec3(.02, .015, .06), night * .82); k = max(k, glow); o = vec4(mix(k, fog, smoothstep(far.x, far.y, d)), 1.); }`;
  const V2 = `${HEAD}
  layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 col; uniform vec3 rt, up; uniform float t; out vec2 f; flat out float tall; out vec3 c; out float d;
  void main(){ f = q; c = col.rgb; vec3 p = a.xyz; if (a.z > 3.) p.xy += sin(t * .9 + a.x * .4 + a.z) * .1; d = distance(p, eye); float r = d < 3.4 || d > 230. ? 0. : a.w; tall = col.a < .998 ? 1. : 0.; gl_Position = M * vec4(tall > .5 ? p + rt * q.x * r + vec3(0., 0., (q.y * .5 + .5) * col.a * 25.5) : p + (rt * q.x + up * q.y) * r, 1.); }`;
  const F2 = `${HEAD}
  in vec2 f; in vec3 c; in float d; flat in float tall; uniform float night; uniform vec3 fog; uniform vec2 far; out vec4 o;
  void main(){ if (tall < .5 && dot(f, f) > 1.) discard; vec3 k = c * (tall > .5 ? 1. - .2 * f.x * f.x : .9 + .14 * f.y); k = mix(k, k * vec3(.4, .38, .72), night * .82); o = vec4(mix(k, fog, smoothstep(far.x, far.y, d)), 1.); }`;
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };
  // Where the camera is, which way it looks, and how wide. shift moves the middle of the picture up, to leave room for the card.
  const lens = ({ x, y, z, yaw, pitch, fov, w, h, shift = 0 }) => {
    const f = 1 / Math.tan(fov / 2), a = 0.8, b = 700, dir = [cos(yaw) * cos(pitch), sin(yaw) * cos(pitch), sin(pitch)], rt = [sin(yaw), -cos(yaw), 0], up = [-cos(yaw) * sin(pitch), -sin(yaw) * sin(pitch), cos(pitch)], e = [x, y, z], dt = (v) => -(v[0] * x + v[1] * y + v[2] * z);
    const P = new Float32Array([f * h / w, 0, 0, 0, 0, f, 0, 0, 0, -shift, -(b + a) / (b - a), -1, 0, 0, -2 * a * b / (b - a), 0]), W = new Float32Array([rt[0], up[0], -dir[0], 0, rt[1], up[1], -dir[1], 0, rt[2], up[2], -dir[2], 0, dt(rt), dt(up), -dt(dir), 1]), M = mul(P, W);
    return { M, rt, up, eye: e, see: (p) => { const q = [0, 1, 3].map((i) => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]); return { x: (q[0] / q[2] * 0.5 + 0.5) * w, y: (0.5 - q[1] / q[2] * 0.5) * h, d: q[2], k: f * h / 2 / q[2] }; } };
  };
  const painter = (cv) => {
    const g = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" }); if (!g) return null;
    const prog = (v, f) => { const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } g.linkProgram(p); const at = {}; return { p, u: (n) => (at[n] ??= g.getUniformLocation(p, n)) }; };
    const A = prog(V, F), B = prog(V2, F2); let vao = null, vao2 = null, count = 0, many = 0, bin = [];
    const keep = (kind, data) => { const b = g.createBuffer(); bin.push(b); g.bindBuffer(kind, b); g.bufferData(kind, data, g.STATIC_DRAW); return b; };
    const load = (mesh, d) => {
      for (const b of bin) g.deleteBuffer(b); bin = []; vao = g.createVertexArray(); g.bindVertexArray(vao); keep(g.ARRAY_BUFFER, mesh.verts); [[0, 3, g.SHORT, false, 0], [1, 3, g.SHORT, false, 6], [2, 4, g.UNSIGNED_BYTE, true, 12]].forEach(([i, k, ty, nz, o]) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, ty, nz, 20, o); }); g.enableVertexAttribArray(3); g.vertexAttribPointer(3, 4, g.BYTE, false, 20, 16); keep(g.ELEMENT_ARRAY_BUFFER, mesh.idx); count = mesh.idx.length;
      vao2 = g.createVertexArray(); g.bindVertexArray(vao2); keep(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); keep(g.ARRAY_BUFFER, d.at); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.FLOAT, false, 0, 0); g.vertexAttribDivisor(1, 1); keep(g.ARRAY_BUFFER, d.col); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.UNSIGNED_BYTE, true, 0, 0); g.vertexAttribDivisor(2, 1); many = d.n; g.bindVertexArray(null);
    };
    const draw = (L, { t, night, sky }) => {
      const s = rgb(sky).map((v) => v / 255); g.viewport(0, 0, cv.width, cv.height); g.clearColor(...s, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); if (!vao) return;
      for (const [q, v] of [[A, vao], [B, vao2]]) { g.useProgram(q.p); g.uniformMatrix4fv(q.u("M"), false, L.M); g.uniform3fv(q.u("eye"), L.eye); g.uniform1f(q.u("t"), t); g.uniform1f(q.u("night"), night); g.uniform3fv(q.u("fog"), s); g.uniform2f(q.u("far"), 90, 230); if (q === B) { g.uniform3fv(q.u("rt"), L.rt); g.uniform3fv(q.u("up"), L.up); } g.bindVertexArray(v); if (q === A) g.drawElements(g.TRIANGLES, count, g.UNSIGNED_INT, 0); else g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, many); }
    };
    return { load, draw, gl: g };
  };
  return { unzip, parse, path, build, dots, lens, painter, LAND };
})();
