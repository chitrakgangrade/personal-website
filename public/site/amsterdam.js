// "One day in Amsterdam" on the Travel page, as a small scene drawn in dots on a canvas.
// A row of canal houses, a bridge, a sun that crosses and sinks, windows that light up, and a cyclist who rides from place to place.
// The words (VISIT in me.js) stay in the page; this file only draws and moves. Plain script, no libraries; a test loads it without a browser.
const AMS = (() => {
  const ROWS = 44, PAVE = 25, QUAY = 28, RAIN = 3; // rows of dots; the pavement starts at PAVE, the canal edge is QUAY; RAIN is the place for a wet day
  const STOP_AT = [0.07, 0.27, 0.47, 0.68, 0.92]; // where each place sits in the day: 0 is 06:00, 1 is midnight
  const HOUSE_AT = [0.1, 0.3, 0.5, 0.7, 0.9]; // how far along the width its house stands
  const BRIDGE = [0.56, 0.8];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smooth = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, u) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(lerp(v, y[i], u)).toString(16).padStart(2, "0")).join(""); };
  const rng = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

  // The sky: morning yellow, a bright day, dusk, night.
  const SKY = [[0, "#ffe27a"], [0.1, "#ffcd1f"], [0.5, "#ffc61a"], [0.68, "#f2913a"], [0.8, "#b4507f"], [0.9, "#3b2a6b"], [1, "#1b1442"]];
  const skyAt = (d) => { for (let i = 1; i < SKY.length; i++) if (d <= SKY[i][0]) return mix(SKY[i - 1][1], SKY[i][1], (d - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0])); return SKY[SKY.length - 1][1]; };
  // The day position for a clock time in Amsterdam. Before six in the morning it is still the night before.
  const dayAt = (h, m) => { const t = h * 60 + m; return t < 360 ? 0.97 : clamp((t - 360) / 1080); };

  const HOUSE_COLOURS = ["#271c00", "#1b3c9c", "#a63a1a", "#6b3f86", "#1d6b4f"];
  // Each gable is rows above the roof, as [row up, inset left, inset right].
  const GABLES = [[], [[1, 1, 1], [2, 2, 2]], [[1, 2, 2], [2, 2, 2], [3, 2, 2]], [[1, 1, 1]]];
  const houses = (cols) => {
    const r = rng(7), out = [];
    for (let c = 0, prev = -1; c < cols;) {
      const x1 = Math.min(cols, c + 5 + Math.floor(r() * 3)), top = PAVE - 1 - (12 + Math.floor(r() * 7)), win = [];
      for (let wc = c + 1; wc < x1 - 1; wc += 2) for (let wr = top + 2; wr < PAVE - 3; wr += 4) win.push({ c: wc, r: wr, thr: 0.58 + r() * 0.34 });
      let k = Math.floor(r() * HOUSE_COLOURS.length); if (k === prev) k = (k + 1) % HOUSE_COLOURS.length; // neighbours never match, so the row reads as separate houses
      out.push({ x0: c, x1, top, gable: Math.floor(r() * 4), color: HOUSE_COLOURS[k], win });
      prev = k; c = x1;
    }
    return out;
  };
  const geometry = (cols) => {
    const r = rng(31);
    return { cols, b0: Math.round(cols * BRIDGE[0]), b1: Math.round(cols * BRIDGE[1]), houses: houses(cols), stars: Array.from({ length: 36 }, () => [Math.floor(r() * cols), 1 + Math.floor(r() * 15), r()]) };
  };
  const houseAt = (g, i) => { const c = Math.floor(HOUSE_AT[i] * g.cols); return g.houses.find((h) => c >= h.x0 && c < h.x1) || g.houses[0]; };
  // How high the road rises over the bridge at column c.
  const hump = (g, c) => (c < g.b0 || c > g.b1 ? 0 : Math.round(5 * Math.pow(Math.sin(Math.PI * (c - g.b0) / (g.b1 - g.b0)), 0.8)));

  // Where the cyclist is (the middle of the bike, in columns) for a moment of the day. It rides in from the left, lingers at each place, and rides off at night.
  const rideX = (d, cols, act) => {
    const ds = act.map((i) => STOP_AT[i]), xs = act.map((i) => HOUSE_AT[i] * cols), n = act.length - 1;
    if (d <= ds[0]) { const u = d / ds[0]; return lerp(-8, xs[0], 1 - (1 - u) * (1 - u)); }
    if (d >= ds[n]) { const u = (d - ds[n]) / (1 - ds[n]); return lerp(xs[n], cols + 8, u * u); }
    for (let k = 0; k < n; k++) if (d <= ds[k + 1]) return lerp(xs[k], xs[k + 1], smooth(0.12, 0.88, (d - ds[k]) / (ds[k + 1] - ds[k])));
    return xs[n];
  };

  // A Dutch bike and its rider, drawn with small dots along lines so the two wheels, the frame and the turning pedals can be read.
  // put(x, y, colour, radius) draws one dot; x, y is where the wheels touch the ground; go is how far it has ridden, in cells.
  const bike = (put, x, y, { go = 0, face = 1, size = 1, ink = "#271c00", halo = "#fff3c4", coat = "#e5342b", skin = "#c98a5e", umbrella = 0 } = {}) => {
    const dots = [], P = (px, py) => [x + px * face * size, y + py * size];
    const line = (a, b, col, k, gap = 0.4) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)); for (let i = 0; i <= n; i++) dots.push([...P(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)), col, k]); };
    const turn = go / 2.4, back = [-3.3, -2.5], front = [3.3, -2.5], crank = [-0.3, -2.4], seat = [-1.3, -5.9], head = [2.3, -6];
    for (const [hx, hy] of [back, front]) {
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; dots.push([...P(hx + Math.cos(a) * 2.35, hy + Math.sin(a) * 2.35), ink, 0.25]); }
      for (let i = 0; i < 3; i++) { const a = turn + i * 2.0944; line([hx, hy], [hx + Math.cos(a) * 2.1, hy + Math.sin(a) * 2.1], ink, 0.11, 0.55); }
    }
    line(back, crank, ink, 0.22); line(crank, seat, ink, 0.22); line(crank, head, ink, 0.22); line([-1, -4.6], head, ink, 0.22); line(back, [-1, -4.6], ink, 0.2); line(head, front, ink, 0.22); line([-1.9, -6.1], [-0.6, -6.1], ink, 0.3); line(head, [1.7, -7.2], ink, 0.24);
    const hip = [-1.1, -6.6], neck = [-0.1, -10.2];
    for (const [side, col] of [[Math.PI, "#1b3c9c"], [0, "#2f5fd0"]]) { // the far leg first
      const a = turn + side, foot = [crank[0] + Math.cos(a) * 1.15, crank[1] + Math.sin(a) * 1.15], mx = (hip[0] + foot[0]) / 2, my = (hip[1] + foot[1]) / 2, d = Math.hypot(foot[0] - hip[0], foot[1] - hip[1]), up = Math.sqrt(Math.max(0, 2.75 * 2.75 - d * d / 4));
      const knee = [mx + (hip[1] - foot[1]) / d * -up * -1, my + (hip[0] - foot[0]) / d * up * -1]; if (knee[0] < mx) knee[0] = 2 * mx - knee[0];
      line(hip, knee, col, 0.42); line(knee, foot, col, 0.36); line(foot, [foot[0] + 0.7, foot[1] + 0.1], ink, 0.3);
    }
    line(hip, neck, coat, 0.72, 0.3); line([-0.1, -9.5], [1.1, -8], coat, 0.38); line([1.1, -8], [1.8, -7.3], coat, 0.34);
    line([0.3, -11.7], [0.3, -11.7], skin, 0.95); line([-0.5, -12.3], [0.7, -12.5], "#271c00", 0.5);
    if (umbrella > 0.05) { line([1.5, -7.6], [1.3, -15], ink, 0.16); for (let i = -9; i <= 9; i++) for (let k = 0; k < 2; k++) dots.push([...P(1.3 + i * 0.42, -15.6 + k * 0.6 + (i / 9) ** 2 * 1.7), "#ffa9c2", 0.42 * umbrella]); }
    for (const [dx, dy, , k] of dots) put(dx, dy, halo, k * size + 0.28);
    for (const [dx, dy, col, k] of dots) put(dx, dy, col, k * size);
  };

  // An open boat with people on it. x is its middle and y the waterline.
  const PEOPLE = [["#e5342b", "#c98a5e"], ["#ffcd1f", "#8a5a3c"], ["#3fcf8a", "#e8b48c"], ["#ffa9c2", "#5e3a24"]];
  const boat = (put, x, y, { t = 0, face = -1, night = 0, rain = 0, duck = 0, size = 1 } = {}) => {
    const by = y + Math.sin(t * 1.7) * 0.25, P = (px, py, col, k) => put(x + px * face * size, by + py * size, col, k * size);
    const wood = mix("#8a2f1a", "#2a1430", night * 0.6), trim = "#fff3c4";
    PEOPLE.forEach(([coat, skin], i) => { const px = -4.2 + i * 2.5, low = duck * 1.7; for (let k = 0; k < 3; k++) { P(px - 0.35, -1.6 - k * 0.7 + low, coat, 0.52); P(px + 0.35, -1.6 - k * 0.7 + low, coat, 0.52); } P(px + duck * 0.6, -4.1 + low * 1.25, skin, 0.7); P(px + duck * 0.6, -4.6 + low * 1.25, i % 2 ? "#271c00" : "#5e3a24", 0.55); });
    if (rain > 0.05) for (let i = -13; i <= 10; i++) for (let k = 0; k < 2; k++) P(i * 0.5, -6.2 + k * 0.55 + duck * 2, "#ffa9c2", 0.4 * rain);
    for (let i = -14; i <= 15; i++) P(i * 0.5, -1.05, trim, 0.34);
    for (let row = 0; row < 4; row++) for (let i = -14 + row; i <= 15 - row * 1.6; i++) P(i * 0.5, -0.5 + row * 0.55, wood, 0.42);
    for (let k = 0; k < 5; k++) P(-7.2, -1.4 - k * 0.6, trim, 0.2); // the flag
    ["#e5342b", "#ffffff", "#1b3c9c"].forEach((c, k) => { for (let i = 0; i < 4; i++) P(-7.5 - i * 0.5, -4.1 + k * 0.55 + Math.sin(t * 4 + i) * 0.16, c, 0.3); });
    if (night > 0.3) { P(7.3, -1.9, "#ffd75e", 0.6); for (let k = 1; k < 5; k++) put(x + 7.3 * face * size + Math.sin(t * 2 + k) * 0.5, by + 1.6 + k, "#ffd75e", 0.3 * night); }
    for (let k = 1; k < 9; k++) for (const e of [-1, 1]) put(x - face * (7 + k * 1.3) * size, by + 1.1 + e * k * 0.16, trim, Math.max(0.06, 0.34 - k * 0.035)); // the wake
  };
  // The boat comes by every now and then, from right to left.
  const boatX = (t, cols) => cols * 0.72 - (((t * 3.1) % (cols + 60)) + 0) + (((t * 3.1) % (cols + 60)) > cols * 0.72 + 12 ? cols + 60 : 0);

  // What the trees do in each season: crown colour, second colour, how full it is.
  const TREES = { spring: ["#9bd86a", "#ffa9c2", 0.9], summer: ["#2fa36b", "#3fcf8a", 1], autumn: ["#e8761f", "#ffcd1f", 0.85], winter: ["#6d5a86", "#ffe27a", 0.25] };

  // Draws one frame. s = { season: spring, summer, autumn, winter or nothing, d: the day, rk: rain 0 to 1, t: seconds, face: 1 or -1, idx: the place nearest now, arrive: 0 to 1, act: the places in play }.
  const paint = (ctx, g, cell, s) => {
    const { cols } = g, { d, rk, t } = s, W = cols * cell, H = ROWS * cell;
    const nk = smooth(0.66, 0.92, d); // how far into the night
    const sky = mix(s.season && s.day ? mix(s.day, skyAt(d), smooth(0.55, 0.78, d)) : skyAt(d), "#8d8570", rk * 0.55);
    const ink = mix("#271c00", "#0e0a24", nk), paper = "#fff3c4";
    const dot = (c, r, col, a = 1, k = 0.4) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc((c + 0.5) * cell, (r + 0.5) * cell, k * cell, 0, 6.2832); ctx.fill(); };
    ctx.globalAlpha = 1; ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = mix("#1b3c9c", sky, 0.72); ctx.fillRect(0, (QUAY + 1) * cell, W, H - (QUAY + 1) * cell);

    // Stars, only once it is properly dark.
    if (nk > 0.5) for (const [c, r, p] of g.stars) dot(c, r, paper, (nk - 0.5) * 2 * (0.55 + 0.45 * Math.sin(t * 2 + p * 9)) * (1 - rk * 0.8), 0.3);

    // Sun: up on the left, over the roofs, down on the right. It goes red at dusk.
    const sd = clamp(d / 0.84), sx = lerp(0.06, 0.94, sd) * cols, sy = 27 - 21 * Math.sin(Math.PI * sd);
    const sunA = (1 - rk * 0.75) * (1 - smooth(0.8, 0.88, d)), sunCol = mix(paper, "#ff5a36", smooth(0.55, 0.8, d));
    if (sunA > 0.01) for (let r = Math.floor(sy - 6); r <= sy + 6; r++) for (let c = Math.floor(sx - 6); c <= sx + 6; c++) {
      if (r >= PAVE || r < 0) continue;
      const q = Math.hypot(c - sx, r - sy);
      if (q <= 3.4) dot(c, r, sunCol, sunA, 0.46); else if (q <= 5.4) dot(c, r, sunCol, sunA * 0.22, 0.3);
    }
    // Moon: a crescent that crosses the night sky.
    const md = clamp((d - 0.76) / 0.24), mx = lerp(0.14, 0.86, md) * cols, my = 8 - 6.5 * Math.sin(Math.PI * md), moonA = smooth(0.78, 0.86, d) * (1 - rk * 0.6);
    if (moonA > 0.01) for (let r = Math.floor(my - 4); r <= my + 4; r++) for (let c = Math.floor(mx - 4); c <= mx + 4; c++) {
      if (Math.hypot(c - mx, r - my) <= 2.9 && Math.hypot(c - mx - 1.4, r - my + 0.5) > 2.5) dot(c, r, paper, moonA, 0.42);
    }
    // Rain clouds.
    if (rk > 0.02) for (const [fx, fy] of [[0.2, 3], [0.52, 2.5], [0.82, 3.6]]) for (let r = Math.floor(fy - 3); r <= fy + 3; r++) for (let c = Math.floor(fx * cols - 7); c <= fx * cols + 7; c++) {
      if (r >= 0 && ((c - fx * cols) / 6.5) ** 2 + ((r - fy) / 2.6) ** 2 <= 1) dot(c, r, mix("#6b6b7a", sky, 0.2), rk * 0.9, 0.5);
    }

    // Houses, with windows that light up one by one as the day goes.
    const glow = "#ffe27a";
    for (const h of g.houses) {
      const col = mix(h.color, "#0e0a24", nk * 0.55), glass = mix(col, paper, 0.3);
      for (let c = h.x0; c < h.x1; c++) for (let r = h.top; r < PAVE; r++) dot(c, r, col, 1, 0.46);
      for (const [up, a, b] of GABLES[h.gable]) for (let c = h.x0 + a; c < h.x1 - b; c++) dot(c, h.top - up, col, 1, 0.46);
      for (const w of h.win) { const lit = d > w.thr; for (let k = 0; k < 2; k++) dot(w.c, w.r + k, lit ? glow : glass, 1, lit ? 0.46 : 0.38); }
    }

    // The pavement the cyclist rides on, and the edge of the canal.
    const pave = mix(sky, paper, 0.25);
    for (let c = 0; c < cols; c++) {
      if (c >= g.b0 && c <= g.b1) continue;
      for (let r = PAVE; r < QUAY; r++) dot(c, r, pave, 1, 0.5);
      dot(c, QUAY, ink, 1, 0.5);
    }

    // Trees along the water, dressed for the season. In winter they carry lights.
    if (s.season) { const [leaf, second, full] = TREES[s.season]; for (const fx of [0.02, 0.2, 0.4, 0.86, 0.99]) {
      const tx = Math.round(fx * cols), sway = Math.sin(t * 1.1 + fx * 9) * 0.35;
      for (let r = PAVE - 5; r < QUAY; r++) dot(tx, r, "#4a2d12", 1, 0.42);
      for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const q = Math.hypot(c, r * 1.1), h = Math.abs((c * 7 + r * 13 + tx) % 10) / 10; if (q <= 4.1 && h < full) { const lamp = s.season === "winter"; dot(tx + c + (r < 0 ? sway : 0), PAVE - 7 + r, lamp || h < 0.3 ? second : leaf, lamp ? 0.5 + 0.5 * Math.sin(t * 3 + c * 2 + r) : 1, lamp ? 0.3 : 0.47); } }
    } }

    // The place the cyclist has reached lights up in its own way.
    const a = s.arrive;
    if (a > 0.02) {
      const h = houseAt(g, s.idx), ex = Math.round((h.x0 + h.x1 - 1) / 2), ey = h.top + 4;
      const steam = (x, y, n, tone) => { for (let k = 0; k < n; k++) { const p = (t * 0.6 + k / n) % 1; dot(x + k * 1.1 + Math.sin(t * 2 + k * 2) * 0.7, y - 1 - p * 6, tone, a * (1 - p), 0.32); } };
      if (s.idx === 0) { // coffee, with steam
        for (let r = 0; r < 3; r++) for (let c = -2; c <= 1; c++) dot(ex + c, ey + r, paper, a, 0.44);
        dot(ex + 2, ey + 1, paper, a, 0.4); for (let c = -3; c <= 2; c++) dot(ex + c, ey + 3, "#ffcd1f", a, 0.36);
        steam(ex - 2, ey, 3, paper);
      } else if (s.idx === 1) { // a tree on the pavement along the water
        const rad = 3.4 * a, tx = ex + 6; // beside the cyclist, not behind it
        dot(tx, PAVE + 1, "#7a4a12", a, 0.5); dot(tx, PAVE, "#7a4a12", a, 0.5);
        for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const q = Math.hypot(c, r); if (q <= rad) dot(tx + c + (r < -1 ? Math.sin(t * 1.4) * 0.4 : 0), PAVE - 3 + r, "#3fcf8a", a, 0.46); }
      } else if (s.idx === 2) { // a plate of food
        for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const q = Math.hypot(c, r * 1.05); if (q <= 3.2) dot(ex + c, ey + 3 + r, q <= 1.9 ? ((c + r) % 2 ? "#ff8a3d" : "#3fcf8a") : paper, a, 0.44); }
        steam(ex - 1, ey - 1, 3, paper);
      } else if (s.idx === 3) { // a cinema sign with bulbs that chase round it
        const on = Math.floor(t * 4) % 2;
        for (let c = -5; c <= 5; c++) for (let r = 0; r <= 4; r++) {
          const edge = c === -5 || c === 5 || r === 0 || r === 4;
          if (edge) dot(ex + c, ey + r, (c + r + on) % 2 === 0 ? glow : "#7a5a12", a, 0.42);
          else dot(ex + c, ey + r, r === 2 && Math.abs(c) < 4 ? "#ffa9c2" : ink, a, 0.4);
        }
      } else { // a concert: rings of light from the old church
        for (let k = 0; k < 3; k++) { const p = (t * 0.5 + k / 3) % 1, rr = 1.5 + p * 8; for (let j = 0, n = Math.round(rr * 5); j < n; j++) dot(ex + Math.cos(j / n * 6.2832) * rr * 1.2, ey + 2 + Math.sin(j / n * 6.2832) * rr * 0.8, "#b9a2ff", a * (1 - p), 0.34); }
        for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) dot(ex + c, ey + 2 + r, "#b9a2ff", a, 0.46);
      }
    }

    // The bridge: stone, with the road rising over it and an arch you can see the water through.
    const stone = mix(paper, "#2a2347", nk * 0.75), cx = (g.b0 + g.b1) / 2, ax = (g.b1 - g.b0) / 2 * 0.78;
    for (let c = g.b0; c <= g.b1; c++) {
      const w = QUAY - 1 - hump(g, c);
      for (let r = w + 1; r <= QUAY; r++) {
        if (r > w + 2 && ((c - cx) / ax) ** 2 + ((r - QUAY) / 3) ** 2 <= 1) dot(c, r, mix(ink, sky, 0.3), 0.6, 0.4);
        else dot(c, r, stone, 1, 0.5);
      }
    }

    // The canal: water that shimmers, with the houses and the lit windows upside down in it.
    const wcol = mix("#1b3c9c", sky, 0.35);
    for (let r = QUAY + 1; r < ROWS; r++) for (let c = 0; c < cols; c++) dot(c, r, wcol, 0.28 + 0.2 * Math.sin(c * 0.8 + r * 1.7 + t * 1.6), 0.3);
    for (const h of g.houses) {
      const col = mix(h.color, "#0e0a24", nk * 0.55);
      for (let r = QUAY + 1; r <= QUAY + 8; r++) for (let c = h.x0; c < h.x1; c++) dot(c + Math.sin(r * 1.1 + t * 1.5) * 0.5, r, col, 0.3 * (1 - (r - QUAY) / 9), 0.4);
      for (const w of h.win) { const rr = QUAY + 1 + (PAVE - 1 - w.r) * 0.5; if (d > w.thr && rr < ROWS) dot(w.c + Math.sin(rr * 1.1 + t * 1.5) * 0.5, rr, glow, 0.55, 0.4); }
    }
    const shine = sunA > 0.01 && sy < PAVE ? [sx, sunCol, sunA] : moonA > 0.01 ? [mx, paper, moonA] : null;
    if (shine) for (let r = QUAY + 1; r <= QUAY + 9; r++) dot(shine[0] + Math.sin(r * 1.3 + t * 2) * 1.3, r, shine[1], shine[2] * 0.6 * (1 - (r - QUAY) / 10), 0.4);
    const ripples = 3 + Math.round(9 * rk);
    for (let k = 0; k < ripples; k++) {
      const p = (t * 0.9 + k * 0.37) % 1, rad = p * 3.5, rx = (k * 53.7) % cols, ry = QUAY + 2 + ((k * 29) % 12);
      for (let j = 0; j < 10; j++) dot(rx + Math.cos(j / 10 * 6.2832) * rad * 1.8, ry + Math.sin(j / 10 * 6.2832) * rad * 0.7, paper, (1 - p) * (k < 3 ? 0.35 : 0.8 * rk), 0.3);
    }

    const put = (x, y, col, k) => dot(x - 0.5, y - 0.5, col, 1, k);
    boat(put, s.boat ?? boatX(t, cols), QUAY + 9.5, { t, night: nk, rain: rk });

    // The cyclist, with a pale edge so it shows against dark houses, and an umbrella in the rain.
    const mid = s.ride ?? rideX(d, cols, s.act);
    if (mid > -8 && mid < cols + 8) bike(put, mid, QUAY + 0.6 - hump(g, Math.round(mid)), { go: mid, face: s.face, size: 0.82, ink: mix("#271c00", "#f4efff", nk), halo: mix(paper, "#1b1442", nk), umbrella: rk });

    // Leaves, blossom or a little snow.
    if (s.season && s.season !== "summer") for (let i = 0; i < cols * 0.35; i++) {
      const y = (t * (s.season === "winter" ? 2.2 : 3.4) + i * 9.7) % (QUAY + 2), x = (i * 23.7 + Math.sin(t * 0.9 + i) * 2.5 + y * 0.3) % cols;
      dot(x, y, s.season === "winter" ? "#ffffff" : TREES[s.season][i % 2], 0.9, s.season === "winter" ? 0.22 : 0.32);
    }

    // Rain falls on the town; the canal gets its ripples above.
    if (rk > 0.02) for (let i = 0, n = Math.round(cols * 1.1); i < n; i++) {
      const y = (t * 22 + i * 7.7) % (QUAY + 1), x = (i * 37.1) % cols + y * 0.25;
      dot(x, y, "#7da2ff", 0.85 * rk, 0.3); dot(x - 0.25, y - 1, "#7da2ff", 0.5 * rk, 0.24);
    }
    ctx.globalAlpha = 1;
  };

  // Puts the scene on the page, with the name and line of the place the cyclist has reached, and buttons for the places.
  const mount = (el, o) => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)"), stops = o.stops;
    el.innerHTML = `<p class="ams-now soft">Now in Amsterdam: ${o.clock}.</p>` +
      `<div class="ams-stage" role="slider" tabindex="0" aria-label="Time of day in Amsterdam" aria-valuemin="0"><canvas aria-hidden="true"></canvas></div>` +
      `<div class="ams-place" aria-live="polite"></div>` +
      `<div class="ams-tools"><button type="button" class="ams-btn ams-play" aria-pressed="false"><span>Play the day</span></button><button type="button" class="ams-btn ams-rain" aria-pressed="false"><i class="ams-drop" aria-hidden="true"></i><span>Raining?</span></button></div>` +
      `<div class="ams-stops" role="group" aria-label="Places">${stops.map(([when], i) => `<button type="button" class="ams-btn" data-stop="${i}" aria-pressed="false"${i === RAIN ? " hidden" : ""}><span>${when}</span></button>`).join("")}</div>`;
    const q = (s) => el.querySelector(s), stage = q(".ams-stage"), cv = q("canvas"), ctx = cv.getContext("2d"), place = q(".ams-place"), playB = q(".ams-play"), rainB = q(".ams-rain"), pills = [...el.querySelectorAll("[data-stop]")];
    let g = null, cell = 6, d = o.start === undefined ? 0.47 : STOP_AT[o.start], target = null, playing = false, rain = false, rk = 0, t = 0, face = 1, shown = -1, raf = 0, last = 0, onScreen = true, drag = null;
    if (o.now) d = dayAt(o.now.h, o.now.m);
    target = STOP_AT[o.start ?? 2];
    const active = () => [0, 1, 2, ...(rain ? [RAIN] : []), 4];
    const nearest = (v) => active().reduce((b, i) => (Math.abs(STOP_AT[i] - v) < Math.abs(STOP_AT[b] - v) ? i : b), 0);
    const calm = () => mq.matches;

    const sync = (i, a) => {
      if (i !== shown) {
        shown = i; const [when, name, line] = stops[i], act = active(), k = act.indexOf(i);
        place.innerHTML = `<p class="ams-when soft">${when} · ${k + 1} of ${act.length}</p><p class="ams-nm">${o.link(name)}</p><p class="ams-ln">${line}</p>`;
        pills.forEach((p, j) => p.setAttribute("aria-pressed", j === i));
        stage.setAttribute("aria-valuemax", act.length - 1); stage.setAttribute("aria-valuenow", k); stage.setAttribute("aria-valuetext", `${name}, ${when.toLowerCase()}`);
      }
      place.classList.toggle("ams-far", a < 0.5);
    };
    const draw = () => {
      if (!g || !ctx) return;
      const i = nearest(d), a = 1 - smooth(0, 0.07, Math.abs(d - STOP_AT[i]));
      paint(ctx, g, cell, { season: o.season, d, rk, t, face, idx: i, arrive: a, act: active() });
      sync(i, a);
    };
    const size = () => {
      const W = Math.round(stage.clientWidth);
      if (!W || !ctx) return;
      const cols = Math.max(32, Math.round(W / (W < 640 ? 6 : 8))), dpr = Math.min(2, window.devicePixelRatio || 1);
      cell = W / cols; g = geometry(cols);
      cv.width = Math.round(W * dpr); cv.height = Math.round(ROWS * cell * dpr); cv.style.height = ROWS * cell + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    };

    const frame = (now) => {
      raf = 0;
      if (!onScreen || document.hidden || calm()) return;
      const dt = Math.min(0.05, (now - last) / 1000), idle = target === null && !playing && !drag;
      if (idle && dt < 0.03) { raf = requestAnimationFrame(frame); return; } // at rest, half the frames are enough
      last = now; t += dt;
      rk = clamp(rk + (rain ? 1 : -1) * dt * 1.2);
      if (!drag && target !== null) {
        const diff = target - d; face = diff >= 0 ? 1 : -1;
        if (Math.abs(diff) < 0.0004) { d = target; target = null; } else d += diff * (1 - Math.exp(-4 * dt));
      } else if (!drag && playing) {
        const near = Math.min(...active().map((i) => Math.abs(STOP_AT[i] - d)));
        d += (1 / 22) * (0.3 + 0.7 * smooth(0, 0.05, near)) * dt; face = 1; if (d >= 1) d = 0;
      }
      draw(); raf = requestAnimationFrame(frame);
    };
    const run = () => { if (!raf && onScreen && !document.hidden && !calm()) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const to = (i) => {
      setPlaying(false);
      if (calm()) { d = STOP_AT[i]; target = null; rk = rain ? 1 : 0; draw(); } else { target = STOP_AT[i]; run(); }
    };
    const setPlaying = (on) => { playing = on; playB.setAttribute("aria-pressed", on); playB.firstChild.textContent = on ? "Pause" : "Play the day"; if (on) { target = null; run(); } };

    // Dragging scrubs the day. A vertical move is left to the page, so scrolling still works.
    const at = (e) => { const r = stage.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width); };
    stage.addEventListener("pointerdown", (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; });
    stage.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.on) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        drag.on = true; setPlaying(false); target = null; stage.classList.add("ams-held"); stage.setPointerCapture?.(e.pointerId);
      }
      const nd = at(e); face = nd >= d ? 1 : -1; d = nd; calm() ? draw() : run();
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const was = drag; drag = null; stage.classList.remove("ams-held");
      if (e.type === "pointercancel" && !was.on) return;
      to(nearest(was.on ? d : at(e)));
    };
    stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
    stage.addEventListener("keydown", (e) => {
      const act = active(), k = act.indexOf(nearest(d)), by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (by) { e.preventDefault(); to(act[clamp(k + by, 0, act.length - 1)]); } else if (e.key === "Home") { e.preventDefault(); to(act[0]); } else if (e.key === "End") { e.preventDefault(); to(act[act.length - 1]); }
    });
    pills.forEach((p) => p.addEventListener("click", () => to(+p.dataset.stop)));
    playB.addEventListener("click", () => { if (calm()) return; setPlaying(!playing); });
    rainB.addEventListener("click", () => {
      rain = !rain; rainB.setAttribute("aria-pressed", rain); pills[RAIN].hidden = !rain; shown = -1;
      const here = nearest(d); to(rain ? RAIN : here === RAIN ? 2 : here);
    });

    const still = () => el.classList.toggle("still", calm());
    still(); mq.addEventListener?.("change", () => { still(); if (calm()) { t = 0; rk = rain ? 1 : 0; draw(); } else run(); });
    if (calm()) { d = target; target = null; }
    const ro = new ResizeObserver(size), io = new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; if (onScreen) run(); });
    const vis = () => run();
    ro.observe(stage); io.observe(stage); document.addEventListener("visibilitychange", vis);
    size(); run();
    return () => { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  };

  return { bike, boat, mix, clamp, lerp, smooth, mount, paint, geometry, houseAt, hump, rideX, dayAt, skyAt, STOP_AT, HOUSE_AT, ROWS, PAVE, QUAY, RAIN };
})();
