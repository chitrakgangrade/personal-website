// The rules. You roll, you land, you make a small choice. The board only shows ladders.
{
  const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, quick ? Math.min(ms, 60) : ms));
  const quick = matchMedia("(prefers-reduced-motion: reduce)").matches || location.hash === "#quick";
  const any = (l) => l[Math.floor(Math.random() * l.length)], between = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const press = (el) => new Promise((r) => el.addEventListener("click", r, { once: true }));
  const cell = (n) => { const r = Math.floor((n - 1) / 10), c = (n - 1) % 10; return [(r % 2 ? 9 - c : c) * 100 + 50, 1000 - r * 100 - 50]; };

  // ---------- what this browser remembers: your open matters ----------
  const KEY = "karma-97";
  let past = { lives: 0, owed: [], as: "person" };
  try { past = { ...past, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(past)); } catch {} };

  // ---------- sound: small, made here, and easy to switch off ----------
  let loud = true, ear = null;
  const tone = (f, d = .1, kind = "triangle", v = .12, to = f, later = 0) => {
    if (!loud || !ear) return; const t = ear.currentTime + later, o = ear.createOscillator(), g = ear.createGain();
    o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ear.destination); o.start(t); o.stop(t + d);
  };
  const SOUND = {
    dice: () => [0, .07, .15, .22].forEach((t) => tone(between(180, 320), .04, "square", .05, 120, t)), hop: (i) => tone(330 + i * 26, .07, "triangle", .1),
    climb: () => [0, 1, 2, 3, 4].forEach((i) => tone([392, 440, 523, 587, 784][i], .16, "triangle", .11, [392, 440, 523, 587, 784][i], i * .09)),
    stamp: () => { tone(110, .16, "sine", .4, 45); tone(900, .03, "square", .04, 200); }, page: () => tone(700, .06, "sine", .05, 1200),
    hiss: () => { for (let i = 0; i < 14; i++) tone(between(2600, 5200), .05, "sawtooth", .012, 3000, i * .045); tone(70, .7, "sawtooth", .07, 48); },
    slide: (d) => tone(880, d, "triangle", .13, 90), bump: () => tone(120, .3, "sine", .4, 40), end: () => [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? .9 : .28, "triangle", .13, f, i * .3)),
  };
  $("sound").onclick = () => { loud = !loud; $("sound").setAttribute("aria-pressed", loud); $("sound").firstElementChild.textContent = loud ? "Sound on" : "Sound off"; };

  // ---------- the painted cloth ----------
  const CLOTHS = [CLOTH, "#f6cf8f", "#f3b8a6", "#bfdcc3", "#fdeccb", "#b9cfe0"];
  const MOTIF = {
    lotus: times(5, (i) => at(0, 14, 1, -60 + i * 30, path("M0 0C-9 -12 -7 -26 0 -34C7 -26 9 -12 0 0Z", PINK, 2.4))), sun: times(8, (i) => at(0, 0, 1, i * 45, path("M-6 -17L0 -31L6 -17Z", RED, 2))) + circ(0, 0, 15, GOLD, 2.6),
    fish: path("M-26 0C-12 -20 14 -18 22 0C14 18 -12 20 -26 0ZM20 0L36 -13V13Z", "#4d8fb0", 2.6) + circ(-14, -3, 3, INK, 0), tree: line("M0 30V4", 5, BROWN) + circ(0, -8, 20, LEAF, 2.6) + times(4, (i) => circ([-9, 8, 0, -2][i], [-12, -8, -20, 2][i], 3, RED, 0)),
    moon: path("M10 -24A24 24 0 1 0 10 24A19 19 0 1 1 10 -24Z", "#ffe9b0", 2.6), leaf: path("M0 28C-24 6 -18 -20 0 -32C18 -20 24 6 0 28Z", LEAF, 2.6) + line("M0 26V-18", 2.4),
    pot: path("M-12 -26H12L9 -16C30 -8 26 26 0 28C-26 26 -30 -8 -9 -16Z", "#c9702f", 2.6) + line("M-19 4q19 9 38 0", 2.4, GOLD), bird: at(-4, 0, .5, 0, P.pigeon()),
  };
  const MOTIFS = { 4: "tree", 9: "fish", 18: "lotus", 23: "bird", 30: "pot", 35: "sun", 42: "leaf", 47: "fish", 55: "moon", 59: "lotus", 64: "tree", 69: "pot", 76: "bird", 83: "sun", 88: "leaf", 94: "lotus" };
  const ladder = (a, b, i) => {
    const [x0, y0] = cell(a), [x1, y1] = cell(b), dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), c = [BLUE, RED, LEAF, "#6b4a93"][i % 4], n = Math.round(d / 44);
    return at(x0, y0, 1, Math.atan2(dy, dx) * 180 / Math.PI + 90, times(n, (j) => path(`M-24 ${-(j + .5) * d / n - 6}h48v12h-48Z`, GOLD, 3)) + [-1, 1].map((s) => path(`M${s * 26 - 7} 16V${-d - 16}h14V16Z`, c, 3.4) + circ(s * 26, -d - 20, 9, GOLD, 3)).join(""));
  };
  function cloth(ladders) {
    const petal = (x, y, r) => at(x, y, 1, r, path("M-20 0C-20 -20 -7 -27 0 -32C7 -27 20 -20 20 0Z", GOLD, 2.4) + path("M-9 0C-9 -10 -3 -14 0 -17C3 -14 9 -10 9 0Z", RED, 0));
    const edge = times(25, (i) => petal(i * 43.4 - 21, -3, 0) + petal(i * 43.4 - 21, 1003, 180)) + times(24, (i) => petal(-3, i * 43.4 + 1, -90) + petal(1003, i * 43.4 + 1, 90));
    const squares = times(100, (i) => { const n = i + 1, [x, y] = cell(n), f = n === 97 ? "#e2574c" : n === 100 ? GOLD : CLOTHS[(i * 7 + Math.floor(i / 10) * 3) % 6]; return `<g>${box(x - 50, y - 50, 100, 100, f, 0, 3)}${MOTIFS[n] ? `<g opacity=".8">${at(x + 12, y + 12, .84, 0, MOTIF[MOTIFS[n]])}</g>` : ""}${word(n, x - 42, y - 12, 38, n === 97 ? WHITE : "#5d2a1c", "start")}</g>`; });
    const dome = (x, s, c) => at(x, -34, s, 0, box(-40, -52, 80, 56, CLOTH, 0) + path("M-20 4V-22C-20 -42 20 -42 20 -22V4Z", BLUE) + path("M-50 -52C-54 -92 -16 -98 0 -128C16 -98 54 -92 50 -52Z", c) + line("M0 -128V-146", 5) + circ(0, -148, 6, GOLD));
    const top = `${[[80, 0], [250, 14], [760, 10], [930, -4]].map(([x, d]) => path(`M${x - 64} ${-60 + d}c-26 -4 -20 -32 6 -30c4 -26 44 -28 52 -6c22 -10 44 8 34 24c14 10 2 20 -10 18Z`, WHITE, 3)).join("")}${dome(410, .72, PINK)}${dome(610, .72, PINK)}${dome(510, 1, GOLD)}`;
    return `${top}${box(-44, -38, 1088, 1082, RED, 14, 5)}${edge}${squares}${box(0, 0, 1000, 1000, "none", 0, 6)}${ladders.map(([a, b], i) => ladder(a, b, i)).join("")}<g id="snakes"></g><g id="me"></g><g id="over"></g>`;
  }

  // ---------- one life ----------
  // C a choice, C6>16 a choice on a ladder, S80>58 a snake, Q nothing at all, F the last snake.
  const LIVES = ["C6>16 C24 C31>45 C53 C61>72 S80>58 C66 C74>86 S92>71 C84 Q91 F97", "C5 C13>27 C36>52 S60>41 C49>63 C71>83 S90>68 C77 C85 Q91 F97", "C7>19 C28 C37>50 C58>70 C78 S87>49 C57>69 C77>88 S95>73 C82 Q91 F97"];
  function plan() {
    const steps = any(LIVES).split(" ").map((s) => { const [, t, a, b] = s.match(/(\w)(\d+)(?:>(\d+))?/); return { t, want: +a, by: b ? b - a : 0 }; }), out = []; let p = 1, seen = 0;
    const put = (t, sq, by = 0) => { out.push({ t, sq, to: Math.max(2, sq + by) }); p = Math.max(2, sq + by); };
    for (const { t, want, by } of steps) {
      while (want - p > 12) put("Q", p + between(6, 9));
      put(t, t === "Q" || t === "F" ? want : Math.max(p + 2, Math.min(p + 12, 90, want + between(-1, 1))), by);
      if (t === "C" && ++seen === 2 && past.owed.length) put("P", p + between(5, 8), -between(9, 13));
    }
    return out;
  }

  let here = 1, kind = "person", mood = "smile", clerkMood = "bored";
  const place = (x, y, s = 1, r = 0) => { $("me").setAttribute("transform", `translate(${x} ${y}) rotate(${r}) scale(${s * 1.02})`); };
  const dress = () => { $("me").innerHTML = piece(kind, here, mood); };
  const stand = (n = here) => { const [x, y] = cell(n); place(x + 6, y + 40); };
  const glide = (ms, f) => new Promise((r) => { if (quick) { f(1); return r(); } const t0 = performance.now(), go = (t) => { const u = Math.max(0, Math.min(1, (t - t0) / ms)); f(u); u < 1 ? requestAnimationFrame(go) : r(); }; requestAnimationFrame(go); });
  const soft = (u) => u * u * (3 - 2 * u);
  function says(text, m = "bored") { $("says").textContent = text; if (m !== clerkMood) { clerkMood = m; $("clerk").innerHTML = clerk(m); } }
  const count = () => { $("age").textContent = here; };

  async function walk(to) {
    for (let n = here + 1, i = 0; n <= to; n++, i++) {
      const [x0, y0] = cell(n - 1), [x1, y1] = cell(n); SOUND.hop(i);
      await glide(190, (u) => place(x0 + (x1 - x0) * u + 6, y0 + (y1 - y0) * u + 40 - Math.sin(Math.PI * u) * 46, 1, (n % 2 ? 7 : -7) * Math.sin(Math.PI * u)));
      const older = [13, 20, 40, 62].some((a) => here < a && n >= a); here = n; count(); if (older) dress();
    }
  }
  async function climb(to) {
    const [x0, y0] = cell(here), [x1, y1] = cell(to); SOUND.climb();
    await glide(1000, (u) => { const e = soft(u); place(x0 + (x1 - x0) * e + 6, y0 + (y1 - y0) * e + 40 - Math.abs(Math.sin(u * 16)) * 12, 1, Math.sin(u * 16) * 6); }); here = to; count(); dress(); stand();
  }

  // ---------- dice ----------
  const DOTS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
  const die = (n, x, r) => at(x, 0, 1, r, path("M-24 -20Q-24 -26 -18 -26H18Q24 -26 24 -20V20Q24 28 18 28H-18Q-24 28 -24 20Z", WHITE, 3.4) + path("M-24 16Q0 24 24 16V20Q24 28 18 28H-18Q-24 28 -24 20Z", DARK, 0) + DOTS[n].map(([a, b]) => circ(a * 12, b * 12, n === 1 ? 7 : 4.8, n === 1 ? RED : INK, 0)).join(""));
  const dice = (a, b, r = 0) => { $("dice").innerHTML = die(a, -32, -8 + r) + die(b, 32, 7 - r); };
  async function roll(total) {
    const a = between(Math.max(1, total - 6), Math.min(6, total - 1)), b = total - a; SOUND.dice(); $("roll").disabled = true;
    for (let i = 0; i < 7; i++) { dice(between(1, 6), between(1, 6), between(-30, 30)); await wait(55); }
    dice(a, b); $("total").textContent = `You rolled ${total}`; await wait(320);
  }

  // ---------- the file on the desk ----------
  const file = $("file"), sheet = $("sheet");
  const show = (html, cls = "") => { sheet.className = cls; sheet.innerHTML = html; file.hidden = false; sheet.scrollTop = 0; sheet.querySelector("button")?.focus({ preventScroll: true }); };
  const shut = async () => { file.classList.add("going"); await wait(170); file.hidden = true; file.classList.remove("going"); };
  async function choose(card) {
    show(`<div class="art">${picture(card.pic)}</div><div class="words"><p class="tab">Age ${here}</p><h2>${card.ask}</h2><div class="two"><button class="btn" data-k="a">${card.a.say}</button><button class="btn" data-k="b">${card.b.say}</button></div></div>`, "choice"); SOUND.page();
    const k = await new Promise((r) => sheet.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => r(b.dataset.k), { once: true })));
    const two = sheet.querySelector(".two"); two.outerHTML = `<p class="then">${card[k].then}</p><button class="btn on">Carry on</button>`;
    sheet.querySelector(".art").insertAdjacentHTML("beforeend", `<b class="noted">Noted</b>`); setTimeout(SOUND.stamp, quick ? 0 : 160);
    const go = sheet.querySelector(".on"); go.focus({ preventScroll: true }); await press(go); await shut(); return k;
  }
  async function reveal(card, k, age, last, old) {
    const it = card[k];
    show(`<div class="words head"><p class="tab">${old ? "From your last life" : `Opened when you were ${age}`}</p><h2>${last ? "The last matter" : "About"}: ${it.of}</h2></div><div class="strip">${it.bill.map(([pic, line], i) => `<figure${i ? " hidden" : ""}><div class="art">${picture(pic)}</div><figcaption>${line}</figcaption></figure>`).join("")}</div><button class="btn on">And then?</button>`, last ? "bill last" : "bill"); SOUND.page();
    const go = sheet.querySelector(".on"), pics = sheet.querySelectorAll("figure");
    for (let i = 1; i < 3; i++) { await press(go); pics[i - 1].classList.add("old"); pics[i].hidden = false; SOUND.page(); go.textContent = i === 1 ? "And then?" : last ? "Oh no" : "Down you go"; pics[i].scrollIntoView({ block: "nearest", behavior: quick ? "auto" : "smooth" }); if (i === 2) SOUND.stamp(); }
    await press(go); await shut();
  }

  // ---------- karma ----------
  const SKINS = [[LEAF, GOLD], [BLUE, PINK], ["#6b4a93", GOLD], ["#c9702f", CLOTH]]; let skins = 0;
  async function strike(step, made, { last, old } = {}) {
    const [hx, hy] = cell(step.sq), [tx, ty] = cell(step.to), g = document.createElementNS("http://www.w3.org/2000/svg", "g"); $("snakes").append(g);
    const [body, spots] = last ? [RED, GOLD] : old ? ["#4a4a55", "#cfd3dc"] : SKINS[skins++ % 4], w = last ? 74 : 44;
    const line2 = last ? through([[hx + 6, hy + 6], [hx - 150, hy + 150], [860, 330], [560, 390], [140, 420], [150, 590], [560, 600], [880, 650], [800, 830], [420, 800], [180, 830], [tx + 6, ty + 14]], 14) : winding([hx + 6, hy + 8], [tx + 6, ty + 12], { waves: Math.max(2, Math.round(Math.hypot(hx - tx, hy - ty) / 170)), size: 44, flip: any([1, -1]) });
    const paint = (o) => { g.innerHTML = snake(line2, { w, body, spots, crown: last, ...o }); };
    says(any(old ? SAYS.past : last ? SAYS.last : SAYS.hiss), "smug"); await wait(500); mood = "shock"; dress(); $("cloth").classList.add("shake"); SOUND.hiss();
    await glide(last ? 1500 : 950, (u) => paint({ seen: soft(u), open: u > .8 ? 1 : 0 })); $("cloth").classList.remove("shake"); await wait(350);
    await reveal(made.card, made.k, made.age, last, old);
    SOUND.bump(); await glide(260, (u) => { place(hx + 6, hy + 40 - 24 * u, 1 - u * .96); paint({ open: 1 - u }); }); $("me").innerHTML = "";
    const ms = last ? 3000 : 1500; SOUND.slide(ms / 1000);
    await glide(ms, (u) => { paint({ bulge: u * .97 }); $("age").textContent = Math.round(step.sq + (step.to - step.sq) * u); }); here = step.to; count(); mood = last ? "shock" : "smile"; dress(); SOUND.bump();
    await glide(320, (u) => { const [x, y] = cell(here); place(x + 6, y + 40 - Math.sin(Math.PI * u) * 40, .3 + .7 * u); }); paint({}); g.style.opacity = last ? 1 : .42;
  }

  async function life() {
    kind = past.as; here = 1; mood = "smile"; skins = 0;
    const steps = plan(), made = [], used = new Set(), back = [], owed = [...past.owed], ghost = owed.length ? any(owed) : null; if (ghost) used.add(ghost.id);
    $("cloth").innerHTML = cloth(steps.filter((s) => s.t === "C" && s.to > s.sq).map((s) => [s.sq, s.to])); dress(); stand(); count(); dice(3, 4); $("total").textContent = "";
    const saved = between(0, 1); let first = true;
    says(any(past.lives ? SAYS.again : SAYS.born));
    for (const step of steps) {
      $("roll").disabled = false; if (!first && ["C", "S", "P"].includes(step.t) && Math.random() < .75) says(any(SAYS.roll)); first = false;
      await press($("roll")); await roll(step.sq - here); await walk(step.sq); await wait(200);
      if (step.t === "C") {
        const pool = STORY.filter((s) => !used.has(s.id)), young = pool.filter((s) => s.early), card = any(made.length < 3 && young.length ? young : pool); used.add(card.id);
        made.push({ card, k: await choose(card), age: step.sq });
        if (step.to > step.sq) { says(any(SAYS.up), "calm"); await climb(step.to); } says(any(SAYS.noted));
      } else if (step.t === "Q") says(any(step.sq > 88 ? SAYS.late : SAYS.quiet));
      else if (step.t === "P") { const card = STORY.find((s) => s.id === ghost.id); if (card) { await strike(step, { card, k: ghost.k, age: 0 }, { old: 1 }); back.push(["last life", card[ghost.k].of]); owed.splice(owed.indexOf(ghost), 1); says(any(SAYS.fell)); } else here = step.to; stand(); }
      else {
        const last = step.t === "F", open = made.filter((m, i) => !m.paid && (last || i !== saved)), m = last ? (made[saved].paid ? open[0] : made[saved]) : any(open.length > 2 ? open.slice(0, -1) : open); m.paid = 1;
        await strike(step.t === "F" ? { ...step, to: 1 } : step, m, { last }); back.push([`age ${step.sq}`, m.card[m.k].of]); if (last) return over(m, back, [...owed, ...made.filter((x) => !x.paid).map((x) => ({ id: x.card.id, k: x.k }))]); says(any(SAYS.fell));
      }
    }
  }
  async function over(m, back, owed) {
    says("Case closed.", "calm"); await wait(700); SOUND.end();
    const next = any(REBORN.filter(([k]) => k !== kind)), it = m.card[m.k]; past = { lives: past.lives + 1, owed: owed.slice(-8), as: next[0] }; keep();
    show(`<div class="art">${picture(it.bill[2][0])}<b class="noted">Closed</b></div><div class="words"><p class="tab">You reached 97</p><h2 class="big">Brought down by ${it.of}</h2><p>You ${it.did} when you were ${m.age}. You'd forgotten. The department hadn't.</p>
      <ul>${back.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join("")}</ul><p>${owed.length ? `<b>${owed.length} ${owed.length === 1 ? "matter is" : "matters are"} still open.</b> ${owed.length === 1 ? "It comes" : "They come"} with you.` : "Nothing left open. That never happens."}</p>
      <div class="two"><button class="btn on" id="again">Be born again, as ${next[1]}</button><button class="btn" id="copy">Copy my downfall</button></div></div>`, "over");
    $("copy").onclick = async () => { const t = `I reached 97 and was brought down by ${it.of}. I ${it.did} at age ${m.age}. ${it.bill.map((b) => b[1]).join(" ")}`; try { await navigator.clipboard.writeText(t); $("copy").textContent = "Copied"; } catch { $("copy").textContent = "Couldn't copy"; } };
    await press($("again")); await shut(); return life();
  }

  // ---------- the poster ----------
  function poster() {
    const coil = through([[262, 92], [330, 128], [352, 214], [286, 268], [190, 250], [92, 262], [44, 330], [96, 398], [200, 384], [306, 372], [364, 430], [312, 492], [190, 486], [90, 500], [40, 560]], 14), o = { w: 40, body: LEAF, spots: GOLD };
    const nums = (dx, dy, f, st) => `<text x="${200 + dx}" y="${418 + dy}" font-size="330" text-anchor="middle" class="yatra" fill="${f}" ${st}>97</text>`;
    $("poster").innerHTML = `${times(24, (i) => at(200, 300, 1, i * 15, path("M-26 -760L0 0L26 -760Z", "#f9bd3f", 0)))}${snake(coil, o)}${nums(8, 9, INK, "")}${nums(0, 0, RED, `stroke="${INK}" stroke-width="7" paint-order="stroke"`)}${nums(0, 0, "url(#buti2)", "")}${snake(coil, { ...o, from: .42, to: .66, head: 0 })}${snake(coil, { ...o, from: 0, to: .2, open: 1 })}${at(236, 190, .001, 0, "")}${at(112, 196, .98, -4, piece("person", 8, "smile"))}`;
  }
  poster(); $("clerk").innerHTML = clerk("bored"); $("cloth").innerHTML = cloth([[6, 16], [31, 45], [61, 72]]); dress(); stand(); dice(3, 4);
  if (past.lives) { $("born").textContent = "Be born again"; $("back").textContent = `Welcome back. ${past.owed.length ? `${past.owed.length} old ${past.owed.length === 1 ? "matter is" : "matters are"} waiting.` : "We kept your file."}`; }
  $("born").onclick = async () => { try { ear = new (window.AudioContext || window.webkitAudioContext)(); ear.resume(); } catch {} SOUND.climb(); $("title").classList.add("going"); await wait(450); $("title").hidden = true; $("roll").focus({ preventScroll: true }); life(); };
}
