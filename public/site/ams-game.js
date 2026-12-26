// "Get out of the way": the bike game in the Amsterdam guide. Hop over low things, ring the bell at people, and see how far you get.
// The rules (start, step) know nothing about the screen, so a test can play it. Needs amsterdam.js for the bike.
const AMS_GAME = (() => {
  const { bike, mix, clamp, lerp } = AMS, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const METRE = 0.3; // one cell of road is 30 cm
  const HOP = { up: 33, pull: 90 }; // about 0.73 seconds in the air, 6 cells high
  const BELL = 1.7; // seconds before the bell can ring again
  // half: half its width. top: how high it is. Low things are hopped over, people are rung at, a gull is only in the way if you hop.
  const THINGS = {
    bollard: { half: 0.6, top: 3.1, from: 0 }, suitcase: { half: 1.1, top: 2.9, from: 60 }, goose: { half: 1.4, top: 2.8, from: 110, walks: 5 },
    tourist: { half: 1.2, top: 9, from: 30, people: 1 }, group: { half: 4.4, top: 9, from: 260, people: 4 },
    gap: { half: 3, top: 0, from: 150 }, gull: { half: 1.3, top: 0, from: 210, flies: 5 },
  };
  const SAID = {
    bollard: "A bollard. It has been standing there since before you booked.", suitcase: "A suitcase. Its owner is at the wrong hotel.", goose: "A goose. The goose is fine.",
    tourist: "A visitor, taking a photo of a tram. You have a bell.", group: "A walking tour. They had just got to the Golden Age.", gap: "The bridge was open. You are now in the canal, with thousands of other bikes.", gull: "A seagull. It thought you had chips.",
  };
  const FAR = [[60, "You could still see the bike shop."], [150, "About one canal."], [300, "Two canals and an argument."], [500, "Not bad. Somebody asked you for directions."], [750, "Almost Dam square. You are starting to swear in Dutch."], [1100, "Past Dam square. You no longer stop for amber."], [1e9, "You live here now. Please register with the city."]];
  const verdict = (m) => FAR.find(([d]) => m < d)[1];

  const start = (rand = Math.random) => ({ rand, x: 0, t: 0, y: 0, vy: 0, air: false, speed: 23, things: [], next: 46, bell: 0, rang: -9, lastPeople: -9, over: null, id: 0, buffered: 0, count: 0 });
  const metres = (g) => Math.floor(g.x * METRE);
  // It gets faster all the time, quickly at first.
  const speedAt = (m) => 23 + 34 * (1 - Math.exp(-m / 520)) + m * 0.006;
  const choose = (g) => {
    const m = metres(g), ok = Object.keys(THINGS).filter((k) => m >= THINGS[k].from && !(THINGS[k].people && (g.next - g.lastPeople) / g.speed < (m < 450 ? 2.6 : 1.3)));
    const weight = { bollard: 3, suitcase: 2.4, goose: 2, tourist: 4.2, group: 1 + m / 500, gap: 2.2, gull: 1.8 }, all = ok.reduce((s, k) => s + weight[k], 0); let r = g.rand() * all;
    return g.count === 0 ? "bollard" : g.count === 1 && ok.includes("tourist") ? "tourist" : ok.find((k) => (r -= weight[k]) <= 0) ?? "bollard";
  };
  const step = (g, dt, press = {}) => {
    if (g.over) return g;
    g.t += dt; g.speed = speedAt(g.x * METRE); g.x += g.speed * dt; g.bell = Math.max(0, g.bell - dt);
    if (press.hop) g.buffered = 0.13; g.buffered -= dt; // a hop pressed just before landing still counts
    if (g.buffered > 0 && !g.air) { g.vy = HOP.up; g.air = true; g.buffered = 0; }
    if (g.air) { g.y += g.vy * dt; g.vy -= HOP.pull * dt; if (g.y <= 0) { g.y = 0; g.vy = 0; g.air = false; } }
    if (press.ring && g.bell <= 0) { g.bell = BELL; g.rang = g.t; for (const o of g.things) if (THINGS[o.kind].people && o.x > g.x - 2 && o.x < g.x + 44) o.gone ||= 0.001; }
    while (g.next < g.x + 130) {
      const kind = choose(g), m = metres(g), o = { id: g.id++, kind, x: g.next, gone: 0, half: kind === "gap" ? 2.4 + g.speed * 0.085 : THINGS[kind].half }; g.things.push(o); g.count++;
      if (THINGS[kind].people) g.lastPeople = g.next;
      const tight = lerp(1.6, 0.88, clamp(m / 800)); // seconds of road between two things
      g.next += o.half * 2 + g.speed * (tight + g.rand() * lerp(1, 0.55, clamp(m / 900)));
    }
    for (const o of g.things) { const k = THINGS[o.kind]; if (o.gone) o.gone = Math.min(1, o.gone + dt * 4.2); if (k.walks) o.x -= k.walks * dt; if (k.flies) o.x -= k.flies * dt; }
    g.things = g.things.filter((o) => o.x > g.x - 30);
    for (const o of g.things) {
      const k = THINGS[o.kind], d = Math.abs(o.x - g.x); if (o.gone > 0.45) continue;
      const hit = o.kind === "gap" ? d < o.half - 2 && g.y < 0.2 : o.kind === "gull" ? d < o.half + 1.2 && g.y > 2.4 : d < o.half + 1.1 && g.y < k.top - 1;
      if (hit) { g.over = o.kind; g.things.splice(0, 0); break; }
    }
    return g;
  };

  // ---------- how it looks ----------
  const COATS = ["#ffcd1f", "#3fcf8a", "#ffa9c2", "#8fd8f2", "#b9a2ff"], SKINS = ["#c98a5e", "#e8b48c", "#8a5a3c", "#5e3a24"], WALL = ["#a63a1a", "#1d6b4f", "#6b3f86", "#1b3c9c", "#4a2d12", "#c2703a"];
  const SKY = [[0, "#8fd8f2"], [0.3, "#ffd98a"], [0.42, "#f2913a"], [0.5, "#6b3f86"], [0.58, "#1b1442"], [0.85, "#1b1442"], [0.95, "#ffb59c"], [1, "#8fd8f2"]];
  const skyAt = (u) => { for (let i = 1; i < SKY.length; i++) if (u <= SKY[i][0]) return mix(SKY[i - 1][1], SKY[i][1], (u - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0])); return SKY[0][1]; };
  const wrap = (n, m) => ((n % m) + m) % m;
  const draw = (c, w, h, g, t, crash = 0) => {
    const u = Math.min(w / 58, h / 44), W = w / u, H = h / u, road = Math.round(H * (H > 60 ? 0.6 : 0.74)), bx = Math.min(12, W * 0.2), m = g.x * METRE, sky = skyAt(wrap(m / 700, 1)), hour = wrap(m / 700, 1), night = clamp((hour - 0.45) / 0.12) * clamp((0.95 - hour) / 0.1);
    const put = (x, y, col, k = 0.45, a = 1) => { if (x < -3 || x > W + 3) return; c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x * u, y * u, Math.max(0.01, k * u), 0, TAU); c.fill(); }, at = (x) => bx + x - g.x;
    c.globalAlpha = 1; c.fillStyle = sky; c.fillRect(0, 0, w, h);
    if (night > 0.3) for (let i = 0; i < 40; i++) put(wrap(i * 37.7 - g.x * 0.02, W), (i * 13.3) % (road - 18), "#fff", 0.2, night * (0.4 + 0.5 * sin(t * 2 + i)));
    { const sx = W * 0.74, sy = road - 27; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.hypot(i, j) <= 3.6 && (night < 0.5 || Math.hypot(i - 1.6, j + 0.8) > 3.1)) put(sx + i, sy + j, "#fff3c4", 0.46, 0.95); }
    for (let i = 0; i < 4; i++) { const x = wrap(i * 27 - g.x * 0.06 - t * 0.6, W + 20) - 10, y = road - 31 + (i * 5) % 9; for (let a = -4; a <= 4; a++) for (let b = -1; b <= 1; b++) if ((a / 4.4) ** 2 + (b / 1.5) ** 2 <= 1) put(x + a, y + b, "#fff", 0.52, 0.55 - night * 0.4); }
    // Two rows of houses, the far one slower.
    for (const [rate, wide, tall, fade, base] of [[0.16, 8, 15, 0.55, 8], [0.42, 9, 11, 0.12, 7]]) { const off = g.x * rate; for (let n = Math.floor(off / wide) - 1; n < (off + W) / wide + 1; n++) {
      const x = n * wide - off, hh = tall + wrap(n * 7, 6), col = mix(mix(WALL[wrap(n * 5 + (fade > 0.5 ? 2 : 0), 6)], sky, fade), "#0e0a24", night * 0.45), gable = wrap(n * 3, 3);
      for (let a = 0; a < wide - 1; a++) { const s = Math.min(a, wide - 2 - a), up = gable === 0 ? Math.min(3, s) : gable === 1 ? (s > 1 ? 3 : s > 0 ? 1 : 0) : 1; for (let y = road - base - hh - up; y < road - base; y++) { const win = a % 3 === 1 && wrap(y - road + base + hh, 4) === 2 && y < road - base - 3; put(x + a + 0.5, y + 0.5, win ? (night > 0.4 ? "#ffe27a" : mix("#fff3dc", sky, fade * 0.7)) : col, 0.47); } }
    } }
    // Pavement, bike lane, water.
    c.globalAlpha = 1; c.fillStyle = mix("#e8d8b8", "#2a2160", night * 0.6); c.fillRect(0, (road - 7) * u, w, 5 * u); c.fillStyle = mix("#b8402c", "#4a1a3a", night * 0.55); c.fillRect(0, (road - 2) * u, w, 5.5 * u); c.fillStyle = mix("#8a5a3c", "#2a1430", night * 0.5); c.fillRect(0, (road + 3.5) * u, w, 1.5 * u);
    const water = mix("#2b7fae", "#1b1a5c", night * 0.8); c.fillStyle = water; c.fillRect(0, (road + 5) * u, w, h);
    for (let n = Math.floor(g.x / 6) - 2; n < (g.x + W) / 6 + 1; n++) for (let i = 0; i < 3; i++) put(at(n * 6 + i), road + 2.6, "#fff3dc", 0.26, 0.8);
    for (let n = Math.floor((g.x * 0.8) / 34) - 1; n < (g.x * 0.8 + W) / 34 + 1; n++) { const x = n * 34 - g.x * 0.8 + 6; for (let y = road - 14; y < road - 3; y++) put(x, y, "#4a2d12", 0.42); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i) * 0.82; put(x + cos(a) * r + sin(t + i) * 0.12, road - 16.5 + sin(a) * r * 0.85, ["#2f8f4a", "#4fae58", "#86cf6c"][i % 3], 0.55, 1); } }
    for (let y = road + 6; y < H; y += 1.15) for (let x = -wrap(g.x * 0.9, 1.4); x < W; x += 1.4) put(x, y, "#9ad4ee", 0.24, 0.26 + 0.24 * sin(x * 0.6 + g.x * 0.5 + y * 1.6 + t * 1.7));
    // A boat that is going the same way, a little slower.
    if (H > 50) AMS.boat((x, y, col, k) => put(x, y, col, k), wrap(W * 0.9 - g.x * 0.12, W + 40) - 18, road + 13, { t, face: 1, night, size: 1 });

    const person = (x, y, i, gone, flag) => { const j = clamp(gone), up = sin(j * Math.PI) * 4.5, yy = lerp(y, y - 6.4, j) - up, coat = COATS[i % 5], skin = SKINS[(i * 3) % 4]; for (const r of [0.3, 0]) { const q = (a, b, col, k) => put(x + a, yy + b, r ? "#fff3dc" : col, k + r); for (let k = 0; k < 4; k++) { q(-0.55, -0.4 - k * 0.6, "#24305e", 0.42); q(0.55, -0.4 - k * 0.6, "#24305e", 0.42); } for (let a = -1; a <= 1; a++) for (let k = 0; k < 5; k++) q(a * 0.75, -3 - k * 0.72, coat, 0.5); if (j > 0 && j < 1) { q(-1.9, -7, coat, 0.45); q(1.9, -7, coat, 0.45); } else { q(-1.6, -5.4, coat, 0.45); q(-2, -6.4, "#271c00", 0.5); } q(0, -7.4, skin, 1); q(0, -8.2, i % 2 ? "#271c00" : "#7a4522", 0.8); if (flag) { for (let k = 0; k < 7; k++) q(1.7, -5 - k * 0.8, "#271c00", 0.2); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) q(2 + a * 0.6, -10.6 + b * 0.6 + sin(t * 6 + a) * 0.15, "#e5342b", 0.36); } } };
    const things = (front) => { for (const o of g.things) {
      const x = at(o.x), away = o.gone > 0.5; if (front === away) continue; const y = road + 1.2;
      if (o.kind === "tourist") { person(x, y, o.id, o.gone); if (!away) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) put(x + 2.2 + a * 0.6, y - 0.4 - b * 0.7, "#e5342b", 0.4, 1 - o.gone); }
      else if (o.kind === "group") for (let i = 0; i < 4; i++) person(x - 3.4 + i * 2.3, y - (i % 2) * 0.5, o.id + i, o.gone, i === 0);
      else if (o.kind === "bollard") { for (let k = 0; k < 6; k++) { put(x - 0.3, y - k * 0.55, "#8a1a12", 0.5); put(x + 0.3, y - k * 0.55, "#c2281c", 0.5); } put(x, y - 3.4, "#e5342b", 0.72); for (let k = 0; k < 3; k++) put(x, y - 1.2 - k * 0.6, "#fff", 0.17); }
      else if (o.kind === "suitcase") { for (let a = -2; a <= 2; a++) for (let b = 0; b < 4; b++) put(x + a * 0.55, y - 0.5 - b * 0.62, b === 2 ? "#ffe27a" : "#7a4fc0", 0.42); for (const a of [-0.7, 0.7]) for (let k = 0; k < 3; k++) put(x + a, y - 3 - k * 0.35, "#271c00", 0.2); }
      else if (o.kind === "goose") { const s = sin(t * 9 + o.id) * 0.3; for (let a = -3; a <= 3; a++) for (let b = -1; b <= 1; b++) if ((a / 3.2) ** 2 + (b / 1.5) ** 2 <= 1) put(x + a * 0.55, y - 1.4 + b * 0.5, "#fff", 0.5); for (let k = 0; k < 4; k++) put(x - 1.6 - k * 0.12, y - 1.9 - k * 0.45, "#fff", 0.42); put(x - 2.1, y - 3.6, "#fff", 0.55); put(x - 2.8, y - 3.5, "#ff8a1f", 0.3); put(x - 2.2, y - 3.7, "#271c00", 0.15); put(x - 0.4 + s, y, "#ff8a1f", 0.28); put(x + 0.4 - s, y, "#ff8a1f", 0.28); }
      else if (o.kind === "gull") { const f = sin(t * 11 + o.id) * 1.3, yy = road - 9.5; for (let a = -2; a <= 2; a++) put(x + a * 0.6, yy + Math.abs(a) * 0.08, "#fff", 0.55); for (const s of [-1, 1]) for (let k = 1; k < 5; k++) put(x + s * k * 0.55, yy - 0.3 - f * k * 0.28, k > 3 ? "#4a4e57" : "#dfe6ee", 0.42); put(x - 1.7, yy, "#fff", 0.6); put(x - 2.4, yy + 0.1, "#ffcd1f", 0.28); }
      else if (o.kind === "gap") { c.globalAlpha = 1; c.fillStyle = water; c.fillRect((x - o.half) * u, (road - 7) * u, o.half * 2 * u, 12.2 * u); for (let i = 0; i < 9; i++) put(x - o.half + 0.8 + wrap(i * 2.3 + t, Math.max(1, o.half * 2 - 1.4)), road - 5 + i * 1.1, "#9ad4ee", 0.24, 0.6); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) put(x + s * o.half + s * k * 0.12, road + 3.6 - k * 1.25 + (k > 6 ? 0 : 0), k % 2 ? "#fff" : "#e5342b", 0.42, k > 7 ? 0 : 1); }
    } };
    things(false);
    const wet = g.over === "gap", fall = wet ? crash * 13 : 0, spin = g.over && !wet ? clamp(crash * 2.4) : 0;
    if (!(wet && crash > 0.75)) { c.save(); if (spin || g.air) { c.translate((bx + 2) * u, (road + 1.6 - g.y) * u); c.rotate(spin ? spin * 1.35 : clamp(-g.vy / 160, -0.14, 0.16)); c.translate(-(bx + 2) * u, -(road + 1.6 - g.y) * u); } bike((x, y, col, k) => put(x, y, col, k), bx, road + 1.6 - g.y + fall, { go: g.x * 0.5, size: 0.92, ink: mix("#271c00", "#f4efff", night), halo: mix("#fff3dc", "#1b1442", night) }); if (night > 0.3) for (let i = 0; i < 9; i++) for (let b = -i * 0.3; b <= i * 0.3; b += 0.9) put(bx + 5 + i * 1.3, road - 3.4 - g.y + b, "#ffe27a", 0.4, 0.3 * night * (1 - i / 10)); c.restore(); }
    if (wet && crash > 0.3) for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.12 + 0.76 * i / 15), v = crash - 0.3; put(bx + cos(a) * v * 15, road + 4 + sin(a) * v * 26 + v * v * 40, "#dff3ff", 0.5, clamp(1.4 - v * 1.6)); }
    things(true);
    const ago = g.t - g.rang; if (ago < 0.7) for (let k = 0; k < 3; k++) { const r = 2 + ago * 42 + k * 2.4; for (let i = -6; i <= 6; i++) put(bx + 3 + cos(i * 0.11) * r, road - 5 - g.y + sin(i * 0.11) * r, mix("#271c00", "#ffe27a", night), 0.3, clamp(1 - ago * 1.5)); }
    if (g.over && !wet && crash < 0.6) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put(bx + 4 + cos(a) * crash * 14, road - 3 + sin(a) * crash * 10, "#ffcd1f", 0.5, 1 - crash * 1.6); }
    c.globalAlpha = 1;
  };

  // ---------- the screen ----------
  const mount = ({ bell }) => {
    const box = document.getElementById("game"), cv = box.querySelector("canvas"), c = cv.getContext("2d"), $ = (s) => box.querySelector(s), KEY = "ams-ride";
    let g = null, mode = "ready", raf = 0, last = 0, t = 0, crash = 0, press = {}, from = null, best = 0; try { best = +localStorage.getItem(KEY) || 0; } catch { /* no memory, no record */ }
    const say = (head, text, go) => { $(".g-card").hidden = false; $(".g-head").textContent = head; $(".g-text").textContent = text; $(".g-go").textContent = go; };
    const fresh = () => { g = start(); t = 0; crash = 0; press = {}; mode = "ready"; $(".g-send").hidden = true; $(".g-far").textContent = "0 m"; $(".g-best").textContent = best ? `Best ${best} m` : ""; say("How far can you get?", "Hop over things. Ring at people. Leave the seagulls alone.", "Start"); };
    const go = () => { if (mode === "over") { g = start(); crash = 0; } press = {}; mode = "on"; $(".g-card").hidden = true; $(".g-send").hidden = true; };
    const end = () => { mode = "over"; navigator.vibrate?.(120); const m = metres(g), record = m > best; if (record) { best = m; try { localStorage.setItem(KEY, best); } catch { /* fine */ } } setTimeout(() => { if (mode !== "over" || box.hidden) return; $(".g-best").textContent = `Best ${best} m`; say(`${m} metres${record && m > 60 ? ", your best" : ""}`, `${SAID[g.over]} ${verdict(m)}`, "Again"); $(".g-send").hidden = false; $(".g-go").focus({ preventScroll: true }); }, 850); };
    const frame = (now) => {
      raf = 0; if (box.hidden) return; const dt = Math.min(0.04, (now - last) / 1000); last = now; t += dt;
      const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
      c.setTransform(k, 0, 0, k, 0, 0);
      if (mode === "on") { for (let i = 0; i < 2; i++) { step(g, dt / 2, i ? {} : press); } press = {}; $(".g-far").textContent = `${metres(g)} m`; $(".g-bell").style.setProperty("--p", 1 - g.bell / BELL); if (g.over) end(); }
      else if (mode === "over") crash += dt;
      if (w && h) draw(c, w, h, g, t, crash); if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    const run = () => { if (!raf && !box.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const hop = () => { if (mode === "on") press.hop = true; }, ring = () => { if (mode === "on") { if (g.bell <= 0) bell(); press.ring = true; } };
    const open = () => { if (!box.hidden) return; from = document.activeElement; box.hidden = false; document.documentElement.style.overflow = "hidden"; fresh(); $(".g-go").focus({ preventScroll: true }); run(); };
    const close = () => { box.hidden = true; document.documentElement.style.overflow = ""; cancelAnimationFrame(raf); raf = 0; from?.focus?.({ preventScroll: true }); };
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); hop(); });
    $(".g-hop").addEventListener("pointerdown", (e) => { e.preventDefault(); hop(); }); $(".g-bell").addEventListener("pointerdown", (e) => { e.preventDefault(); ring(); });
    $(".g-go").addEventListener("click", () => { if (mode !== "on") go(); }); $(".g-shut").addEventListener("click", close);
    $(".g-send").addEventListener("click", async (e) => { const b = e.currentTarget, url = `${location.origin}${location.pathname}#play`, text = `I cycled ${metres(g)} metres through Amsterdam before it went wrong. Your turn:`; try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = "Copied"; } } catch { /* they changed their mind */ } setTimeout(() => { b.textContent = "Challenge somebody"; }, 2200); });
    addEventListener("keydown", (e) => {
      if (box.hidden) return; if (e.key === "Escape") { close(); return; }
      if (e.key === "Tab") { const f = [...box.querySelectorAll("button")].filter((b) => b.offsetParent), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus(); return; }
      if (mode !== "on" || e.repeat) return; if ([" ", "ArrowUp", "w"].includes(e.key)) { e.preventDefault(); hop(); } else if (["b", "ArrowRight", "ArrowDown", "Enter"].includes(e.key)) { e.preventDefault(); ring(); }
    });
    document.addEventListener("visibilitychange", run);
    return { open, close };
  };
  return { start, step, metres, speedAt, verdict, draw, mount, THINGS, SAID, BELL };
})();
