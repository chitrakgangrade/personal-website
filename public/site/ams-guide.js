// The Amsterdam guide: the seasons, the bell, the map with the bike on it, the days, and the low bridge.
// Needs amsterdam.js (the canal scene, the bike and the boat) and ams-scenes.js (one picture per place). No libraries, nothing is sent anywhere.
{
  const $ = (id) => document.getElementById(id), all = (s, el = document) => [...el.querySelectorAll(s)];
  const D = JSON.parse($("ams-data").textContent), PLACE = Object.fromEntries(D.places.map((p) => [p.id, p]));
  const { clamp, lerp, mix, bike, boat } = AMS, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement;
  const KIND = { coffee: "#a8662a", eat: "#e5342b", drink: "#f0a51f", see: "#1b3c9c", sleep: "#7a4fc0", list: "#fff3dc" };
  const sleepFor = (ms) => new Promise((r) => setTimeout(r, ms));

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
  const picture = (cv, id) => move(cv, 7 / 12, (c, w, h, t) => AMS_SCENES.paint(c, id, w, h, t));

  // ---------- the season ----------
  let season = root.dataset.season, wet = false;
  const dress = (s) => {
    season = s; root.dataset.season = s; $("bar").content = D.seasons[s].bg;
    for (const b of all("#seasons [data-season]")) b.setAttribute("aria-pressed", b.dataset.season === s);
    for (const w of all(".when")) w.hidden = w.dataset.when !== s;
    // What suits the season comes first.
    const list = $("outlist"); for (const li of [...list.children].sort((a, b) => (b.dataset.when === s) - (a.dataset.when === s))) list.append(li);
    if ($("days").dataset.plan) showPlan($("days").dataset.plan);
    redraw();
  };
  $("seasons").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "wet") { wet = !wet; b.setAttribute("aria-pressed", wet); if ($("days").dataset.plan) showPlan($("days").dataset.plan); redraw(); return; }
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
  const ring = () => {
    ding = laneT;
    try { // two small notes, made here
      audio ??= new (window.AudioContext ?? window.webkitAudioContext)(); audio.resume?.();
      for (const [at, hz] of [[0, 2093], [0.13, 2637]]) { const o = audio.createOscillator(), g = audio.createGain(), s = audio.currentTime + at; o.type = "triangle"; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.16, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.6); o.connect(g).connect(audio.destination); o.start(s); o.stop(s + 0.65); }
    } catch { /* a silent bell still works */ }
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
  let M = null, land = null, cam = 0.42, camTo = null, here = "centraal", trip = null, show = "all", pan = null, shown = null, busy = 0;
  const NAMES = [["The IJ", 262, 52, 1], ["Jordaan", 112, 80], ["Noord", 262, 18], ["De Pijp", 186, 246], ["East", 305, 206], ["Vondelpark", 88, 206, 2], ["Centraal", 222, 92]];
  const bits = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
  const wayTo = (a, b) => { const f = M.way[`${a}-${b}`], r = M.way[`${b}-${a}`], w = f ?? r; if (!w) return null; const pts = []; for (let i = 0; i < w[2].length; i += 2) pts.push([w[2][i] / 2, w[2][i + 1] / 2]); if (!f) pts.reverse(); pts[0] = M.at[a]; pts[pts.length - 1] = M.at[b]; const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { km: w[0] / 1000, min: w[1], pts, len, all: len[len.length - 1] }; };
  const along = (w, u) => { const d = u * w.all; let i = 1; while (i < w.len.length - 1 && w.len[i] < d) i++; const k = (d - w.len[i - 1]) / ((w.len[i] - w.len[i - 1]) || 1); return [lerp(w.pts[i - 1][0], w.pts[i][0], k), lerp(w.pts[i - 1][1], w.pts[i][1], k), w.pts[i][0] - w.pts[i - 1][0]]; };
  // The ground: water and parks from OpenStreetMap, as dots. Drawn once for each size and mood, then reused.
  const ground = (W, H, dark) => {
    const key = `${W} ${dark}`; if (land?.key === key) return land.cv;
    const cv = document.createElement("canvas"), k = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d"), wa = M.bitsW ??= bits(M.water), pk = M.bitsP ??= bits(M.park);
    cv.width = W * k; cv.height = H * k; c.scale(k, k); c.fillStyle = dark ? "#171038" : "#fff3dc"; c.fillRect(0, 0, W, H);
    const cell = W > 900 ? 4.2 : 3.4, cols = Math.floor(W / cell), rows = Math.floor(H / cell), at = (b, x, y) => { const i = y * M.w + x; return b[i >> 3] >> (i & 7) & 1; };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const x0 = Math.floor(x / cols * M.w), x1 = Math.max(x0 + 1, Math.floor((x + 1) / cols * M.w)), y0 = Math.floor(y / rows * M.h), y1 = Math.max(y0 + 1, Math.floor((y + 1) / rows * M.h)); let a = 0, b = 0, n = 0;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { a += at(wa, i, j); b += at(pk, i, j); n++; }
      const wet = a / n, green = b / n; c.fillStyle = wet > 0.24 ? (dark ? "#4d6fe0" : "#2f7fd6") : green > 0.4 ? (dark ? "#2f8f6b" : "#6fcf7f") : dark ? "#2a2160" : "#f0dfbb";
      c.beginPath(); c.arc((x + 0.5) * cell, (y + 0.5) * cell, (wet > 0.24 ? lerp(0.36, 0.52, wet) : green > 0.4 ? 0.44 : 0.2) * cell, 0, TAU); c.fill();
    }
    land = { key, cv }; return cv;
  };
  const visible = (p) => (show === "all" ? true : show === "list" ? !p.been : p.been && p.kind === show);
  const size = (w) => (w < 700 ? 400 : Math.min(720, w * M.h / M.w));
  const mapView = (w, h) => { const W = Math.max(w, Math.round(h * M.w / M.h)); return { W, H: Math.round(W * M.h / M.w), k: W / M.w }; };
  const startMap = () => move($("map"), size, (c, w, h, t, dt) => {
    const { W, H, k } = mapView(w, h), dark = season === "winter";
    let pos = [...M.at[here], 1];
    if (trip) {
      trip.u = calm.matches ? 1 : Math.min(1, trip.u + dt / trip.secs); const e = trip.u < 0.5 ? 2 * trip.u ** 2 : 1 - 2 * (1 - trip.u) ** 2; pos = along(trip.way, e); trip.e = e;
      if (trip.u >= 1) { const done = trip; here = done.to; trip = null; arrived(done); }
    }
    const want = trip || camTo ? clamp((pos[0] * k - w / 2) / Math.max(1, W - w)) : null; if (want !== null && !pan) cam = calm.matches ? want : lerp(cam, want, 1 - Math.exp(-3.2 * dt)); if (camTo && Math.abs((want ?? cam) - cam) < 0.004) camTo = null;
    const ox = -cam * (W - w), oy = (h - H) / 2; startMap.at = { ox, oy, k };
    c.globalAlpha = 1; c.fillStyle = dark ? "#171038" : "#fff3dc"; c.fillRect(0, 0, w, h); c.drawImage(ground(W, H, dark), ox, oy, W, H);
    const X = (p) => ox + p[0] * k, Y = (p) => oy + p[1] * k, inkM = dark ? "#f6f0ff" : "#271c00", back = dark ? "#171038" : "#fff3dc";
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    for (const [n, x, y, kind] of NAMES) { c.font = `640 ${w < 700 ? 13 : 16}px "Mona Sans", system-ui, sans-serif`; c.lineWidth = 5; c.strokeStyle = kind === 1 ? (dark ? "#4d6fe0" : "#2f7fd6") : back; c.globalAlpha = kind ? 1 : 0.85; c.strokeText(n, ox + x * k, oy + y * k); c.fillStyle = kind === 1 ? "#fff" : inkM; c.fillText(n, ox + x * k, oy + y * k); }
    c.globalAlpha = 1;
    if (trip) { // the road: behind the bike it is solid, ahead of it dotted
      for (const [from, to, col, r, gap] of [[0, trip.e, "#e5342b", 2.3, 3], [trip.e, 1, inkM, 1.7, 7]]) for (let d = from * trip.way.all * k; d < to * trip.way.all * k; d += gap) { const q = along(trip.way, d / (trip.way.all * k)); c.fillStyle = col; c.beginPath(); c.arc(X(q), Y(q), r, 0, TAU); c.fill(); }
    } else if (startMap.trail) for (let d = 0; d < startMap.trail.all * k; d += 5) { const q = along(startMap.trail, d / (startMap.trail.all * k)); c.globalAlpha = 0.55; c.fillStyle = "#e5342b"; c.beginPath(); c.arc(X(q), Y(q), 1.8, 0, TAU); c.fill(); c.globalAlpha = 1; }
    for (const p of [...D.places].sort((a, b) => a.been - b.been)) {
      if (!visible(p) && p.id !== shown) continue; const q = M.at[p.id], on = p.id === shown || p.id === trip?.to, r = (p.been ? 7 : 5) + (on ? 3 + sin(t * 4) * 0.8 : 0);
      c.fillStyle = back; c.beginPath(); c.arc(X(q), Y(q), r + 2.4, 0, TAU); c.fill(); c.fillStyle = p.been ? KIND[p.kind] : back; c.strokeStyle = inkM; c.lineWidth = 1.8; c.beginPath(); c.arc(X(q), Y(q), r, 0, TAU); c.fill(); c.stroke();
    }
    const s = w < 700 ? 2.5 : 3.1, go = trip ? trip.e * trip.way.all * k / s : 0; if (Math.abs(pos[2]) > 0.05) startMap.face = pos[2] < 0 ? -1 : 1;
    bike((x, y, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(x * s, y * s, r * s, 0, TAU); c.fill(); }, X(pos) / s, (Y(pos) - (trip ? 0 : 9)) / s, { go, face: startMap.face ?? 1, size: 1, halo: "#ffffff", umbrella: wet ? 1 : 0 });
  });
  const cardPic = { m: null };
  const paintCard = (id) => { const cv = $("scene"); forget(cv); cardPic.m = picture(cv, PLACE[id]?.scene ?? "list"); if (calm.matches) still(cardPic.m); };
  const link = (p) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${p.name.replace(/, .*/, "")} Amsterdam`);
  const about = (id, way) => {
    const p = PLACE[id], from = way && (PLACE[way.from]?.name ?? "Centraal"); shown = id;
    $("told").innerHTML = `<p class="soft">${p.been ? D.kinds[p.kind] : "On my list"} · ${p.where}${p.stars ? ` · ${"★".repeat(p.stars)}${"☆".repeat(5 - p.stars)}` : ""}</p><h3>${p.name}</h3><p>${p.line}</p>` + (way ? `<p class="trip">${way.way.min} ${way.way.min === 1 ? "minute" : "minutes"} by bike from ${from}, ${way.way.km.toFixed(1)} km.</p>` : "") + `<div class="row"><a class="btn" href="${link(p)}" target="_blank" rel="noopener">Open in Google Maps</a>${queue.length ? `<button type="button" class="btn" data-stopit>Stop the ride</button>` : `<button type="button" class="btn" data-near>What’s nearby?</button>`}</div>`;
    for (const b of all("#names [data-place]")) { const on = b.dataset.place === id; b.setAttribute("aria-pressed", on); if (on) $("names").scrollTo({ left: b.offsetLeft - ($("names").clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" }); }
    paintCard(id);
  };
  let queue = [];
  const arrived = async (t) => { startMap.trail = t.way; about(t.to, t); const mine = ++busy; if (queue.length) { await sleepFor(calm.matches ? 0 : 3400); if (mine === busy && queue.length) ride(queue.shift(), true); } };
  const ride = (id, keep = false) => {
    if (!M || !M.at[id]) return; if (!keep) queue = []; busy++;
    if (trip) here = trip.to; if (id === here) { startMap.trail = null; about(id, null); redraw(); return; }
    const way = wayTo(here, id); camTo = true;
    if (!way) { here = id; startMap.trail = null; about(id, null); redraw(); return; } // no road worked out between these two: just be there
    trip = { from: here, to: id, way, u: 0, e: 0, secs: clamp(1.1 + way.min * 0.16, 1.4, 4.2) }; shown = null; startMap.trail = null;
    $("told").innerHTML = `<p class="soft">On the bike</p><h3>To ${PLACE[id].name}</h3><p class="trip">${way.min} ${way.min === 1 ? "minute" : "minutes"}, ${way.km.toFixed(1)} km. Slightly less here.</p>`;
    for (const b of all("#names [data-place]")) b.setAttribute("aria-pressed", b.dataset.place === id);
    calm.matches ? redraw() : wake();
  };
  const toMap = () => $("places").querySelector(".mapbox").scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" });
  $("told").addEventListener("click", (e) => {
    if (e.target.closest("[data-stopit]")) { queue = []; busy++; about(shown, null); }
    if (e.target.closest("[data-near]")) { const o = M.at[here]; const n = D.places.filter((p) => p.id !== here && p.been).sort((a, b) => Math.hypot(M.at[a.id][0] - o[0], M.at[a.id][1] - o[1]) - Math.hypot(M.at[b.id][0] - o[0], M.at[b.id][1] - o[1])); const fresh = n.find((p) => !seen.has(p.id)) ?? n[0]; seen.add(here).add(fresh.id); ride(fresh.id); }
  });
  const seen = new Set();
  $("names").addEventListener("click", (e) => { const b = e.target.closest("[data-place]"); if (b) ride(b.dataset.place); });
  $("kinds").addEventListener("click", (e) => { const b = e.target.closest("[data-kind]"); if (!b) return; show = b.dataset.kind; for (const x of all("#kinds button")) x.setAttribute("aria-pressed", x === b); for (const x of all("#names [data-place]")) x.hidden = show !== "all" && x.dataset.of !== show; $("names").scrollTo({ left: 0 }); redraw(); });
  const map = $("map");
  map.addEventListener("pointerdown", (e) => { pan = { x: e.clientX, y: e.clientY, cam, on: false, id: e.pointerId }; });
  map.addEventListener("pointermove", (e) => { if (!pan || pan.id !== e.pointerId || !M) return; const dx = e.clientX - pan.x; if (!pan.on && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - pan.y))) return; pan.on = true; map.setPointerCapture?.(e.pointerId); camTo = null; const { W } = mapView(map.clientWidth, map.clientHeight); cam = clamp(pan.cam - dx / Math.max(1, W - map.clientWidth)); redraw(); });
  map.addEventListener("pointerup", (e) => {
    const was = pan; pan = null; if (!was || was.on || !startMap.at) return;
    const r = map.getBoundingClientRect(), { ox, oy, k } = startMap.at, x = e.clientX - r.left, y = e.clientY - r.top;
    const [d, p] = D.places.filter(visible).map((p) => [Math.hypot(ox + M.at[p.id][0] * k - x, oy + M.at[p.id][1] * k - y), p]).sort((a, b) => a[0] - b[0])[0] ?? [99]; if (d < 30) ride(p.id);
  });
  map.addEventListener("pointercancel", () => { pan = null; });
  fetch(D.map).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((m) => { M = m; startMap(); about("sense", null); shown = null; ready(); })
    .catch(() => { map.closest(".stage").hidden = true; about("sense", null); ready(); }); // the names and the cards still work

  // ---------- the days ----------
  const minutes = (ids) => { let km = 0, min = 0; if (M) ids.slice(1).forEach((b, i) => { const w = wayTo(ids[i], b); if (w) { km += w.km; min += w.min; } }); return [km, min]; };
  const outNow = { spring: ["tulips", "The tulip fields"], summer: ["lakes", "Lakes, by bike"], autumn: ["ferry", "Waterland"], winter: ["lights", "Lights on the canals"] };
  function showPlan(id) {
    const plan = D.plans.find((p) => p.id === id), box = $("days"); box.dataset.plan = id; for (const cv of all("canvas", box)) forget(cv);
    for (const b of all("[data-plan]", $("plans"))) if (b.getAttribute("role") === "tab") b.setAttribute("aria-selected", b.dataset.plan === id);
    box.innerHTML = `<p class="lead" style="margin-top: 22px">${plan.line}</p><div class="days">` + plan.days.map((d, i) => {
      const n = plan.days.length > 1 ? `Day ${i + 1}. ` : "";
      if (d.out) { const [sc, name] = outNow[season]; return `<div class="day"><div><div><h3>${n}${d.title}</h3><p class="soft">${D.seasons[season].name}: ${name.toLowerCase()}.</p></div><a class="btn" href="#out">Have a look</a></div><ul class="stops"><li><canvas data-scene="${sc}"></canvas><small>All day</small><b>${name}</b></li></ul></div>`; }
      const stops = d.stops.filter(([, , r]) => !r || wet), ids = stops.map((s) => s[1]), [km, min] = minutes(ids);
      return `<div class="day"><div><div><h3>${n}${d.title}</h3><p class="soft">${min ? `${min} minutes of cycling in all, ${km.toFixed(1)} km.` : ""}</p></div><button type="button" class="btn" data-ride="${ids.join(" ")}">Ride it</button></div><ul class="stops">${stops.map(([when, p]) => `<li><button type="button" data-go="${p}"><canvas data-scene="${PLACE[p].scene}"></canvas><small>${when}</small><b>${PLACE[p].name}</b><em>${PLACE[p].where}</em></button></li>`).join("")}</ul></div>`;
    }).join("") + `</div>`;
    for (const cv of all("canvas", box)) { cv.setAttribute("aria-hidden", "true"); picture(cv, cv.dataset.scene); }
  }
  $("plans").addEventListener("click", (e) => { const t = e.target.closest("[data-plan][role=tab]"); if (t) showPlan(t.dataset.plan); });
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]"), r = e.target.closest("[data-ride]"); if (!go && !r) return; toMap();
    if (go) ride(go.dataset.go); else { const ids = r.dataset.ride.split(" "); queue = ids.slice(1); ride(ids[0], true); if (ids[0] === here && !trip && queue.length) { const mine = busy; sleepFor(1800).then(() => { if (mine === busy && queue.length) ride(queue.shift(), true); }); } }
  });
  const ready = () => showPlan("one");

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
  for (const cv of all("#outlist canvas")) picture(cv, cv.dataset.scene);
  $("copy").addEventListener("click", async (e) => { const b = e.currentTarget, url = location.origin + location.pathname; try { await navigator.clipboard.writeText(url); b.textContent = "Copied"; } catch { b.textContent = url; } setTimeout(() => { b.textContent = "Copy the link"; }, 2600); });
  dress(season);
}
