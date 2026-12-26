// The Amsterdam guide: the seasons, the bell, the map with the bike on it, the days, and the low bridge.
// Needs amsterdam.js (the canal scene, the bike and the boat) and ams-scenes.js (one picture per place). No libraries, nothing is sent anywhere.
{
  const $ = (id) => document.getElementById(id), all = (s, el = document) => [...el.querySelectorAll(s)];
  const D = JSON.parse($("ams-data").textContent), PLACE = Object.fromEntries(D.places.map((p) => [p.id, p]));
  const { clamp, lerp, mix, bike, boat } = AMS, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement;
  const KIND = { coffee: "#a8662a", eat: "#e5342b", drink: "#f0a51f", see: "#1b3c9c", out: "#2f8f4a", sleep: "#7a4fc0", list: "#fff3dc" };

  // ---------- one clock for everything that moves ----------
  // A picture only moves while it is on the screen. With reduced motion it is drawn once, standing still.
  const moving = new Map(); let raf = 0, last = 0;
  const fit = (cv, ratio) => {
    const w = cv.clientWidth, h = Math.round(typeof ratio === "function" ? ratio(w) : w * ratio), k = Math.min(2, devicePixelRatio || 1);
    if (!w) return null;
    if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); if (typeof ratio === "function") cv.style.height = `${h}px`; }
    const c = cv.getContext("2d"); c.setTransform(k, 0, 0, k, 0, 0); return [c, w, h];
  };
  const step = (now) => {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; let any = false;
    for (const m of moving.values()) if (m.seen) { any = true; m.t += dt; const f = fit(m.cv, m.ratio); if (f) m.draw(...f, m.t, dt); }
    if (any && !document.hidden && !calm.matches) raf = requestAnimationFrame(step);
  };
  const wake = () => { if (!raf && !calm.matches) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const still = (m) => { const f = fit(m.cv, m.ratio); if (f) m.draw(...f, m.t, 0); };
  const redraw = () => { if (calm.matches) for (const m of moving.values()) still(m); };
  const eye = new IntersectionObserver((list) => { for (const x of list) { const m = moving.get(x.target); if (m) { m.seen = x.isIntersecting; if (m.seen && calm.matches) still(m); } } wake(); }, { rootMargin: "80px" });
  const move = (cv, ratio, draw) => { const m = { cv, ratio, draw, t: 2.4, seen: false }; moving.set(cv, m); eye.observe(cv); return m; };
  const forget = (cv) => { eye.unobserve(cv); moving.delete(cv); };
  addEventListener("resize", redraw); document.addEventListener("visibilitychange", wake); calm.addEventListener?.("change", () => { redraw(); wake(); });
  const picture = (cv, id) => move(cv, cv.clientWidth ? cv.clientHeight / cv.clientWidth : 7 / 12, (c, w, h, t) => AMS_SCENES.paint(c, id, w, h, t));

  // ---------- the season ----------
  let season = root.dataset.season, wet = false;
  const dress = (s) => {
    season = s; root.dataset.season = s; $("bar").content = D.seasons[s].bg;
    for (const b of all("#seasons [data-season]")) b.setAttribute("aria-pressed", b.dataset.season === s);
    for (const w of all(".when")) w.hidden = w.dataset.when !== s;
    // What suits the season comes first.
    const list = $("outlist"); for (const li of [...list.children].sort((a, b) => (b.dataset.when === s) - (a.dataset.when === s))) list.append(li);
    if (M) refresh();
    redraw();
  };
  $("seasons").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "wet") { wet = !wet; b.setAttribute("aria-pressed", wet); if (M) refresh(); redraw(); return; }
    dress(b.dataset.season);
  });

  // ---------- the canal houses at the top ----------
  // The day goes round slowly. Drag sideways to move it yourself.
  const clock = (() => { const q = new URLSearchParams(location.search).get("clock"); if (q) return AMS.dayAt(+q.slice(11, 13), +q.slice(14, 16)); const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date()).split(":").map(Number); return AMS.dayAt(h, m); })();
  let day = clamp(clock, 0.05, 0.96), rain = 0, face = 1, geo = null, held = null, rideAt = null;
  move($("town"), (w) => { const cols = Math.max(56, Math.min(170, Math.round(w / (w < 640 ? 6 : 8.5)))); return AMS.ROWS * w / cols; }, (c, w, h, t, dt) => {
    const cols = Math.max(56, Math.min(170, Math.round(w / (w < 640 ? 6 : 8.5))));
    if (geo?.cols !== cols) geo = AMS.geometry(cols);
    rain = clamp(rain + (wet ? 1 : -1) * dt * 1.2); if (calm.matches) rain = +wet;
    if (!held) { day += dt / 90; if (day > 1) day = 0; face = 1; }
    // Here the cyclist keeps going, whatever the time is.
    rideAt = held ? null : (rideAt ?? cols * 0.24) + dt * 4.2; if (rideAt > cols + 9) rideAt = -9;
    AMS.paint(c, geo, w / cols, { season, day: D.seasons[season].day, d: day, rk: rain, t, face, idx: 0, arrive: 0, act: [0, 1, 2, 4], ride: rideAt });
  });
  const town = $("town");
  town.addEventListener("pointerdown", (e) => { held = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId, day }; });
  town.addEventListener("pointermove", (e) => {
    if (!held || held.id !== e.pointerId) return; const dx = e.clientX - held.x;
    if (!held.on) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - held.y)) return; held.on = true; town.setPointerCapture?.(e.pointerId); }
    const n = clamp(held.day + dx / town.clientWidth); face = n >= day ? 1 : -1; day = n; redraw();
  });
  for (const k of ["pointerup", "pointercancel"]) town.addEventListener(k, () => { held = null; });

  // ---------- the bell ----------
  let ding = -9, laneT = 0, rode = 0, audio = null, crowd = [30, 58, 92].map((x, i) => ({ x, i, gone: 0 }));
  const COATS = ["#ffcd1f", "#3fcf8a", "#ffa9c2", "#8fd8f2"];
  // The bell is made here and played as an ordinary sound file. A phone on silent mutes sound made with Web Audio, but plays this.
  const bellSound = () => {
    const rate = 22050, n = Math.round(rate * 1.25), b = new DataView(new ArrayBuffer(44 + n * 2)), str = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    str(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); str(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); str(36, "data"); b.setUint32(40, n * 2, true);
    const tone = (t) => (t < 0 ? 0 : [[1, 0.5, 5], [2.01, 0.28, 7], [2.98, 0.2, 9], [4.17, 0.12, 13]].reduce((v, [m, a, d]) => v + a * Math.exp(-t * d) * sin(TAU * 1480 * m * t), 0) * Math.min(1, t * 900));
    for (let i = 0; i < n; i++) { const t = i / rate, v = tone(t) + tone(t - 0.17) * 1.05; b.setInt16(44 + i * 2, clamp(v * 0.62, -1, 1) * 32767, true); }
    return new Audio(URL.createObjectURL(new Blob([b.buffer], { type: "audio/wav" })));
  };
  const sound = () => {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; audio ??= bellSound(); audio.currentTime = 0; audio.play()?.catch(() => {}); navigator.vibrate?.([30, 90, 30]); } catch { /* a silent bell still works */ }
  };
  const game = AMS_GAME.mount({ bell: sound }); let rung = -9999;
  $("toplay").addEventListener("click", game.open); if (location.hash === "#play") game.open();
  const ring = () => {
    ding = laneT; sound();
    const now = performance.now(); if (now - rung < 900) { rung = -9999; setTimeout(game.open, 260); return; } rung = now; // twice quickly opens the game
    for (const p of crowd) if (p.x > 14 && p.x < 46) p.gone ||= 0.001;
    wake();
  };
  $("ring").addEventListener("click", ring);
  move($("lane"), (w) => clamp(w * 0.62, 230, 420), (c, w, h, t, dt) => {
    laneT = t; const H = 34, u = h / H, W = w / u, bx = 13, put = (x, y, col, k) => { c.fillStyle = col; c.beginPath(); c.arc(x * u, y * u, k * u, 0, TAU); c.fill(); };
    const ahead = Math.min(...crowd.filter((p) => !p.gone && p.x > bx).map((p) => p.x - bx), 99), v = clamp((ahead - 5.5) / 5) * 9; // it brakes for people
    rode += v * dt;
    c.fillStyle = "#8fd8f2"; c.fillRect(0, 0, w, h);
    for (let i = -1; i < W / 9 + 1; i++) { const k = i + Math.floor(rode * 0.5 / 9), x = i * 9 - (rode * 0.5 % 9), hh = 9 + ((k * 7) % 5 + 5) % 5, col = ["#a63a1a", "#1d6b4f", "#6b3f86", "#1b3c9c", "#271c00"][((k * 3) % 5 + 5) % 5]; for (let a = 0; a < 8; a++) for (let y = 18 - hh - (a > 1 && a < 6 ? 2 : 0); y < 18; y++) put(x + a + 0.5, y + 0.5, a % 3 === 1 && (y % 4) === 1 ? "#ffe9b0" : col, 0.47); }
    c.fillStyle = "#e8d8b8"; c.fillRect(0, 18 * u, w, 4 * u); c.fillStyle = "#b8402c"; c.fillRect(0, 22 * u, w, 8 * u); c.fillStyle = "#8d8a86"; c.fillRect(0, 30 * u, w, 4 * u);
    for (let x = -(rode % 6); x < W; x += 6) for (let i = 0; i < 3; i++) put(x + i, 30, "#fff3dc", 0.3);
    for (const y of [31.6, 33]) for (let x = -(rode % 1); x < W; x++) put(x, y, "#5b5955", 0.24);
    const drawBike = () => { bike(put, bx, 29, { go: rode, size: 1.02 }); const age = t - ding; if (age < 0.9) for (let k = 0; k < 3; k++) { const r = 1.5 + age * 9 + k * 1.6; for (let i = -5; i <= 5; i++) { c.globalAlpha = clamp(1 - age * 1.1); put(bx + 3 + cos(i * 0.16) * r, 21 + sin(i * 0.16) * r, "#271c00", 0.26); } c.globalAlpha = 1; } };
    const people = crowd.map((p) => {
      p.x -= v * dt; if (p.gone) p.gone = Math.min(1, p.gone + dt * 2.6);
      if (p.x < -6) { p.x = Math.max(W, ...crowd.map((q) => q.x)) + 14 + ((p.i * 11) % 9); p.gone = 0; }
      const j = p.gone, up = sin(j * Math.PI) * 5, y = lerp(27.5, 20.5, j) - up, x = p.x, coat = COATS[p.i % 4];
      return { y: lerp(27.5, 20.5, j), draw: () => { for (const [r, col] of [[0.3, "#fff3dc"], [0, null]]) { const q = (a, b, cc, k) => put(a, b, col ?? cc, k + r); for (let k = 0; k < 4; k++) { q(x - 0.6, y - 0.4 - k * 0.6, "#24305e", 0.42); q(x + 0.6, y - 0.4 - k * 0.6, "#24305e", 0.42); } for (let a = -1; a <= 1; a++) for (let k = 0; k < 6; k++) q(x + a * 0.8, y - 3 - k * 0.7, coat, 0.52); if (j > 0 && j < 1) { q(x - 2, y - 7.6, coat, 0.45); q(x + 2, y - 7.6, coat, 0.45); } else { q(x + 1.7, y - 5.6, coat, 0.45); q(x + 2.2, y - 6.6, "#271c00", 0.5); } q(x, y - 8.2, "#c98a5e", 1.05); q(x, y - 9, "#271c00", 0.85); for (let a = 0; a < 3; a++) for (let k = 0; k < 4; k++) q(x - 3.6 + a * 0.75, y - 0.4 - k * 0.75, "#e5342b", 0.44); } } };
    });
    for (const p of people.filter((p) => p.y < 25)) p.draw(); drawBike(); for (const p of people.filter((p) => p.y >= 25)) p.draw();
    $("ring").toggleAttribute("data-now", v < 1);
  });

  // ---------- the map, the places and the days ----------
  // One place on the page does all of it: the map on top, the picture and the words under it. Choosing a day puts its stops on the map
  // and a bar to play them. The picture changes the moment something is chosen; the bike catches up.
  let M = null, land = null, here = "centraal", trip = null, show = "all", pan = null, shown = null, trail = null, face2 = 1, at0 = null;
  const cam = { x: 0.3, y: 0.4, go: true };
  const day2 = { plan: "all", i: 0, stops: [], at: 0, playing: false, wait: 0 }; // the day being shown
  const STAY = 4.2; // seconds at a stop while a day is playing
  const NAMES = [["The IJ", 262, 82, 1], ["Jordaan", 116, 112], ["Noord", 262, 40], ["De Pijp", 196, 282], ["East", 300, 246], ["Vondelpark", 74, 246, 2], ["Centraal", 226, 124]];
  const bits = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
  const road = (a, b) => { const f = M.way[`${a}-${b}`], w = f ?? M.way[`${b}-${a}`]; if (!w) return null; const pts = []; for (let i = 0; i < w[2].length; i += 2) pts.push([w[2][i] / 2, w[2][i + 1] / 2]); if (!f) pts.reverse(); pts[0] = M.at[a]; pts[pts.length - 1] = M.at[b]; return { m: w[0], pts }; };
  // Not every pair has its own road worked out. Then the shortest way through other places is used.
  const through = (a, b) => {
    if (!M.next) { M.next = {}; for (const [k, w] of Object.entries(M.way)) { const [x, y] = k.split("-"); (M.next[x] ??= []).push([y, w[0]]); (M.next[y] ??= []).push([x, w[0]]); } }
    const far = { [a]: 0 }, from = {}, open = new Set([a]);
    while (open.size) { let u = null; for (const k of open) if (u === null || far[k] < far[u]) u = k; if (u === b) break; open.delete(u); for (const [v, m] of M.next[u] ?? []) if (far[u] + m < (far[v] ?? Infinity)) { far[v] = far[u] + m; from[v] = u; open.add(v); } }
    if (from[b] === undefined) return null; const path = [b]; while (path[0] !== a) path.unshift(from[path[0]]);
    return path.slice(1).reduce((w, v, i) => { const q = road(path[i], v); return { m: w.m + q.m, pts: [...w.pts, ...q.pts] }; }, { m: 0, pts: [] });
  };
  const ways = new Map();
  const wayTo = (a, b) => {
    const key = `${a}-${b}`; if (ways.has(key)) return ways.get(key); const w = road(a, b) ?? through(a, b); if (!w) return null;
    const len = [0]; for (let i = 1; i < w.pts.length; i++) len.push(len[i - 1] + Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]));
    const out = { km: w.m / 1000, min: Math.max(1, Math.round(w.m / 250)), pts: w.pts, len, all: len[len.length - 1] || 1 }; ways.set(key, out); return out;
  };
  const along = (w, u) => { const d = u * w.all; let i = 1; while (i < w.len.length - 1 && w.len[i] < d) i++; const k = (d - w.len[i - 1]) / ((w.len[i] - w.len[i - 1]) || 1); return [lerp(w.pts[i - 1][0], w.pts[i][0], k), lerp(w.pts[i - 1][1], w.pts[i][1], k), w.pts[i][0] - w.pts[i - 1][0]]; };
  // The ground: water and parks from OpenStreetMap, as dots. Drawn once for each size and mood, then reused.
  const ground = (W, H, dark) => {
    const key = `${W} ${dark}`; if (land?.key === key) return land.cv;
    const cv = document.createElement("canvas"), k = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d"), wa = M.bitsW ??= bits(M.water), pk = M.bitsP ??= bits(M.park);
    cv.width = W * k; cv.height = H * k; c.scale(k, k); c.fillStyle = dark ? "#171038" : "#fff3dc"; c.fillRect(0, 0, W, H);
    const cell = W > 900 ? 4.2 : 3.2, cols = Math.floor(W / cell), rows = Math.floor(H / cell), at = (b, x, y) => { const i = y * M.w + x; return b[i >> 3] >> (i & 7) & 1; };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const x0 = Math.floor(x / cols * M.w), x1 = Math.max(x0 + 1, Math.floor((x + 1) / cols * M.w)), y0 = Math.floor(y / rows * M.h), y1 = Math.max(y0 + 1, Math.floor((y + 1) / rows * M.h)); let a = 0, b = 0, n = 0;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { a += at(wa, i, j); b += at(pk, i, j); n++; }
      const wetness = a / n, green = b / n; c.fillStyle = wetness > 0.24 ? (dark ? "#4d6fe0" : "#2f7fd6") : green > 0.4 ? (dark ? "#2f8f6b" : "#6fcf7f") : dark ? "#2a2160" : "#f0dfbb";
      c.beginPath(); c.arc((x + 0.5) * cell, (y + 0.5) * cell, (wetness > 0.24 ? lerp(0.36, 0.52, wetness) : green > 0.4 ? 0.44 : 0.2) * cell, 0, TAU); c.fill();
    }
    land = { key, cv }; return cv;
  };
  const visible = (p) => day2.plan === "all" && (show === "all" ? true : show === "list" ? !p.been : p.been && p.kind === show);
  const tall = (w) => (w < 700 ? 278 : Math.min(620, w * 0.78));
  const world = (w, h) => { const W = Math.round(Math.max(w * (w < 700 ? 1.7 : 1.12), h * 1.15 * M.w / M.h)); return { W, H: Math.round(W * M.h / M.w), k: W / M.w }; };
  const startMap = () => move($("map"), tall, (c, w, h, t, dt) => {
    const { W, H, k } = world(w, h), dark = season === "winter"; let pos = [...M.at[here], 0];
    if (trip) {
      trip.u = calm.matches ? 1 : Math.min(1, trip.u + dt / trip.secs); const e = trip.u < 0.5 ? 2 * trip.u ** 2 : 1 - 2 * (1 - trip.u) ** 2; pos = along(trip.way, e); trip.e = e;
      if (trip.u >= 1) { here = trip.to; trail = trip.way; trip = null; day2.wait = 0; words(); }
    } else if (day2.playing) { day2.wait += dt; if (day2.wait >= STAY) { if (day2.at < day2.stops.length - 1) goStop(day2.at + 1); else setPlaying(false); } }
    segments();
    if (cam.go && !pan) { const ax = clamp((pos[0] * k - w / 2) / Math.max(1, W - w)), ay = clamp((pos[1] * k - h * 0.46) / Math.max(1, H - h)), q = calm.matches ? 1 : 1 - Math.exp(-3.4 * dt); cam.x = lerp(cam.x, ax, q); cam.y = lerp(cam.y, ay, q); }
    const ox = -cam.x * (W - w), oy = -cam.y * (H - h); at0 = { ox, oy, k };
    const X = (p) => ox + p[0] * k, Y = (p) => oy + p[1] * k, inkM = dark ? "#f6f0ff" : "#271c00", back = dark ? "#171038" : "#fff3dc", spot = (q, rad, col) => { c.fillStyle = col; c.beginPath(); c.arc(X(q), Y(q), rad, 0, TAU); c.fill(); };
    c.globalAlpha = 1; c.drawImage(ground(W, H, dark), ox, oy, W, H); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    for (const [n, x, y, kind] of NAMES) { c.font = `640 ${w < 700 ? 13 : 16}px "Mona Sans", system-ui, sans-serif`; c.lineWidth = 5; c.strokeStyle = kind === 1 ? (dark ? "#4d6fe0" : "#2f7fd6") : back; c.strokeText(n, ox + x * k, oy + y * k); c.fillStyle = kind === 1 ? "#fff" : inkM; c.fillText(n, ox + x * k, oy + y * k); }
    // The whole day first, faintly; then the leg being ridden: solid behind the bike, dotted ahead.
    if (day2.stops.length) for (let i = 1; i < day2.stops.length; i++) { const q = wayTo(day2.stops[i - 1][1], day2.stops[i][1]); if (q) { c.globalAlpha = i <= day2.at ? 0.95 : 0.5; for (let d = 0; d < q.all * k; d += i <= day2.at ? 3.4 : 7) spot(along(q, d / (q.all * k)), i <= day2.at ? 2 : 1.7, i <= day2.at ? "#e5342b" : inkM); } }
    c.globalAlpha = 1;
    if (trip) { if (day2.stops.length) for (let d = 0; d < trip.way.all * k; d += 3) spot(along(trip.way, d / (trip.way.all * k)), 3.4, back); for (const [a, b, col, rad, gap] of [[0, trip.e, "#e5342b", 2.4, 3], [trip.e, 1, inkM, 1.8, 7]]) for (let d = a * trip.way.all * k; d < b * trip.way.all * k; d += gap) spot(along(trip.way, d / (trip.way.all * k)), rad, col); }
    else if (trail && !day2.stops.length) { c.globalAlpha = 0.6; for (let d = 0; d < trail.all * k; d += 5) spot(along(trail, d / (trail.all * k)), 1.9, "#e5342b"); c.globalAlpha = 1; }
    const ringed = (q, rad, fill) => { spot(q, rad + 2.4, back); c.fillStyle = fill; c.strokeStyle = inkM; c.lineWidth = 1.8; c.beginPath(); c.arc(X(q), Y(q), rad, 0, TAU); c.fill(); c.stroke(); };
    for (const p of [...D.places].sort((a, b) => a.been - b.been)) if (visible(p) || (day2.plan === "all" && p.id === shown)) ringed(M.at[p.id], (p.been ? 7 : 5) + (p.id === shown ? 3 + sin(t * 4) * 0.8 : 0), p.been ? KIND[p.kind] : back);
    day2.stops.forEach(([, id], i) => { const on = i === day2.at, q = M.at[id]; ringed(q, on ? 12 + sin(t * 4) * 0.8 : 9.5, i < day2.at ? "#e5342b" : on ? "#ffcd1f" : back); c.font = `700 ${on ? 13 : 12}px "Mona Sans", system-ui, sans-serif`; c.fillStyle = i < day2.at ? "#fff" : on ? "#271c00" : inkM; c.fillText(i + 1, X(q), Y(q) + 0.5); });
    const s = w < 700 ? 2.5 : 3.1; if (Math.abs(pos[2]) > 0.05) face2 = pos[2] < 0 ? -1 : 1;
    bike((x, y, col, rad) => { c.fillStyle = col; c.beginPath(); c.arc(x * s, y * s, rad * s, 0, TAU); c.fill(); }, X(pos) / s, (Y(pos) - (trip ? 0 : day2.stops.length ? 13 : 9)) / s, { go: trip ? trip.e * trip.way.all * k / s : 0, face: face2, size: 1, halo: "#ffffff", umbrella: wet ? 1 : 0 });
  });

  // The card.
  const link = (p) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${p.name.replace(/, .*/, "")} Amsterdam`);
  const words = () => {
    const p = PLACE[shown]; if (!p) return; const riding = trip?.to === shown, w = riding ? trip.way : null, when = day2.stops[day2.at]?.[0];
    const tag = when ? `${when} · ${day2.at + 1} of ${day2.stops.length}` : `${p.sight ? "Landmark" : p.been ? D.kinds[p.kind] : "Not tried yet"} · ${p.where}${p.stars ? ` · ${"★".repeat(p.stars)}${"☆".repeat(5 - p.stars)}` : ""}`;
    const leg = words.leg && words.leg.to === shown ? words.leg : null;
    $("told").innerHTML = `<p class="soft">${tag}</p><h3>${p.name}</h3><p>${p.line}</p>${leg ? `<p class="trip">${leg.way.min} ${leg.way.min === 1 ? "minute" : "minutes"} by bike from ${PLACE[leg.from]?.name ?? "Centraal"}, ${leg.way.km.toFixed(1)} km.</p>` : ""}<div class="row"><a class="btn" href="${link(p)}" target="_blank" rel="noopener">Google Maps</a>${day2.stops.length ? "" : `<button type="button" class="btn" data-near>What’s nearby?</button>`}</div>`;
  };
  const card = (id) => {
    const cv = $("scene"); if (shown !== id || !moving.has(cv)) { forget(cv); const m = picture(cv, PLACE[id].scene); m.t = 0.4; m.seen = true; still(m); }
    shown = id; words();
    for (const b of all("#names [data-place]")) { const on = b.dataset.place === id; b.setAttribute("aria-pressed", on); if (on && !b.hidden) $("names").scrollTo({ left: b.offsetLeft - ($("names").clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" }); }
  };
  const ride = (id, quick = false) => {
    if (!M?.at[id]) { if (PLACE[id]) card(id); return; }
    if (trip) { here = trip.to; trip = null; } cam.go = true; const way = id === here ? null : wayTo(here, id); words.leg = way ? { from: here, to: id, way } : null; trail = null;
    if (way && !quick) trip = { from: here, to: id, way, u: 0, e: 0, secs: clamp(1 + way.min * 0.13, 1.3, 3.2) }; else here = id;
    card(id); calm.matches ? redraw() : wake();
  };

  // A day: its stops on the map, and a bar to play it.
  const segments = () => { const list = $("segs").children; for (let i = 0; i < list.length; i++) { const v = i < day2.at ? 1 : i > day2.at ? 0 : day2.playing ? (trip ? 0.35 * trip.u : 0.35 + 0.65 * clamp(day2.wait / STAY)) : 0.35; list[i].firstChild.style.setProperty("--p", v.toFixed(3)); } };
  const setPlaying = (on) => { day2.playing = on && !calm.matches; day2.wait = 0; const b = $("play"); b.setAttribute("aria-pressed", day2.playing); b.querySelector("path").setAttribute("d", day2.playing ? "M2.5 1h3.4v12H2.5zM8.1 1h3.4v12H8.1z" : "M3 .8 13 7 3 13.2z"); b.querySelector("span").textContent = day2.playing ? "Pause" : day2.at ? "Go on" : "Ride it"; wake(); };
  const goStop = (i, quick = false) => { day2.at = clamp(i, 0, day2.stops.length - 1); day2.wait = 0; ride(day2.stops[day2.at][1], quick); segments(); };
  const showPlan = (id, i = 0) => {
    const plan = D.plans.find((p) => p.id === id); day2.plan = plan ? id : "all"; day2.i = i; day2.stops = []; day2.at = 0; setPlaying(false);
    for (const b of all("#modes [data-plan]")) b.setAttribute("aria-selected", b.dataset.plan === day2.plan);
    $("browse").hidden = !!plan; $("bar2").hidden = true; $("plan").hidden = !plan; $("deck").hidden = false;
    if (!plan) { trail = null; words(); redraw(); return; }
    const d = plan.days[i], tabs = plan.days.length > 1 ? `<div class="row" role="group" aria-label="Which day">${plan.days.map((x, n) => `<button type="button" class="btn" data-day="${n}" aria-pressed="${n === i}">Day ${n + 1}</button>`).join("")}</div>` : `<p class="lead">${plan.line}</p>`;
    if (d.out) { $("deck").hidden = true; const o = { spring: "The tulip fields", summer: "Lakes, by bike", autumn: "Waterland", winter: "Lights on the canals" }[season]; $("plan").innerHTML = `${tabs}<p><b>${d.title}.</b> In ${season} I would pick this: ${o.toLowerCase()}.</p><div class="row"><a class="btn" href="#out">Show me</a></div>`; return; }
    day2.stops = d.stops.filter(([, , only]) => !only || (only === "rain") === wet);
    let km = 0, min = 0; day2.stops.slice(1).forEach(([, b], n) => { const w = wayTo(day2.stops[n][1], b); if (w) { km += w.km; min += w.min; } });
    $("plan").innerHTML = `${tabs}<p><b>${d.title}.</b> ${day2.stops.length} stops, ${min} minutes on the bike, ${km.toFixed(1)} km.${wet ? " This is the version for rain." : ""}</p>`;
    $("segs").innerHTML = day2.stops.map(([, p], n) => `<button type="button" data-stop="${n}" aria-label="${n + 1}. ${PLACE[p].name}"><i></i></button>`).join("");
    $("bar2").hidden = false; goStop(0, true); setPlaying(false);
  };
  const refresh = () => { if (day2.plan === "all") redraw(); else showPlan(day2.plan, day2.i); };
  $("modes").addEventListener("click", (e) => { const b = e.target.closest("[data-plan]"); if (b && M) showPlan(b.dataset.plan); });
  $("plan").addEventListener("click", (e) => { const b = e.target.closest("[data-day]"); if (b) showPlan(day2.plan, +b.dataset.day); });
  $("segs").addEventListener("click", (e) => { const b = e.target.closest("[data-stop]"); if (b) goStop(+b.dataset.stop); });
  $("play").addEventListener("click", () => { if (day2.playing) { setPlaying(false); return; } const end = day2.at >= day2.stops.length - 1; if (calm.matches) { goStop(end ? 0 : day2.at + 1); return; } setPlaying(true); goStop(end ? 0 : day2.at + 1); });
  $("next").addEventListener("click", () => goStop((day2.at + 1) % day2.stops.length)); $("prev").addEventListener("click", () => goStop(day2.at - 1));

  const seen = new Set();
  $("told").addEventListener("click", (e) => { if (!e.target.closest("[data-near]") || !M) return; const o = M.at[here], n = D.places.filter((p) => p.id !== here && p.been).sort((a, b) => Math.hypot(M.at[a.id][0] - o[0], M.at[a.id][1] - o[1]) - Math.hypot(M.at[b.id][0] - o[0], M.at[b.id][1] - o[1])), fresh = n.find((p) => !seen.has(p.id)) ?? n[0]; seen.add(here).add(fresh.id); ride(fresh.id); });
  $("names").addEventListener("click", (e) => { const b = e.target.closest("[data-place]"); if (b) { ride(b.dataset.place); inView(); } });
  $("kinds").addEventListener("click", (e) => { const b = e.target.closest("[data-kind]"); if (!b) return; show = b.dataset.kind; for (const x of all("#kinds button")) x.setAttribute("aria-pressed", x === b); for (const x of all("#names [data-place]")) x.hidden = show !== "all" && x.dataset.of !== show; $("names").scrollTo({ left: 0 }); redraw(); });
  // Only scroll when the map really can't be seen.
  const inView = () => { const q = $("map").getBoundingClientRect(); if (q.bottom < 170 || q.top > innerHeight - 170) document.querySelector(".mapbox").scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); };
  document.addEventListener("click", (e) => { const go = e.target.closest("[data-go]"); if (!go) return; if (day2.plan !== "all") showPlan("all"); ride(go.dataset.go); inView(); });
  const map = $("map");
  map.addEventListener("pointerdown", (e) => { pan = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, on: false, id: e.pointerId }; });
  map.addEventListener("pointermove", (e) => { if (!pan || pan.id !== e.pointerId || !M) return; const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (!pan.on && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy))) return; pan.on = true; cam.go = false; map.setPointerCapture?.(e.pointerId); const w = map.clientWidth, h = map.clientHeight, { W, H } = world(w, h); cam.x = clamp(pan.cx - dx / Math.max(1, W - w)); cam.y = clamp(pan.cy - dy / Math.max(1, H - h)); redraw(); });
  map.addEventListener("pointerup", (e) => {
    const was = pan; pan = null; if (!was || was.on || !at0) return;
    const q = map.getBoundingClientRect(), { ox, oy, k } = at0, near = (id) => Math.hypot(ox + M.at[id][0] * k - (e.clientX - q.left), oy + M.at[id][1] * k - (e.clientY - q.top));
    if (day2.stops.length) { const [d, i] = day2.stops.map(([, id], i) => [near(id), i]).sort((a, b) => a[0] - b[0])[0]; if (d < 30) goStop(i); return; }
    const [d, p] = D.places.filter(visible).map((p) => [near(p.id), p]).sort((a, b) => a[0] - b[0])[0] ?? [99]; if (d < 30) ride(p.id);
  });
  map.addEventListener("pointercancel", () => { pan = null; });
  card("sense");
  fetch(D.map).then((x) => { if (!x.ok) throw new Error(x.status); return x.json(); }).then((m) => { M = m; here = "sense"; startMap(); })
    .catch(() => { map.closest(".where").hidden = true; $("modes").hidden = true; }); // the names and the cards still work

  // ---------- the low bridge ----------
  let sail = 0, low = 0, lowTo = 0, hats = 0, off = [], passed = -1;
  const GAP = 74, duck = () => { lowTo = 1; clearTimeout(duck.t); duck.t = setTimeout(() => { lowTo = 0; }, 1500); wake(); };
  $("duck").addEventListener("click", duck);
  move($("canal"), (w) => clamp(w * 0.6, 230, 400), (c, w, h, t, dt) => {
    const H = 36, u = h / H, W = w / u, bx = Math.min(W * 0.36, 26), put = (x, y, col, k, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x * u, y * u, k * u, 0, TAU); c.fill(); c.globalAlpha = 1; };
    sail += dt * 8; low = lerp(low, lowTo, 1 - Math.exp(-14 * dt));
    const night = season === "winter", air = night ? "#1b1442" : D.seasons[season].day; c.fillStyle = air; c.fillRect(0, 0, w, h);
    for (let i = -1; i < W / 8 + 1; i++) { const n = i + Math.floor(sail * 0.4 / 8), x = i * 8 - sail * 0.4 % 8, hh = 9 + ((n * 5) % 6 + 6) % 6, col = mix(["#1d6b4f", "#a63a1a", "#1b3c9c", "#6b3f86", "#271c00"][((n * 2) % 5 + 5) % 5], "#0e0a24", night ? 0.5 : 0); for (let a = 0; a < 7; a++) for (let y = 17 - hh - (a > 0 && a < 6 ? 1 : 0) - (a > 1 && a < 5 ? 1 : 0); y < 17; y++) put(x + a + 0.5, y + 0.5, a % 2 && y % 4 === 2 && y < 15 ? (night ? "#ffe27a" : "#fff3dc") : col, 0.47); }
    c.fillStyle = mix("#b8705a", air, night ? 0.5 : 0.1); c.fillRect(0, 17 * u, w, 3 * u); c.fillStyle = night ? "#241c5c" : "#2b7fae"; c.fillRect(0, 20 * u, w, h);
    for (let y = 21; y < H; y++) for (let x = 0; x < W; x += 1) put(x + 0.5, y, night ? "#5a52b8" : "#7cc4e4", 0.3, 0.3 + 0.3 * sin((x + sail) * 0.7 + y * 1.5 + t * 1.6));
    const n0 = Math.floor((sail - 20) / GAP), bridges = [n0, n0 + 1, n0 + 2].map((n) => ({ n, x: n * GAP + 70 - sail }));
    const arch = (x, front) => { for (let a = -15; a <= 15; a++) { const top = 13.4 + (a / 15) ** 2 * 3, hole = Math.abs(a) < 11 ? 25.4 - Math.sqrt(1 - (a / 11) ** 2) * 6.6 : 99; for (let y = top; y < (front ? Math.min(hole, 27) : top + 1); y += 0.86) put(x + a, y, (Math.round(y) + a) % 3 ? (night ? "#6a5a8c" : "#d9b48a") : night ? "#584a78" : "#c79c70", 0.52); } for (let a = -15; a <= 15; a += 1) put(x + a, 11.2 + (a / 15) ** 2 * 3, "#271c00", 0.24); for (let a = -15; a <= 15; a += 5) for (let k = 0; k < 4; k++) put(x + a, 11.6 + (a / 15) ** 2 * 3 + k * 0.6, "#271c00", 0.2); };
    boat((x, y, col, k) => put(x, y, col, k), bx, 29, { t, face: 1, night: +night, rain: 0, duck: low, size: 1.35 });
    for (const b of bridges) { arch(b.x, true); if (b.x < bx + 4 && b.n > passed) { passed = b.n; if (low < 0.5 && !calm.matches) { hats += 4; for (let i = 0; i < 4; i++) off.push({ x: bx - 6 + i * 3.4, y: 22, vx: -5 - i, vy: -9 - i * 1.3, c: ["#e5342b", "#ffcd1f", "#3fcf8a", "#ffa9c2"][i] }); $("hats").textContent = `Hats lost: ${hats}`; } else if (!calm.matches) $("hats").textContent = hats ? `Hats lost: ${hats}. Good duck.` : "Good duck."; } }
    off = off.filter((o) => o.y < 34 && o.x > -4); for (const o of off) { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 22 * dt; for (let i = -2; i <= 2; i++) put(o.x + i * 0.5, o.y, o.c, 0.4); for (let i = -1; i <= 1; i++) put(o.x + i * 0.5, o.y - 0.6, o.c, 0.42); }
    const next = Math.min(...bridges.map((b) => b.x - bx).filter((d) => d > 4)); $("duck").toggleAttribute("data-now", next < 26);
  });
  addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "d" && !e.metaKey && !e.ctrlKey && !e.target.closest?.("input, textarea")) duck(); });

  // ---------- the rest ----------
  for (const cv of all("#outlist canvas, .lessons canvas, #ai canvas")) picture(cv, cv.dataset.scene);
  $("aicopy").addEventListener("click", async (e) => {
    const b = e.currentTarget, was = b.textContent, get = () => fetch(b.dataset.text).then((x) => { if (!x.ok) throw new Error(x.status); return x.text(); }).then((x) => `This is Chitrak’s guide to Amsterdam. Ask me when I am coming, for how long and what I like, then plan my days with it.\n\n${x}`);
    // Safari only allows a copy that starts inside the tap, so it gets a promise.
    try { if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ "text/plain": get().then((x) => new Blob([x], { type: "text/plain" })) })]); else await navigator.clipboard.writeText(await get()); b.textContent = "Copied. Now paste it"; } catch { b.textContent = "That didn’t copy"; }
    setTimeout(() => { b.textContent = was; }, 3000);
  });
  $("copy").addEventListener("click", async (e) => { const b = e.currentTarget, url = location.origin + location.pathname; try { await navigator.clipboard.writeText(url); b.textContent = "Copied"; } catch { b.textContent = url; } setTimeout(() => { b.textContent = "Copy the link"; }, 2600); });
  dress(season);
}
