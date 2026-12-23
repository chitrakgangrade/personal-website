// Play mode on the Travel page: how I travelled, and when, on a map made of dots.
// It loads only when somebody presses play. The map holds still while one dot does the travelling.

// The few places the camera stands: [west, south, east, north] in degrees. Neighbouring scenes share one, so the map rarely moves.
const STANDS = { world: [-122, -14, 148, 66], europe: [-24, 35, 33, 67.5], asia: [52, -10, 142, 58], india: [69, 8, 97, 35] };
// [year, view, how, title, line, stops as [country in ATLAS, label, longitude, latitude]].
// how: "home" goes out from home and back, "line" goes from one place to the next. No months. Order inside a year is as good as my records.
const SCENES = [
  [2013, "world", "home", "The first one", "New York, for a student conference. So technically I was studying.", [["United States", "New York", -74, 40.7]]],
  [2014, "world", "home", "Then the other direction", "Taipei, for another conference. Then New York again, for the same one.", [["Taiwan", "Taipei", 121.5, 25], ["United States", "New York", -74, 40.7]]],
  [2016, "asia", "home", "The first big hike", "Har Ki Dun, at about 3,566 metres. Then Sri Lanka, from the hills down to the coast.", [["India", "Har Ki Dun", 78.4, 31.1], ["Sri Lanka", "Sri Lanka", 80.6, 7.1]]],
  [2017, "asia", "line", "The first sabbatical", "I learned to dive, walked to Everest Base Camp, took a very long train and met some sharks.", [["India", "Neil Island", 93.05, 11.83], ["Nepal", "Everest Base Camp", 86.85, 28], ["Russia", "Lake Baikal", 104.9, 51.8], ["Thailand", "Koh Tao", 99.84, 10.1], ["Thailand", "Koh Lipe", 99.3, 6.49], ["Indonesia", "Nusa Penida", 115.55, -8.73], ["Indonesia", "Komodo", 119.5, -8.55]]],
  [2018, "world", "home", "Amsterdam is home now", "It has a very good airport.", [["India", "The Andamans", 92.75, 11.65], ["Japan", "Okinawa", 127.7, 26.3], ["United States", "New York", -74, 40.7]]],
  [2018, "europe", "home", "And Europe is next door", "Four more countries, none of them far.", [["Czech Republic", "Prague", 14.4, 50.1], ["Belgium", "Brussels", 4.35, 50.85], ["Denmark", "Copenhagen", 12.57, 55.7], ["Faroe Islands", "Faroes", -6.8, 62]]],
  [2019, "europe", "home", "Four more", "Fjords, ruins, baths and Manchester.", [["Norway", "Bergen", 5.3, 60.4], ["Greece", "Athens", 23.7, 38], ["United Kingdom", "Manchester", -2.24, 53.5], ["Hungary", "Budapest", 19, 47.5]]],
  [2019, "asia", "home", "And two long flights", "China, and the Emirates.", [["China", "China", 105, 35], ["United Arab Emirates", "Dubai", 55.3, 25.2]]],
  [2020, "europe", "home", "New Year in Prague", "After that everybody stayed at home for a while.", [["Czech Republic", "Prague", 14.4, 50.1]]],
  [2021, "europe", "home", "Out again", "Rome, Paris, and the northern lights in Lapland.", [["Italy", "Rome", 12.5, 41.9], ["France", "Paris", 2.35, 48.85], ["Finland", "Lapland", 25.7, 66.5]]],
  [2021, "asia", "home", "A long way up, and down", "Dayara Bugyal, at about 3,639 metres. Then Fulidhoo, with fifteen to twenty nurse sharks.", [["India", "Dayara Bugyal", 78.55, 30.85], ["Maldives", "Fulidhoo", 73.4, 3.68]]],
  [2022, "europe", "home", "The start of a habit", "Germany, Portugal, and the first of eight trips to Spain.", [["Germany", "Germany", 11.6, 48.1], ["Portugal", "Portugal", -9.1, 38.7], ["Spain", "Spain", 2.17, 41.4]]],
  [2023, "india", "line", "The long way across India", "Seven places, and two of the weeks were in Goa.", [["India", "Shillong", 91.88, 25.57], ["India", "Mumbai", 72.87, 19.07], ["India", "Goa", 73.7, 15.69], ["India", "Bengaluru", 77.6, 12.97], ["India", "Dehradun", 78.03, 30.32], ["India", "Chandigarh", 76.78, 30.73], ["India", "Dharamshala", 76.32, 32.22]]],
  [2023, "europe", "home", "Next door again", "Dublin, the UK, Madrid and Berlin.", [["Ireland", "Dublin", -6.26, 53.35], ["United Kingdom", "UK", -0.1, 51.5], ["Spain", "Madrid", -3.7, 40.4], ["Germany", "Berlin", 13.4, 52.5]]],
  [2024, "europe", "home", "France, for the fifth time", "Nobody told me I was a regular.", [["France", "France", 2.35, 48.85]]],
  [2024, "asia", "home", "And back to India", "Guwahati and Mangaluru, which are not near each other.", [["India", "Guwahati", 91.7, 26.15], ["India", "Mangaluru", 74.85, 12.9]]],
  [2025, "asia", "line", "The second sabbatical", "Diving in Thailand, shrine stamps in Japan, a lake at 4,660 metres, and a Korean monastery in Lumbini.", [["Sri Lanka", "Sri Lanka", 80.6, 7.1], ["Thailand", "Chiang Mai", 98.98, 18.8], ["Thailand", "Bangkok", 100.5, 13.75], ["Thailand", "Similan Islands", 97.65, 8.65], ["Singapore", "Singapore", 103.8, 1.35], ["Japan", "Kyoto", 135.77, 35], ["Japan", "Tokyo", 139.7, 35.7], ["Nepal", "Khopra Ridge", 83.7, 28.5], ["Nepal", "Lumbini", 83.28, 27.48]]],
  [2025, "europe", "line", "Still off, closer to home", "In Bovec the bike shop chose my route. In England the cricket took five days.", [["Switzerland", "Geneva", 6.15, 46.2], ["Slovenia", "Bovec", 13.55, 46.34], ["Croatia", "Zadar", 15.23, 44.12], ["Italy", "Naples", 14.25, 40.85], ["United Kingdom", "England", -0.17, 51.53], ["Ireland", "Cork", -8.47, 51.9], ["Portugal", "The Algarve", -8.25, 37.09]]],
  [2025, "world", "line", "Then the edges of the map", "Iceland, the United States and Malaysia.", [["Iceland", "Iceland", -21.9, 64.15], ["United States", "United States", -87.6, 41.9], ["Malaysia", "Malaysia", 101.7, 3.14]]],
  [2026, "europe", "home", "An ordinary year", "Italy for the ninth time, the mountains above Mühlbach, and Spain for the eighth.", [["Italy", "Italy", 12.5, 41.9], ["Austria", "Mühlbach", 13.13, 47.38], ["Spain", "Altea", -0.05, 38.6]]],
];
const YEARS_OFF = [2017, 2025];
// Where "home" is: India until I moved, Amsterdam since.
const HOMES = [["India", 78.5, 22], ["Netherlands", 4.9, 52.37]];
const homeIn = (year) => HOMES[year < 2017 ? 0 : 1];
const FINALE = ["That is all of it, so far", "35 countries. Two of them are home."];
// The railway, up to the lake.
const RAILWAY = [[73.4, 55], [82.9, 55], [92.9, 56], [98, 55.9], [101.6, 56.1], [104.3, 52.3], [104.9, 51.8]];

if (typeof window !== "undefined") window.playTravels = ({ lit, calm, from }) => {
  const el = document.createElement("dialog"); el.className = "play"; el.setAttribute("aria-label", "My travels, year by year");
  const scenes = [...SCENES, [null, "world", "all", ...FINALE, []]], N = scenes.length, years = [...new Set(SCENES.map((s) => s[0]))];
  el.innerHTML = `<div class="play-top"><div id="play-year"></div><p id="play-count"></p><button type="button" data-play="close" aria-label="Close">✕</button></div>
    <canvas aria-hidden="true"></canvas>
    <div class="play-say" role="status"><b></b><p></p></div>
    <div class="play-bar"><div class="play-years">${years.map((y) => `<button type="button" data-year="${y}" class="${YEARS_OFF.includes(y) ? "off" : ""}" aria-label="Go to ${y}"><i></i><span>’${String(y).slice(2)}</span></button>`).join("")}</div>
    <div class="play-keys"><button type="button" data-play="back" aria-label="Previous">←</button><button type="button" data-play="go" class="main"></button><button type="button" data-play="on" aria-label="Next">→</button></div></div>`;
  document.body.append(el);
  const q = (s) => el.querySelector(s), cv = q("canvas"), x = cv.getContext("2d");
  const land = Uint8Array.from(atob(WORLD.bits), (c) => c.charCodeAt(0)), isLand = (c, r) => { if (c < 0 || r < 0 || c >= WORLD.cols || r >= WORLD.rows) return false; const n = r * WORLD.cols + c; return land[n >> 3] >> (n & 7) & 1; };
  const merc = (lon, lat) => [lon, 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];
  const P = scenes.map((s) => s[5].map((p) => merc(p[2], p[3]))), rail = RAILWAY.map((p) => merc(...p));
  let W = 0, H = 0, R = 1, at = 0, playing = false, last = 0, clock = 0, cam = null, trip = null, frame = 0, labels = [], counted = -1;

  const view = (i) => { const [w, s, e, n] = STANDS[scenes[i][1]], a = merc(w, s), b = merc(e, n), pad = 26; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: Math.min((W - pad) / (b[0] - a[0]), (H - pad) / (b[1] - a[1])) }; };
  const ease = (t) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const same = (a, b) => a && Math.abs(a.x - b.x) < .01 && Math.abs(a.y - b.y) < .01 && Math.abs(a.z - b.z) < .001;
  const MOVE = 1300, REST = 1200;
  const fly = (to) => { trip = null; if (calm.matches || !cam) cam = to; else if (!same(cam, to)) trip = { a: { ...cam }, b: to }; };
  const px = (p) => [(p[0] - cam.x) * cam.z + W / 2, (cam.y - p[1]) * cam.z + H / 2];

  // One scene is a list of legs. Each leg is a path the dot follows, and how long it takes.
  const legsOf = (i) => {
    const [y, , how, , , stops] = scenes[i]; if (how === "all") return [];
    const h = homeIn(y), base = merc(h[1], h[2]);
    // Going out from home bends a little, so two trips the same way don't hide each other.
    const bend = (a, b, k) => { const dx = b[0] - a[0], dy = b[1] - a[1], mx = (a[0] + b[0]) / 2 - dy * k, my = (a[1] + b[1]) / 2 + dx * k, out = []; for (let t = 0; t <= 24; t++) { const u = t / 24; out.push([(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * my + u * u * b[1]]); } return out; };
    return stops.map((s, n) => {
      const to = P[i][n]; if (how === "home") return { path: bend(base, to, to[0] < base[0] ? -.14 : .14), long: 720 };
      if (!n) return { path: [to, to], long: 500 };
      return s[0] === "Russia" ? { path: [...bend(P[i][n - 1], rail[0], .1), ...rail], long: 2600 } : { path: bend(P[i][n - 1], to, .08), long: 820 };
    });
  };
  let legs = [], lead = 0; // lead: how long the camera moves before the dot sets off
  const lasts = () => { const go = legs.reduce((t, l) => t + l.long, 0), read = 1100 + scenes[at][4].length * 34; return lead + Math.max(go + REST, read); };

  // Names stay where they are put for the whole scene, and none covers another.
  const place = () => {
    x.font = `600 ${W > 700 ? 16 : 14}px ${getComputedStyle(el).fontFamily}`; const keep = cam; cam = view(at); const used = P[at].map((p) => { const [X, Y] = px(p); return [X - 7, Y - 7, 14, 14]; }); if (scenes[at][2] === "home") { const h = homeIn(scenes[at][0]), [X, Y] = px(merc(h[1], h[2])); used.push([X - 9, Y - 9, 18, 18]); } const hit = (b) => used.some((u) => b[0] < u[0] + u[2] && u[0] < b[0] + b[2] && b[1] < u[1] + u[3] && u[1] < b[1] + b[3]);
    labels = P[at].map((p, i) => {
      const [X, Y] = px(p), text = scenes[at][5][i][1], w = x.measureText(text).width, h = 17;
      for (const [dx, dy] of [[12, -h / 2], [-12 - w, -h / 2], [-w / 2, -14 - h], [-w / 2, 13], [10, 9], [10, -h - 9], [-10 - w, 9], [-10 - w, -h - 9], [14, 22], [-14 - w, 22], [14, -h - 24], [-14 - w, -h - 24]]) { const b = [X + dx, Y + dy, w, h]; if (b[0] < 4 || b[1] < 2 || b[0] + w > W - 4 || b[1] + h > H - 2 || hit(b)) continue; used.push(b); return { text, dx, dy: dy + h / 2 }; }
      return null;
    }); cam = keep;
  };

  const draw = () => {
    const css = getComputedStyle(el), ink = css.color, red = css.getPropertyValue("--red").trim(), bg = css.backgroundColor; x.setTransform(R, 0, 0, R, 0, 0); x.clearRect(0, 0, W, H);
    // The dots belong to the map, not to the screen. Zooming in lets the ones in between grow.
    const min = W > 700 ? 4.4 : 3; let step = 1; while (step * WORLD.step * cam.z < min) step *= 2;
    const gap = step * WORLD.step * cam.z, grow = Math.min(1, (gap - min) / min), big = Math.min(gap * .32, 4);
    const c0 = Math.floor((cam.x - W / 2 / cam.z - WORLD.x) / WORLD.step / step) * step, c1 = (cam.x + W / 2 / cam.z - WORLD.x) / WORLD.step, r0 = Math.floor((WORLD.y - cam.y - H / 2 / cam.z) / WORLD.step / step) * step, r1 = (WORLD.y - cam.y + H / 2 / cam.z) / WORLD.step;
    x.fillStyle = ink; x.globalAlpha = .38;
    for (const fine of [false, true]) { const s = fine ? big * grow : big; if (s < .3) continue; x.beginPath(); for (let r = r0; r <= r1; r += step) for (let c = c0; c <= c1; c += step) { if (!!((c / step & 1) || (r / step & 1)) !== fine || !isLand(c, r)) continue; const X = (WORLD.x + c * WORLD.step - cam.x) * cam.z + W / 2, Y = (cam.y - WORLD.y + r * WORLD.step) * cam.z + H / 2; x.moveTo(X + s, Y); x.arc(X, Y, s, 0, 7); } x.fill(); }
    x.globalAlpha = 1;
    const spot = (p, s, c = red) => { const [X, Y] = px(p); x.fillStyle = c; x.beginPath(); x.arc(X, Y, s, 0, 7); x.fill(); };
    const [y, , how] = scenes[at], end = how === "all";
    // Everywhere I had already been, kept small.
    x.globalAlpha = end ? 1 : .55; for (let i = 0; i < at; i++) if (end || scenes[i][0] !== y || scenes[i][1] !== scenes[at][1]) for (const p of P[i]) spot(p, end ? 3.4 : 2.6); x.globalAlpha = 1;
    if (end) { for (const h of HOMES) { const p = merc(h[1], h[2]); spot(p, 8, bg); spot(p, 6, ink); } return; }
    if (how === "home") { const h = homeIn(y), p = merc(h[1], h[2]); spot(p, 8, bg); spot(p, 5.5, ink); }
    // The route so far, then the dot.
    const trace = (path, part) => {
      const pts = path.map(px), seg = []; let sum = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); sum += d; }
      let left = sum * part, next = 0, gone = 0, tip = pts[0]; x.fillStyle = red; x.beginPath();
      for (let i = 0; i < seg.length && left > 0; i++) { const d = Math.min(seg[i], left); while (next <= gone + d) { const f = seg[i] ? (next - gone) / seg[i] : 0; const X = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, Y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f; x.moveTo(X + 1.6, Y); x.arc(X, Y, 1.6, 0, 7); next += 6; } const f = seg[i] ? d / seg[i] : 1; tip = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; gone += seg[i]; left -= seg[i]; }
      x.fill(); return tip;
    };
    let t = clock - lead, here = null, arrived = 0; const land1 = [];
    legs.forEach((l, i) => { if (t <= 0) return; const f = Math.min(1, t / l.long), tip = trace(l.path, ease(f)); if (f < 1) here = tip; else { arrived++; land1[i] = t - l.long; } t -= l.long; });
    x.font = `600 ${W > 700 ? 16 : 14}px ${css.fontFamily}`; x.textBaseline = "middle"; x.lineJoin = "round";
    P[at].forEach((p, i) => { if (land1[i] === undefined) return; const pop = Math.min(1, land1[i] / 260); spot(p, 5.5 * (1 + Math.sin(pop * Math.PI) * .6)); const l = labels[i]; if (!l || trip) return; const [X, Y] = px(p); x.globalAlpha = pop; x.strokeStyle = bg; x.lineWidth = 5; x.strokeText(l.text, X + l.dx, Y + l.dy); x.fillStyle = ink; x.fillText(l.text, X + l.dx, Y + l.dy); x.globalAlpha = 1; });
    if (here) { x.fillStyle = bg; x.beginPath(); x.arc(...here, 9, 0, 7); x.fill(); x.fillStyle = red; x.beginPath(); x.arc(...here, 6.5, 0, 7); x.fill(); }
    if (arrived !== counted) { counted = arrived; count(arrived); }
  };

  const count = (n) => { const seen = new Set(SCENES.slice(0, at).flatMap((s) => s[5].map((p) => p[0]))); for (const p of scenes[at][5].slice(0, n)) seen.add(p[0]); if (at === N - 1) for (const h of HOMES) seen.add(h[0]); q("#play-count").textContent = `${seen.size} ${seen.size === 1 ? "country" : "countries"}`; };
  const show = (i, done) => {
    at = Math.max(0, Math.min(N - 1, i)); clock = 0; counted = -1; const [y, , , title, line] = scenes[at], end = at === N - 1;
    el.classList.toggle("off", YEARS_OFF.includes(y));
    if (q("#play-year").dataset.y !== String(y)) { q("#play-year").dataset.y = y; q("#play-year").innerHTML = lit(end ? "HOME" : String(y)); }
    const say = q(".play-say"); say.children[0].textContent = title; say.children[1].textContent = line; if (!calm.matches) for (const c of say.children) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease-out" });
    for (const b of el.querySelectorAll("[data-year]")) { const by = +b.dataset.year; if (by === y) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }
    q('[data-play="back"]').disabled = !at; q('[data-play="on"]').disabled = end;
    fly(view(at)); lead = trip ? MOVE : 250; legs = legsOf(at); if (done || calm.matches) clock = 1e6; place(); count(0); keys();
  };
  const bars = () => { for (const b of el.querySelectorAll("[data-year]")) { const by = +b.dataset.year, mine = scenes.map((s, i) => i).filter((i) => scenes[i][0] === by), part = Math.min(1, clock / lasts()); b.style.setProperty("--p", Math.max(0, Math.min(1, (at - mine[0] + part) / mine.length)).toFixed(3)); } };
  const keys = () => { q('[data-play="go"]').textContent = at === N - 1 ? "Again" : playing ? "Pause" : "Play"; };
  const go = (on) => { playing = on; keys(); };
  const size = () => { const b = cv.getBoundingClientRect(); W = b.width; H = b.height; R = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * R); cv.height = Math.round(H * R); if (cam) { trip = null; cam = view(at); place(); } };
  const run = (now) => {
    const dt = Math.min(60, now - last); last = now;
    // Pausing holds everything, except a camera that is already on its way.
    if (playing || trip) clock += dt; if (trip) { const t = Math.min(1, clock / MOVE), k = ease(t), { a, b } = trip; cam = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * k) }; if (t === 1) { cam = b; trip = null; } }
    if (playing && clock > lasts()) { if (at < N - 1) show(at + 1); else go(false); }
    if (W) { draw(); bars(); } frame = requestAnimationFrame(run);
  };
  const close = () => { cancelAnimationFrame(frame); removeEventListener("resize", size); document.documentElement.classList.remove("playing"); el.remove(); from?.focus({ preventScroll: true }); };
  const main = () => { if (at === N - 1) { show(0); go(!calm.matches); } else go(!playing); };
  // Stepping by hand while paused shows the finished picture. While it plays, the next scene simply starts.
  const step = (n) => show(at + n, !playing);
  el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) { if (e.target === cv) main(); return; } if (b.dataset.year) { show(SCENES.findIndex((s) => s[0] === +b.dataset.year), !playing); return; } ({ close: () => el.close(), back: () => step(-1), on: () => step(1), go: main })[b.dataset.play](); });
  el.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1); else if (e.key === " " && e.target.tagName !== "BUTTON") main(); else return; e.preventDefault(); e.stopPropagation(); });
  el.addEventListener("close", close); addEventListener("resize", size);
  document.documentElement.classList.add("playing"); el.showModal(); size(); cam = view(0); show(0); go(!calm.matches); q('[data-play="go"]').focus({ preventScroll: true }); last = performance.now(); frame = requestAnimationFrame(run);
};
