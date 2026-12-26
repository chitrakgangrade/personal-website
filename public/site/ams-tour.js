// Explore: a ride through the real streets, from stop to stop of one day. The bike follows the real route; places float up as you get near.
// plan and ride know nothing about the screen, so a test can run a whole day. Needs amsterdam.js, ams-scenes.js, ams-city.js and ams-game.js (the sky).
const AMS_TOUR = (() => {
  const { clamp, lerp, mix, bike } = AMS, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2, C = AMS_CITY;
  const REST = 6.5, FAST = 15, OUT = 170, IN = 270; // seconds at a stop; metres a second; and how much of a long stretch you see at each end
  const BACK = 8.5, WIDE = 21; // metres the camera is behind the bike, riding and at a stop

  // Some places are too big, or too hidden, to see from the road. There the camera stands somewhere else: direction in degrees, metres away, metres up.
  const VIEW = { nemo: [100, 135, 13], gooyer: [80, 58, 7], heren: [246, 47, 9] };

  // All the legs of a day as one road, so that the camera can look round a corner.
  const plan = (D, ids) => {
    const flat = [], ends = [0]; ids.slice(1).forEach((id, i) => { const l = D.legs[`${ids[i]}-${id}`]; flat.push(...(i ? l.slice(2) : l)); }); const road = C.path(flat);
    // Where along the road each stop is: the nearest point after the one before it.
    let from = 0; ids.slice(1).forEach((id, i) => { const l = D.legs[`${ids[i]}-${id}`], x = l[l.length - 2], y = l[l.length - 1]; let len = 0; for (let k = 2; k < l.length; k += 2) len += Math.hypot(l[k] - l[k - 2], l[k + 1] - l[k - 1]); let best = 1e9, at = 0; for (let s = Math.max(from + 5, from + len * 0.7 - 20); s <= Math.min(road.all, from + len * 1.1 + 30); s++) { const p = road.at(s), d = Math.hypot(p[0] - x, p[1] - y); if (d < best) { best = d; at = s; } } ends.push(at); from = at; });
    // Every known place next to the road, with the spot on the pavement where its sign floats.
    const signs = []; for (const [id, [x, y, h]] of Object.entries(D.places)) { let best = 1e9, at = 0; for (let s = 0; s <= road.all; s += 2) { const p = road.at(s), d = Math.hypot(p[0] - x, p[1] - y); if (d < best) { best = d; at = s; } } const stop = ids.indexOf(id); if (stop < 0 && best > 125) continue; const p = road.at(stop < 0 ? at : ends[stop]), d = Math.hypot(x - p[0], y - p[1]) || 1, k = Math.min(1, 5 / d); signs.push({ id, h, x: p[0] + (x - p[0]) * k, y: p[1] + (y - p[1]) * k, far: [x, y], s: stop < 0 ? at : ends[stop], stop, off: best }); }
    return { road, ends, signs, ids };
  };
  const begin = (P) => ({ P, i: 0, s: 0, v: 0, halt: true, wait: 0, over: false, cut: false, go: 0 });
  // i is the last stop that was reached. A long stretch in the middle is skipped, and cut says so for one step.
  const ride = (r, dt) => {
    r.cut = false; if (r.over) return r; const { ends } = r.P;
    if (r.halt) { r.v = 0; r.wait += dt; if (r.wait >= REST) { if (r.i >= ends.length - 1) r.over = true; else { r.halt = false; r.wait = 0; } } return r; }
    const a = ends[r.i], b = ends[r.i + 1], d = b - r.s; r.v = Math.min(r.v + 5 * dt, FAST, Math.sqrt(2 * 5 * Math.max(0, d)) + 0.5); r.s = Math.min(b, r.s + r.v * dt); r.go += r.v * dt;
    // Skip the dull part, but not a place that is worth pointing at.
    const at = r.P.signs.filter((x) => x.stop < 0 && x.s > a && x.s < b).map((x) => x.s), last = Math.max(a + OUT, ...at.filter((x) => x < r.s + 90).map((x) => x + 45)), to = Math.min(b - IN, ...at.filter((x) => x >= r.s + 90).map((x) => x - 100));
    if (r.s > last && to - r.s > 110) { r.skipped = to - r.s; r.s = to; r.cut = true; }
    if (b - r.s < 0.05) { r.i++; r.halt = true; r.wait = 0; } return r;
  };
  const jump = (r, i) => { r.i = clamp(i, 0, r.P.ends.length - 1); r.s = r.P.ends[r.i]; r.halt = true; r.wait = 0; r.v = 0; r.over = false; r.cut = true; return r; };
  const near = (r) => { const a = r.P.ends[r.i], b = r.P.ends[r.i + 1] ?? a; return r.halt ? 1 : Math.max(clamp(1 - (r.s - a) / 26), clamp(1 - (b - r.s) / 34)); }; // 1 at a stop, 0 on the road

  // The bike from behind, in dots. One unit is a metre.
  const behind = (put, go, lean, umbrella) => {
    const q = (x, y, c, r) => put(x + y * lean, y, c, r), k = sin(go * 2.2) * 0.12; for (let i = 0; i < 9; i++) q(0, 0.06 + i * 0.08, "#271c00", 0.05); q(0, 0.72, "#e5342b", 0.07); for (const s of [-1, 1]) { const f = s * k; for (let i = 0; i < 7; i++) q(s * (0.1 + i * 0.012), 0.3 + f + i * (0.66 - f) / 7, "#24305e", 0.085); q(s * 0.12, 0.26 + f, "#271c00", 0.09); }
    for (let y = 0; y < 7; y++) for (let x = -2; x <= 2; x++) q(x * 0.085 * (1 + y * 0.05), 0.96 + y * 0.09, "#ffcd1f", 0.062); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) q(s * (0.24 + i * 0.03), 1.46 - i * 0.09, "#f0b400", 0.06); for (const s of [-1, 1]) q(s * 0.36, 1.06, "#c98a5e", 0.055);
    q(0, 1.68, "#271c00", 0.15); q(0, 1.6, "#271c00", 0.13); if (umbrella) for (let i = -7; i <= 7; i++) for (let j = 0; j < 3; j++) q(i * 0.09, 2.12 - (i / 7) ** 2 * 0.24 + j * 0.07 - (Math.abs(i) > 5 ? j * 0.05 : 0), i & 2 ? "#e5342b" : "#fff3dc", 0.06);
  };

  // ---------- the screen ----------
  const mount = ({ url, places, kinds, areas, open, saved, mins, look, calm, bell }) => {
    const box = document.getElementById("game"), $ = (s) => box.querySelector(s), cv = $(".g-2d"), c = cv.getContext("2d"), card = $(".g-tour"); let gl = $(".g-3d"), art = null, D = null, have = "", r = null, day = null, done = null, on = false, paused = false, t = 0, cam = null, far = "", tip = "", slow = 0, sharp = 2, drag = null, turn = 0, tapAt = [], fade = 0, token = 0;
    const areaOf = (id) => areas.find((a) => a.ids.includes(id))?.name ?? "";
    const says = (p) => (places.saved(p.id) ? "On Chitrak’s list" : "Chitrak recommends");
    const paint = (id, when, trip) => {
      const p = places.get(id), key = `${id}${when}`; if (tip === key) return; tip = key; card.hidden = false; card.classList.remove("riding"); const has = saved.has(id);
      card.querySelector(".g-what").innerHTML = `<p class="g-who">${says(p)}${p.stars ? ` <i>${"★".repeat(p.stars)}</i>` : ""}</p><h3>${p.name}</h3><p class="g-when">${when} · ${kinds[p.kind]}${trip ? ` · ${trip}` : ""}</p><p>${p.line}</p>`;
      const s = card.querySelector(".g-save"); s.dataset.id = id; s.setAttribute("aria-pressed", has); s.textContent = has ? "Saved" : "Save"; card.querySelector(".g-in").dataset.id = id;
      card.querySelector(".g-what").animate?.([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: calm() ? 0 : 260, easing: "ease-out" });
    };
    const stopCard = () => { const s = day.stops[r.i]; paint(s.id, s.when, r.i ? `${mins(day.stops[r.i - 1].id, s.id)} by bike` : ""); };
    const between = () => {
      const n = day.stops[r.i + 1], x = r.P.signs.find((q) => q.stop < 0 && r.s > q.s - 60 && r.s < q.s + 12); if (x) { paint(x.id, x.off > 45 ? "Round the corner" : "On the way"); return; }
      const key = `ride${r.i}`; if (tip === key || r.s - r.P.ends[r.i] < 24) return; if (!tip.startsWith("ride")) { tip = key; card.classList.add("riding"); const p = n; card.querySelector(".g-what").innerHTML = `<p class="g-who">Next stop</p><h3>${p.name}</h3><p class="g-when">${mins(day.stops[r.i].id, n.id)} by bike in real life. Drag to look around.</p>`; }
    };
    const setPaused = (v) => { paused = v; const b = card.querySelector(".g-hold"); b.textContent = v ? "Go on" : "Pause"; b.setAttribute("aria-pressed", v); };
    const size = () => { const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(sharp, devicePixelRatio || 1); for (const x of [cv, gl]) if (x.width !== Math.round(w * k) || x.height !== Math.round(h * k)) { x.width = Math.round(w * k); x.height = Math.round(h * k); } c.setTransform(k, 0, 0, k, 0, 0); return [w, h]; };
    const load = async (name, season) => {
      if (have === `${name} ${season}`) return true; if (!D || D.day !== name) { const x = await fetch(url(name)); if (!x.ok) throw new Error(x.status); D = C.parse(await C.unzip(await x.arrayBuffer())); }
      art ??= C.painter(gl); if (!art) throw new Error("no WebGL"); const roads = Object.values(D.legs).map(C.path), l = D.places.loman; art.load(C.build(D), C.dots(D, season, roads, l && D.day === "south" ? { x: l[0], y: l[1], pts: roads.flatMap((p) => Array.from({ length: Math.floor(p.all / 3) }, (_, i) => p.at(i * 3))) } : null)); have = `${name} ${season}`; return true;
    };
    const start = async (d, end) => {
      const me = ++token; on = true; r = null; day = d; done = end; tip = ""; cam = null; turn = 0; t = 0; fade = 1; card.hidden = true; $(".g-far").textContent = ""; $(".g-best").textContent = ""; $(".g-wait").hidden = false; $(".g-wait").textContent = "Building Amsterdam, house by house";
      try { await new Promise((k) => setTimeout(k, 60)); await load(d.day, look().season); if (me !== token) return; r = begin(plan(D, d.stops.map((s) => s.id))); $(".g-wait").hidden = true; $(".g-segs").innerHTML = d.stops.map(() => "<i></i>").join(""); setPaused(calm()); }
      catch (e) { if (me !== token) return; console.error(e); $(".g-wait").textContent = "This phone can’t draw the city. The race works, and so does the map."; }
    };
    const stop = () => { token++; on = false; r = null; card.hidden = true; $(".g-wait").hidden = true; };
    const eyeAt = () => {
      const here = r.halt && VIEW[r.P.ids[r.i]], id = here ? r.P.ids[r.i] : ""; if (id !== far) { far = id; cam = null; fade = Math.max(fade, 0.8); }
      if (here) { const [deg, d, z] = here, [x, y, h] = D.places[id], a = deg * Math.PI / 180 + (calm() ? 0 : sin(t * 0.25) * 0.05); return { x: x + cos(a) * d, y: y + sin(a) * d, z, yaw: a + Math.PI, pitch: Math.atan2(h * 0.45 - z, d) }; }
      const { road, signs, ends } = r.P, n = calm() ? +r.halt : near(r), e = n * n * (3 - 2 * n), first = r.i === 0 && r.s < 40, tight = !r.halt && r.s - ends[r.i] > ends[r.i + 1] - r.s ? r.i + 1 : r.i;
      const at = first ? lerp(r.s - BACK, r.s + WIDE - 2, e) : r.s - lerp(BACK, WIDE, e), a = road.at(at), b = road.at(r.s + 7), q = signs.find((x) => x.stop === tight), flat = Math.atan2(b[1] - a[1], b[0] - a[0]);
      let yaw = flat, z = lerp(3.3, 4.6, e), pitch = 0.05; if (q && e > 0) { const m = [(q.x + q.far[0]) / 2, (q.y + q.far[1]) / 2], d = Math.hypot(m[0] - a[0], m[1] - a[1]), w = Math.atan2(m[1] - a[1], m[0] - a[0]); yaw = flat + Math.atan2(sin(w - flat), cos(w - flat)) * e; pitch = lerp(0.05, clamp(Math.atan2(Math.min(q.h, 22) * 0.42 - z, d), -0.05, 0.42), e); } return { x: a[0], y: a[1], z, yaw, pitch };
    };
    const frame = (dt) => {
      const [w, h] = size(); c.clearRect(0, 0, w, h); if (!on || !r || !art) return; const took = dt; t += dt; tapAt = [];
      // A slow phone gets a slightly softer picture instead of a jerky one.
      if (took > 0.026 && dt < 0.04) { if (++slow > 50 && sharp > 1) { sharp = Math.max(1, sharp - 0.35); slow = 0; } } else slow = Math.max(0, slow - 1);
      const was = r.i; if (!paused && dt) ride(r, dt); if (r.over) { if (done) { const f = done; done = null; card.hidden = true; f(); } }
      if (r.cut) { r.cut = false; fade = 1; cam = null; if (!r.halt) { const m = Math.round((r.skipped ?? 0) / 250); const q = $(".g-later"); q.textContent = m < 2 ? "A little later" : `${["", "", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][m] ?? m} minutes later`; q.hidden = false; clearTimeout(q.timer); q.timer = setTimeout(() => { q.hidden = true; }, 1700); } }
      fade = Math.max(0, fade - (dt || 0.02) * 1.5); if (!done) { /* the end card is up */ } else if (r.halt) { stopCard(); if (r.i > was) navigator.vibrate?.(18); } else between();
      const segs = $(".g-segs").children; for (let i = 0; i < segs.length; i++) segs[i].style.setProperty("--p", i < r.i ? 1 : i === r.i ? (r.halt ? clamp(r.wait / REST) : 1) : 0);
      const L0 = eyeAt(), q = cam && !calm() ? 1 - Math.exp(-4.8 * dt) : 1; cam ??= { ...L0 }; if (!drag) turn *= Math.exp(-1.6 * dt); for (const k of ["x", "y", "z", "pitch"]) cam[k] = lerp(cam[k], L0[k], k === "x" || k === "y" ? Math.min(1, q * 2.6) : q); cam.yaw += Math.atan2(sin(L0.yaw - cam.yaw), cos(L0.yaw - cam.yaw)) * q;
      const { season, wet } = look(), hour = r.P.ends[r.P.ends.length - 1] ? (r.i + (r.halt ? 0 : clamp((r.s - r.P.ends[r.i]) / (r.P.ends[r.i + 1] - r.P.ends[r.i])))) / (r.P.ends.length - 1) * 0.62 : 0, night = AMS_GAME.nightAt(hour), sky = wet ? mix(AMS_GAME.skyAt(hour), "#7d8ca3", 0.45) : AMS_GAME.skyAt(hour);
      const tall = h > w, lens = C.lens({ ...cam, yaw: cam.yaw + turn, fov: tall ? 1.36 : 1.02, w, h, shift: tall ? 0.34 : 0.06 }); art.draw(lens, { t, night, sky }); gl.style.opacity = 1;
      // What is nearest decides the name on the street sign.
      const me = r.P.road.at(r.s); { let best = 1e9, id = ""; for (const [k, p] of Object.entries(D.places)) { const d = Math.hypot(p[0] - me[0], p[1] - me[1]); if (d < best && places.get(k)) { best = d; id = k; } } const n = areaOf(id); if ($(".g-far").textContent !== n) $(".g-far").textContent = n; }
      const put = (x, y, col, rad) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0.01, rad), 0, TAU); c.fill(); };
      // The bike: from behind while it rides, from the side when the camera has turned.
      const drawBike = () => { const p = lens.see([me[0], me[1], 0]); if (p.d < 1.5) return; const a = r.P.road.at(r.s + 2), b = r.P.road.at(r.s + 9), way = Math.atan2(a[1] - me[1], a[0] - me[0]), off = Math.atan2(sin(way - cam.yaw - turn), cos(way - cam.yaw - turn)), bend = Math.atan2(b[1] - a[1], b[0] - a[0]) - way, k = p.k; for (let i = -6; i <= 6; i++) { c.globalAlpha = 0.18; put(p.x + i * 0.07 * k, p.y, "#1b1442", 0.09 * k); } c.globalAlpha = 1;
        if (Math.abs(sin(off)) < 0.62) behind((x, y, col, rad) => put(p.x + x * k, p.y - y * k, col, rad * k), r.go, clamp(-Math.atan2(sin(bend), cos(bend)) * 0.35, -0.25, 0.25), wet); else { const z = 0.165 * k; bike((x, y, col, rad) => put(x * z, y * z, col, rad * z), p.x / z, p.y / z, { go: r.go / 0.165, face: sin(off) > 0 ? -1 : 1, size: 1, umbrella: wet ? 1 : 0, halo: "#fff3dc" }); } };
      // The signs, the far ones first.
      const list = r.P.signs.map((x) => { const d = Math.hypot(x.x - cam.x, x.y - cam.y), s = r.s - x.s, now = x.stop >= 0 && x.stop === r.i && r.halt; return { x, d, now, p: lens.see([x.x, x.y, now ? Math.min(11, Math.max(7, x.h * 0.62)) : 6.4 + sin(t * 1.8 + x.s) * 0.25]), q: lens.see([x.x, x.y, 0]), s }; }).filter((o) => o.p.d > 3 && o.d < 150 && Math.abs(o.s) < 210).sort((a, b) => b.d - a.d); let ridden = false;
      for (const o of list) {
        if (!ridden && o.d < Math.hypot(me[0] - cam.x, me[1] - cam.y)) { drawBike(); ridden = true; } const { x, p } = o, grow = clamp((150 - o.d) / 50), R = clamp(p.k * (o.now ? 1.55 : 1.9), 13, tall ? 62 : 84) * grow * (o.now && !calm() ? 1 + 0.04 * sin(t * 4) : 1); if (R < 5 || p.x < -R || p.x > w + R) continue; const past = x.stop >= 0 && x.stop <= r.i, col = o.now ? "#ffcd1f" : past ? "#e5342b" : x.stop >= 0 ? "#12419c" : "#1d6b4f";
        for (let i = 0, n = Math.max(3, (o.q.y - p.y - R) / 7); i < n; i++) put(p.x, lerp(p.y + R, o.q.y, i / n), col, 2);
        put(p.x, p.y, "#fff", R + 4); put(p.x, p.y, col, R + 1.5); c.save(); c.beginPath(); c.arc(p.x, p.y, Math.max(0.5, R - 2.5), 0, TAU); c.clip(); const wd = R * 3.5; c.translate(p.x - wd / 2, p.y - R); AMS_SCENES.paint(c, places.get(x.id).scene, wd, R * 2, t); c.restore(); c.globalAlpha = 1;
        if (R > 21) { const name = places.get(x.id).name.replace(/, .*/, ""); c.font = '680 14px "Mona Sans", system-ui, sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; const tw = c.measureText(name).width + 18, cx = clamp(p.x, tw / 2 + 8, w - tw / 2 - 8), cy = p.y + R + 16; c.fillStyle = "#fff"; c.fillRect(cx - tw / 2 - 2, cy - 14, tw + 4, 28); c.fillStyle = "#12419c"; c.fillRect(cx - tw / 2, cy - 12, tw, 24); c.fillStyle = "#fff"; c.fillText(name, cx, cy + 0.5); } tapAt.push([p.x, p.y, R + 16, x.id]);
      }
      if (!ridden) drawBike();
      // The sails of the windmill go round.
      if (far === "gooyer") { const [x, y] = D.places.gooyer, hub = lens.see([x + (cam.x - x) * 0.1, y + (cam.y - y) * 0.1, 27]), k = hub.k; for (let a = 0; a < 4; a++) { const v = t * 0.7 + a * TAU / 4, cx = cos(v), cy = sin(v); for (let i = 1; i < 34; i++) { const d = i * 0.36 * k; put(hub.x + cx * d, hub.y + cy * d, "#fff3dc", 0.17 * k); if (i > 7) for (let j = 1; j < 6; j++) put(hub.x + cx * d - cy * j * 0.36 * k, hub.y + cy * d + cx * j * 0.36 * k, j === 5 || i % 6 === 0 ? "#fff3dc" : "#e5342b", 0.14 * k); } } put(hub.x, hub.y, "#271c00", 0.6 * k); }
      if (wet) { c.strokeStyle = "#dff3ff88"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 110; i++) { const y = (i * 61.7 + t * 900) % (h + 40) - 20, x = ((i * 97.3 - y * 0.2) % w + w) % w; c.moveTo(x, y); c.lineTo(x - 3, y + 16); } c.stroke(); }
      if (fade > 0) { c.globalAlpha = Math.min(1, fade * 1.3); c.fillStyle = sky; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    };
    // Drag to look around, tap a sign to open it, tap anywhere else to ring.
    cv.addEventListener("pointerdown", (e) => { if (!on || !r) return; drag = { x: e.clientX, turn, moved: false }; cv.setPointerCapture?.(e.pointerId); });
    cv.addEventListener("pointermove", (e) => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 6) drag.moved = true; if (drag.moved) turn = clamp(drag.turn + d / cv.clientWidth * 2.4, -2.6, 2.6); });
    cv.addEventListener("pointerup", (e) => { const was = drag; drag = null; if (!was || was.moved || !on || !r) return; const q = cv.getBoundingClientRect(), hit = tapAt.filter(([x, y, R]) => Math.hypot(x - e.clientX + q.left, y - e.clientY + q.top) < R).pop(); if (hit) open(hit[3]); else bell(); }); cv.addEventListener("pointercancel", () => { drag = null; });
    card.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || !r) return; if (b.matches(".g-save")) { const now = saved.toggle(b.dataset.id); b.setAttribute("aria-pressed", now); b.textContent = now ? "Saved" : "Save"; } else if (b.matches(".g-in")) open(b.dataset.id); else if (b.matches(".g-hold")) setPaused(!paused); else if (b.matches(".g-fwd")) { if (r.i >= day.stops.length - 1) { r.wait = REST; if (paused) { r.over = true; } setPaused(false); } else if (r.halt && !calm()) { r.wait = REST; setPaused(false); } else jump(r, r.i + 1); } else if (b.matches(".g-rew")) jump(r, r.halt ? r.i - 1 : r.i); });
    // A phone may take the picture away when it needs the memory; then everything is made again.
    gl.addEventListener("webglcontextlost", (e) => { e.preventDefault(); art = null; have = ""; }); gl.addEventListener("webglcontextrestored", () => { if (on && day) start(day, done); });
    return { start, stop, frame, get state() { return r; }, jump: (i) => jump(r, i) };
  };
  return { plan, begin, ride, jump, near, mount, REST, FAST };
})();
