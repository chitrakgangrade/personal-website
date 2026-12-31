// The Amsterdam guide: the seasons, the bell, the map with the bike on it, the days, and the low bridge.
// Needs amsterdam.js (the canal scene, the bike and the boat) and ams-scenes.js (one picture per place). No libraries, nothing is sent anywhere.
{
  const $ = (id) => document.getElementById(id), all = (s, el = document) => [...el.querySelectorAll(s)];
  const D = JSON.parse($("ams-data").textContent), PLACE = Object.fromEntries(D.places.map((p) => [p.id, p]));
  const { clamp, lerp, mix, bike, boat } = AMS, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement;
  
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
    // Festivals too: the ones in this season go first, and none are hidden.
    for (const id of ["festlist", "festmini"]) { const fl = $(id); if (fl) for (const li of [...fl.children].sort((a, b) => (b.dataset.when === s) - (a.dataset.when === s))) fl.append(li); }
    if (M) showPlan(day2.plan, day2.i);
    redraw();
  };
  // A festival date that has passed turns into "every ..." (checked here too, since the page is only as fresh as its last build).
  { const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(new Date());
    for (const li of all("[data-was]")) { const d = li.querySelector(".fdate"); if (d) { const past = li.dataset.end && li.dataset.end < today; d.textContent = (past ? li.dataset.every || "Has been; no new date yet" : li.dataset.was) + (li.closest("#festmini") ? "." : ""); } } }
  $("seasons").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "wet") { wet = !wet; b.setAttribute("aria-pressed", wet); if (M) showPlan(day2.plan, day2.i); redraw(); return; }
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
  // What somebody saves stays on their own phone.
  const saved = (() => { let l = []; try { l = JSON.parse(localStorage.getItem("ams-saved")) || []; } catch { /* then it lasts as long as the page */ } l = l.filter((id) => PLACE[id]); return { all: () => l, has: (id) => l.includes(id), toggle: (id) => { l = l.includes(id) ? l.filter((x) => x !== id) : [...l, id]; try { localStorage.setItem("ams-saved", JSON.stringify(l)); } catch { /* fine */ } kept(); return l.includes(id); } }; })();
  const routes = () => D.plans[D.plans.length - 1].days.filter((d) => d.ride).map((d) => { const stops = d.stops.filter(([, , only]) => !only || (only === "rain") === wet).map(([when, id]) => ({ ...PLACE[id], when })); return { day: d.ride, title: d.title, stops, min: M ? stops.slice(1).reduce((n, p, i) => n + (wayTo(stops[i].id, p.id)?.min ?? 0), 0) : 40 }; });
  const look = () => ({ season, wet });
  const ride = (day) => { location.href = `${D.ride}?day=${day}&sky=${wet ? "rain" : { spring: "spring", summer: "sun", autumn: "evening", winter: "snow" }[season]}`; };
  const game = AMS_GAME.mount({ bell: sound, routes, ride, look, covered: () => !$("sheet").hidden }); let rung = -9999;
  $("toplay").addEventListener("click", () => game.open());
  const ring = () => {
    ding = laneT; sound();
    const now = performance.now(); if (now - rung < 900) { rung = -9999; setTimeout(() => game.open(), 260); return; } rung = now; // twice quickly opens the game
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

  // ---------- the map ----------
  let M = null, land = {};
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
    const key = `${W} ${dark}`; if (land[key]) return land[key];
    const cv = document.createElement("canvas"), k = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d"), wa = M.bitsW ??= bits(M.water), pk = M.bitsP ??= bits(M.park);
    cv.width = W * k; cv.height = H * k; c.scale(k, k); c.fillStyle = dark ? "#171038" : "#fff3dc"; c.fillRect(0, 0, W, H);
    const cell = W > 900 ? 4.2 : 3.2, cols = Math.floor(W / cell), rows = Math.floor(H / cell), at = (b, x, y) => { const i = y * M.w + x; return b[i >> 3] >> (i & 7) & 1; };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const x0 = Math.floor(x / cols * M.w), x1 = Math.max(x0 + 1, Math.floor((x + 1) / cols * M.w)), y0 = Math.floor(y / rows * M.h), y1 = Math.max(y0 + 1, Math.floor((y + 1) / rows * M.h)); let a = 0, b = 0, n = 0;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { a += at(wa, i, j); b += at(pk, i, j); n++; }
      const wetness = a / n, green = b / n; c.fillStyle = wetness > 0.24 ? (dark ? "#4d6fe0" : "#2f7fd6") : green > 0.4 ? (dark ? "#2f8f6b" : "#6fcf7f") : dark ? "#2a2160" : "#f0dfbb";
      c.beginPath(); c.arc((x + 0.5) * cell, (y + 0.5) * cell, (wetness > 0.24 ? lerp(0.36, 0.52, wetness) : green > 0.4 ? 0.44 : 0.2) * cell, 0, TAU); c.fill();
    }
    if (Object.keys(land).length > 5) land = {}; return (land[key] = cv);
  };
  // A map with a bike on it. `pins` are [place, label], `at` is the pin that is lit, and the bike rides from pin to pin.
  const rider = (cv, { tall, zoom, low = 0.46 }) => {
    const me = { here: "centraal", trip: null, trail: null, pins: [], at: 0, face: 1, tick: null, done: null, cam: { x: 0.3, y: 0.4, go: true } }, cam = me.cam; let pan = null, view = null;
    const world = (w, h) => { const W = Math.round(Math.max(w * (w < 700 ? zoom : 1.12), h * 1.15 * M.w / M.h)); return { W, H: Math.round(W * M.h / M.w), k: W / M.w }; };
    me.go = (id, quick = false) => {
      if (!M?.at[id]) return null; if (me.trip) { me.here = me.trip.to; me.trip = null; } cam.go = true; me.trail = null;
      const way = id === me.here ? null : wayTo(me.here, id), leg = way ? { from: me.here, to: id, way } : null;
      if (way && !quick) me.trip = { ...leg, u: 0, e: 0, secs: clamp(1 + way.min * 0.13, 1.3, 3.2) }; else { me.here = id; me.done?.(); }
      calm.matches ? redraw() : wake(); return leg;
    };
    me.start = () => move(cv, tall, (c, w, h, t, dt) => {
      const { W, H, k } = world(w, h), dark = season === "winter"; let pos = [...M.at[me.here], 0], trip = me.trip;
      if (trip) { trip.u = calm.matches ? 1 : Math.min(1, trip.u + dt / trip.secs); const e = trip.u < 0.5 ? 2 * trip.u ** 2 : 1 - 2 * (1 - trip.u) ** 2; pos = along(trip.way, e); trip.e = e; if (trip.u >= 1) { me.here = trip.to; me.trail = trip.way; me.trip = null; me.done?.(); } }
      me.tick?.(dt); trip = me.trip; // the day may just have set off for the next stop
      if (cam.go && !pan) { const ax = clamp((pos[0] * k - w / 2) / Math.max(1, W - w)), ay = clamp((pos[1] * k - h * low) / Math.max(1, H - h)), q = calm.matches ? 1 : 1 - Math.exp(-3.4 * dt); cam.x = lerp(cam.x, ax, q); cam.y = lerp(cam.y, ay, q); }
      const ox = -cam.x * (W - w), oy = -cam.y * (H - h); view = { ox, oy, k };
      const X = (p) => ox + p[0] * k, Y = (p) => oy + p[1] * k, inkM = dark ? "#f6f0ff" : "#271c00", back = dark ? "#171038" : "#fff3dc", spot = (q, rad, col) => { c.fillStyle = col; c.beginPath(); c.arc(X(q), Y(q), rad, 0, TAU); c.fill(); }, path = (q, a, b, rad, col, gap) => { for (let d = a * q.all * k; d < b * q.all * k; d += gap) spot(along(q, d / (q.all * k)), rad, col); };
      c.globalAlpha = 1; c.drawImage(ground(W, H, dark), ox, oy, W, H); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      for (const [n, x, y, kind] of NAMES) { c.font = `640 ${w < 700 ? 13 : 16}px "Mona Sans", system-ui, sans-serif`; c.lineWidth = 5; c.strokeStyle = kind === 1 ? (dark ? "#4d6fe0" : "#2f7fd6") : back; c.strokeText(n, ox + x * k, oy + y * k); c.fillStyle = kind === 1 ? "#fff" : inkM; c.fillText(n, ox + x * k, oy + y * k); }
      // The whole day first, faintly; then the leg being ridden: solid behind the bike, dotted ahead.
      for (let i = 1; i < me.pins.length; i++) { const q = wayTo(me.pins[i - 1][0], me.pins[i][0]); if (!q) continue; const past = i <= me.at; c.globalAlpha = past ? 0.95 : 0.5; path(q, 0, 1, past ? 2 : 1.7, past ? "#e5342b" : inkM, past ? 3.4 : 7); } c.globalAlpha = 1;
      if (me.trip) { if (me.pins.length > 1) path(trip.way, 0, 1, 3.4, back, 3); path(trip.way, 0, trip.e, 2.4, "#e5342b", 3); path(trip.way, trip.e, 1, 1.8, inkM, 7); } else if (me.trail && me.pins.length < 2) { c.globalAlpha = 0.6; path(me.trail, 0, 1, 1.9, "#e5342b", 5); c.globalAlpha = 1; }
      me.pins.forEach(([id, label], i) => { const on = i === me.at, past = i < me.at, q = M.at[id], rad = on ? 12 + sin(t * 4) * 0.8 : 9.5; spot(q, rad + 2.4, back); c.fillStyle = past ? "#e5342b" : on ? "#ffcd1f" : back; c.strokeStyle = inkM; c.lineWidth = 1.8; c.beginPath(); c.arc(X(q), Y(q), rad, 0, TAU); c.fill(); c.stroke(); if (label) { c.font = `700 ${on ? 13 : 12}px "Mona Sans", system-ui, sans-serif`; c.fillStyle = past ? "#fff" : on ? "#271c00" : inkM; c.fillText(label, X(q), Y(q) + 0.5); } });
      const s = w < 700 ? 2.5 : 3.1; if (Math.abs(pos[2]) > 0.05) me.face = pos[2] < 0 ? -1 : 1;
      bike((x, y, col, rad) => { c.fillStyle = col; c.beginPath(); c.arc(x * s, y * s, rad * s, 0, TAU); c.fill(); }, X(pos) / s, (Y(pos) - (me.trip ? 0 : 13)) / s, { go: me.trip ? trip.e * trip.way.all * k / s : 0, face: me.face, size: 1, halo: "#ffffff", umbrella: wet ? 1 : 0 });
    });
    cv.addEventListener("pointerdown", (e) => { pan = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, on: false, id: e.pointerId }; });
    cv.addEventListener("pointermove", (e) => { if (!pan || pan.id !== e.pointerId || !M) return; const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (!pan.on && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy))) return; pan.on = true; cam.go = false; cv.setPointerCapture?.(e.pointerId); const w = cv.clientWidth, h = cv.clientHeight, { W, H } = world(w, h); cam.x = clamp(pan.cx - dx / Math.max(1, W - w)); cam.y = clamp(pan.cy - dy / Math.max(1, H - h)); redraw(); });
    cv.addEventListener("pointerup", (e) => { const was = pan; pan = null; if (!was || was.on || !view || !me.pins.length) return; const q = cv.getBoundingClientRect(), [d, i] = me.pins.map(([id], i) => [Math.hypot(view.ox + M.at[id][0] * view.k - (e.clientX - q.left), view.oy + M.at[id][1] * view.k - (e.clientY - q.top)), i]).sort((a, b) => a[0] - b[0])[0]; if (d < 30) me.tapped?.(i); });
    cv.addEventListener("pointercancel", () => { pan = null; });
    return me;
  };
  const link = (p) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${p.name.replace(/, .*/, "")} Amsterdam`);
  const mins = (w) => `${w.min} ${w.min === 1 ? "minute" : "minutes"}`;

  // ---------- a day ----------
  // Its stops on the map, and a bar to play them. The picture changes at once; the bike catches up.
  const day2 = { plan: "one", i: 0, stops: [], playing: false, wait: 0 }, REST = 4.2; // seconds at each stop
  const A = rider($("map"), { tall: (w) => (w < 700 ? 278 : Math.min(620, w * 0.78)), zoom: 1.7 });
  const show = (id, leg) => {
    const p = PLACE[id], cv = $("scene"); forget(cv); const m = picture(cv, p.scene); m.t = 0.4; m.seen = true; still(m); $("more").dataset.place = id;
    $("told").innerHTML = `<p class="soft">${day2.stops[A.at][0]} · ${A.at + 1} of ${day2.stops.length}</p><h3>${p.name}</h3><p>${p.line}</p>${leg ? `<p class="trip">${mins(leg.way)} by bike from ${PLACE[leg.from]?.name ?? "Centraal"}, ${leg.way.km.toFixed(1)} km.</p>` : ""}<div class="row"><a class="btn" href="#${id}" data-place="${id}">More about it</a></div>`;
  };
  const segments = () => { const list = $("segs").children; for (let i = 0; i < list.length; i++) { const v = i < A.at ? 1 : i > A.at ? 0 : day2.playing ? (A.trip ? 0.35 * A.trip.u : 0.35 + 0.65 * clamp(day2.wait / REST)) : 0.35; list[i].firstChild.style.setProperty("--p", v.toFixed(3)); } };
  const setPlaying = (on) => { day2.playing = on && !calm.matches; day2.wait = 0; const b = $("play"); b.setAttribute("aria-pressed", day2.playing); b.querySelector("path").setAttribute("d", day2.playing ? "M2.5 1h3.4v12H2.5zM8.1 1h3.4v12H8.1z" : "M3 .8 13 7 3 13.2z"); b.querySelector("span").textContent = day2.playing ? "Pause" : A.at ? "Go on" : "Ride it"; wake(); };
  const goStop = (i, quick = false) => { A.at = clamp(i, 0, day2.stops.length - 1); day2.wait = 0; const id = day2.stops[A.at][1]; show(id, A.go(id, quick)); segments(); };
  A.tapped = (i) => goStop(i);
  A.tick = (dt) => { if (!A.trip && day2.playing) { day2.wait += dt; if (day2.wait >= REST) { if (A.at < day2.stops.length - 1) goStop(A.at + 1); else setPlaying(false); } } segments(); };
  function showPlan(id, i = 0) {
    const plan = D.plans.find((p) => p.id === id), d = plan.days[i]; day2.plan = id; day2.i = i; A.at = 0;
    for (const b of all("#modes [data-plan]")) b.setAttribute("aria-selected", b.dataset.plan === id);
    const tabs = plan.days.length > 1 ? `<div class="row" role="group" aria-label="Which day">${plan.days.map((x, n) => `<button type="button" class="btn" data-day="${n}" aria-pressed="${n === i}">Day ${n + 1}</button>`).join("")}</div>` : `<p>${plan.line}</p>`;
    $("deck").hidden = !!d.out;
    if (d.out) { setPlaying(false); const o = { spring: "The tulip fields", summer: "Lakes, by bike", autumn: "Waterland", winter: "Lights on the canals" }[season]; $("plan").innerHTML = `${tabs}<p><b>${d.title}.</b> In ${season} I would pick this: ${o.toLowerCase()}.</p><div class="row"><a class="btn" href="#out">Show me</a></div>`; return; }
    day2.stops = d.stops.filter(([, , only]) => !only || (only === "rain") === wet); A.pins = day2.stops.map(([, p], n) => [p, n + 1]);
    let km = 0, min = 0; day2.stops.slice(1).forEach(([, b], n) => { const w = wayTo(day2.stops[n][1], b); if (w) { km += w.km; min += w.min; } });
    $("plan").innerHTML = `${tabs}<p><b>${d.title}.</b> ${day2.stops.length} stops, ${min} minutes on the bike, ${km.toFixed(1)} km.${wet ? " This is the version for rain." : ""}</p><div class="row"><button type="button" class="btn go" id="real">Ride the real streets</button></div>`;
    $("segs").innerHTML = day2.stops.map(([, p], n) => `<button type="button" data-stop="${n}" aria-label="${n + 1}. ${PLACE[p].name}"><i></i></button>`).join("");
    goStop(0, true); setPlaying(false);
  }
  $("modes").addEventListener("click", (e) => { const b = e.target.closest("[data-plan]"); if (b && M) showPlan(b.dataset.plan); });
  $("plan").addEventListener("click", (e) => { if (e.target.closest("#real")) { ride(D.plans[D.plans.length - 1].days[day2.i].ride); return; } const b = e.target.closest("[data-day]"); if (b) showPlan(day2.plan, +b.dataset.day); });
  $("segs").addEventListener("click", (e) => { const b = e.target.closest("[data-stop]"); if (b) goStop(+b.dataset.stop); });
  $("play").addEventListener("click", () => { if (day2.playing) { setPlaying(false); return; } const end = A.at >= day2.stops.length - 1, to = end ? 0 : A.at + 1; if (!calm.matches) setPlaying(true); goStop(to); });
  $("next").addEventListener("click", () => goStop((A.at + 1) % day2.stops.length)); $("prev").addEventListener("click", () => goStop(A.at - 1));
  $("more").addEventListener("click", () => openPlace($("more").dataset.place));

  // ---------- the gallery ----------
  const tile = (p, note) => `<a class="pick" href="#${p.id}" data-place="${p.id}"><canvas data-scene="${p.scene}" aria-hidden="true"></canvas><b>${p.name}</b><span>${note ?? `${D.kinds[p.kind]} · ${p.where}`}</span></a>`;
  const fill = (box, html) => { for (const cv of all("canvas", box)) forget(cv); box.innerHTML = html; for (const cv of all("canvas", box)) picture(cv, cv.dataset.scene); box.scrollLeft = 0; };
  function kept() { const l = saved.all(); $("kept").hidden = !l.length; fill($("kept").querySelector(".cards"), l.map((id) => tile(PLACE[id])).join("")); }
  let kind = "all", spotMe = null;
  const crow = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * 17; // metres, near enough
  const sift = () => {
    for (const b of all("#kinds [data-kind]")) b.setAttribute("aria-pressed", b.dataset.kind === kind);
    for (const a of all(".area[data-area]")) { let n = 0; for (const p of all(".pick", a)) { p.hidden = kind !== "all" && p.dataset.of !== kind; n += !p.hidden; } a.hidden = !n; a.querySelector("small").textContent = n; a.querySelector(".cards").scrollLeft = 0; }
    $("near").setAttribute("aria-pressed", !!spotMe); $("nearest").hidden = !spotMe;
    if (spotMe) { const l = D.places.filter((p) => kind === "all" || p.kind === kind).map((p) => [crow(M.at[p.id], spotMe), p]).sort((a, b) => a[0] - b[0]).slice(0, 8); fill($("nearest").querySelector(".cards"), l.map(([m, p]) => tile(p, `${D.kinds[p.kind]} · about ${Math.max(1, Math.round(m * 1.35 / 250))} min by bike`)).join("")); }
    redraw();
  };
  $("kinds").addEventListener("click", (e) => { const b = e.target.closest("[data-kind]"); if (b) { kind = b.dataset.kind; sift(); } });
  $("near").addEventListener("click", () => {
    const say = (x) => { $("nearsay").textContent = x; }; if (spotMe) { spotMe = null; say(""); sift(); return; } if (!navigator.geolocation || !M) { say("Your browser won’t say where you are."); return; }
    say("Looking for you. Your location stays on your phone.");
    navigator.geolocation.getCurrentPosition(({ coords: q }) => {
      const km = Math.hypot((q.longitude - 4.9003) * 68, (q.latitude - 52.3787) * 111.3); if (km > 12) { say(`You are about ${Math.round(km).toLocaleString("en")} km away. Come here first.`); return; }
      const [x0, x1, y0, y1] = M.box; spotMe = [(q.longitude - x0) / (x1 - x0) * M.w, (y1 - q.latitude) / (y1 - y0) * M.h]; say(""); sift();
    }, () => say("No problem. Pick a part of town instead."), { timeout: 9000, maximumAge: 120000 });
  });
  document.addEventListener("click", (e) => { const go = e.target.closest("[data-go]"); if (!go) return; kind = "all"; sift(); $(`area-${go.dataset.go}`).scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); });

  // ---------- one place ----------
  // Its own page inside the page, with its own address, so it can be sent and the back button works.
  const B = rider($("s-map"), { tall: (w) => (w < 700 ? 230 : 320), zoom: 1.9, low: 0.56 }); let lastPlace = null, opener = null; const order = D.areas.flatMap((a) => a.ids);
  // The extra details stay folded until asked for, and the whole block is hidden for a place that has none.
  const tips = (p) => {
    const box = $("s-tips"), list = $("s-tiplist"); list.textContent = ""; box.open = false; box.hidden = !(p.tips && p.tips.length);
    for (const [k, v] of p.tips || []) { const row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = k; dd.textContent = v; row.append(dt, dd); list.append(row); }
  };
  const paintPlace = (id) => {
    const p = PLACE[id], cv = $("s-scene"); forget(cv); const m = picture(cv, p.scene); m.t = 0.4; m.seen = true; $("sheet").scrollTop = 0; still(m);
    $("s-tag").textContent = `${D.kinds[p.kind]} · ${p.where}${p.stars ? ` · ${"★".repeat(p.stars)}${"☆".repeat(5 - p.stars)} from me` : ""}${p.mine ? ` · ${p.mine}` : ""}`; $("s-name").textContent = p.name; $("s-line").textContent = p.line; tips(p); $("s-maps").href = link(p); document.title = `${p.name} | Coming to Amsterdam?`;
    heart(id); B.pins = [[id, ""]]; B.at = 0; const leg = M ? (B.here === id ? null : B.go(id)) : null; $("s-trip").textContent = leg ? `${mins(leg.way)} by bike from ${PLACE[leg.from]?.name ?? "Centraal"}, ${leg.way.km.toFixed(1)} km.` : "";
    if (M) fill($("s-near"), D.places.filter((q) => q.id !== id && q.id !== lastPlace).map((q) => [wayTo(id, q.id), q]).filter(([w]) => w).sort((a, b) => a[0].km - b[0].km).slice(0, 6).map(([w, q]) => tile(q, `${D.kinds[q.kind]} · ${mins(w)} by bike`)).join(""));
    lastPlace = id;
  };
  const sync = () => {
    const id = location.hash.slice(1), box = $("sheet"), on = !!PLACE[id];
    if (on) { const first = box.hidden; if (first) { opener = document.activeElement; box.hidden = false; root.style.overflow = "hidden"; setPlaying(false); } paintPlace(id); $("s-name").focus({ preventScroll: true }); }
    else if (!box.hidden) { box.hidden = true; root.style.overflow = game.isOpen() ? "hidden" : ""; for (const x of [$("s-scene"), ...all("#s-near canvas")]) forget(x); lastPlace = null; document.title = title0; opener?.focus?.({ preventScroll: true }); }
    wake();
  };
  const title0 = document.title; let depth = 0;
  const openPlace = (id) => { if (location.hash === `#${id}`) return; history.pushState({ ams: ++depth }, "", `#${id}`); sync(); };
  const closePlace = () => { if (depth > 0) { const n = depth; depth = 0; history.go(-n); } else { history.replaceState(null, "", location.pathname + location.search); sync(); } };
  document.addEventListener("click", (e) => { const a = e.target.closest("a[data-place]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openPlace(a.dataset.place); });
  addEventListener("popstate", () => { depth = history.state?.ams ?? 0; sync(); }); addEventListener("hashchange", sync);
  const heart = (id) => { $("s-save").setAttribute("aria-pressed", saved.has(id)); $("s-save").textContent = saved.has(id) ? "Saved" : "Save"; };
  $("s-save").addEventListener("click", () => { const id = location.hash.slice(1); saved.toggle(id); heart(id); });
  $("s-shut").addEventListener("click", closePlace); $("s-next").addEventListener("click", () => openPlace(order[(order.indexOf(location.hash.slice(1)) + 1) % order.length]));
  addEventListener("keydown", (e) => { if ($("sheet").hidden) return; if (e.key === "Escape") closePlace(); if (e.key === "Tab") { const f = all("a[href], button", $("sheet")), i = f.indexOf(document.activeElement), last = e.shiftKey ? i <= 0 : i === f.length - 1; if (last) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } });

  fetch(D.map).then((x) => { if (!x.ok) throw new Error(x.status); return x.json(); }).then((m) => { M = m; A.here = "sense"; A.start(); B.start(); showPlan("one"); if (PLACE[location.hash.slice(1)]) sync(); })
    .catch((e) => { console.error(e); $("ride").hidden = true; if (PLACE[location.hash.slice(1)]) sync(); }); // the gallery still works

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
  for (const cv of all("#outlist canvas, .lessons canvas, #ai canvas, .area[data-area] canvas")) picture(cv, cv.dataset.scene);
  $("aicopy").addEventListener("click", async (e) => {
    const b = e.currentTarget, was = b.textContent, get = () => fetch(b.dataset.text).then((x) => { if (!x.ok) throw new Error(x.status); return x.text(); }).then((x) => `This is Chitrak’s guide to Amsterdam. Ask me when I am coming, for how long and what I like, then plan my days with it.\n\n${x}`);
    // Safari only allows a copy that starts inside the tap, so it gets a promise.
    try { if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ "text/plain": get().then((x) => new Blob([x], { type: "text/plain" })) })]); else await navigator.clipboard.writeText(await get()); b.textContent = "Copied. Now paste it"; } catch { b.textContent = "That didn’t copy"; }
    setTimeout(() => { b.textContent = was; }, 3000);
  });
  $("copy").addEventListener("click", async (e) => { const b = e.currentTarget, url = location.origin + location.pathname; try { await navigator.clipboard.writeText(url); b.textContent = "Copied"; } catch { b.textContent = url; } setTimeout(() => { b.textContent = "Copy the link"; }, 2600); });
  dress(season); kept(); if (location.hash === "#play") game.open();
}
