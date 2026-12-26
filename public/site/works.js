// What you press on a product's page. Needs me.js. Each one fills #show, and each one is there to show why the thing was hard.
{
  const box = document.querySelector("#show[data-show]"), $ = (q) => box.querySelector(q), all = (q) => [...box.querySelectorAll(q)];
  // A row of choices. One is always on, and changing it calls draw with its number.
  const choose = (names, draw, first = 0) => { const b = all(".tabs button"); const on = (n) => { b.forEach((x, i) => x.setAttribute("aria-pressed", String(i === n))); draw(n); }; b.forEach((x, i) => { x.onclick = () => on(i); }); on(first); };
  const tabs = (names, label) => `<div class="tabs" role="group" aria-label="${label}">${names.map((n) => `<button type="button" class="pill">${n}</button>`).join("")}</div>`;
  const SHOW = {
    // One booking, and everything that has to go somewhere because of it. Also how many nights were sold since you arrived: 1,235 million in 2025, by the year's 31,536,000 seconds.
    booking() {
      const names = Object.keys(BOOKED.in), came = Date.now(), { lanes } = BOOKED;
      box.innerHTML = `<p class="since"><b>0</b> nights since you opened this page, at last year’s pace.</p><h2>One booking, four countries</h2>${tabs(names, "Country")}<p class="jobs" role="status"><b></b><span></span></p><div class="lanes"><div class="who">${lanes.map((l) => `<span>${l}</span>`).join("")}</div><ol></ol></div><p class="key soft"><span><i></i>Money</span><span><i class="paper"></i>Paperwork</span></p><p class="soft">${BOOKED.note}</p>`;
      const tick = () => { $(".since b").textContent = Math.floor((Date.now() - came) / 1000 * 1235e6 / 31536e3).toLocaleString("en"); }; tick(); setInterval(tick, 500);
      choose(names, (n) => { const { say, rows } = BOOKED.in[names[n]]; $(".jobs b").textContent = `${rows.length} things to get right`; $(".jobs span").textContent = say;
        $(".lanes ol").innerHTML = rows.map(([what, from, to, paper], i) => { const a = Math.min(from, to), b = Math.max(from, to); return `<li class="${paper ? "paper" : ""}${to < from ? " back-to" : ""}${a > 1 ? " end" : ""}" style="--a:${a};--b:${b};--i:${i}"><span>${what}<em>, ${lanes[from].toLowerCase()} to ${lanes[to].toLowerCase()}</em></span><i></i></li>`; }).join(""); });
    },
    grew() { box.innerHTML = `<ol class="steps">${GREW.map(([a, b, slug]) => `<li><b><a href="../${slug}/">${a}</a></b><span>${b}</span></li>`).join("")}</ol>`; },
    // The request on one side, the answer on the other. The line that makes the difference is marked.
    edges() {
      const lines = (l) => l.map(([k, v, on]) => `<div${on ? ' class="on"' : ""}><dt>${k}</dt><dd>${v}</dd></div>`).join("");
      box.innerHTML = `<h2>Same question, different sale</h2>${tabs(EDGES.map((e) => e.name), "The sale")}<div class="api"><section><h3>You send</h3><p class="path"></p><dl class="send"></dl></section><section role="status"><h3>You get back</h3><p class="path said"></p><dl class="got"></dl></section></div><p class="why"></p><p class="soft">The rules and the examples are from Stripe’s own documentation. I’ve shortened the names. Amounts are in cents.</p>`;
      choose(EDGES, (n) => { const e = EDGES[n]; $(".path").textContent = `POST ${e.to}`; $(".said").textContent = e.answer; $(".send").innerHTML = lines(e.send); $(".got").innerHTML = lines(e.back); $(".why").textContent = e.why; });
    },
    // Three sales, the same work each time. The circle is the price of working out the tax.
    pricing() {
      const { share, fee, sales, ways, note } = FEES, money = (x) => `$${x.toLocaleString("en", { minimumFractionDigits: x % 1 ? 2 : 0 })}`, big = share * sales.at(-1);
      box.innerHTML = `<h2>What working out the tax costs</h2>${tabs(ways.map(([n]) => n), "How it is charged")}<ul class="bills">${sales.map((x) => `<li><span class="coin"><i></i><b></b></span><span>on a ${money(x)} sale</span></li>`).join("")}</ul><p class="why" role="status"></p><p class="soft">${note}</p>`;
      choose(ways, (n) => { $(".bills").classList.toggle("one", n === 2); $(".why").textContent = ways[n][1]; all(".bills li").forEach((li, i) => { const x = n ? fee : share * sales[i]; li.querySelector("i").style.setProperty("--r", n === 2 ? .2 : Math.max(.14, Math.sqrt(x / big))); li.querySelector("b").textContent = n === 2 ? "Included" : money(x); }); });
    },
    // A shop grows, and with every state it reaches there is another form. Then somebody else fills them in.
    states() {
      box.innerHTML = `<h2>Your shop starts selling across the US</h2><label class="slide">Drag to grow<input type="range" min="1" max="${ORDER.length}" value="14"></label><div class="us" aria-hidden="true">${TILES.map(([t, x, y]) => `<i data-t="${t}" class="${NONE.includes(t) ? "none" : ""}" style="grid-area:${y + 1}/${x + 1}">${t}</i>`).join("")}</div><p class="jobs" role="status"><b></b><span></span></p><p><button type="button" class="pill full">Give your details once</button></p><p class="soft">${CLOCK}</p>`;
      const tile = Object.fromEntries(all(".us i").map((t) => [t.dataset.t, t])), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let run = 0;
      const say = (a, b) => { $(".jobs b").textContent = a; $(".jobs span").textContent = b; };
      const draw = () => { run++; const n = +$("input").value; ORDER.forEach((t, i) => { tile[t].classList.toggle("due", i < n); tile[t].classList.remove("in"); }); $("input").setAttribute("aria-valuetext", `${n} states`); say(n === 1 ? "1 form to fill in" : `${n} forms to fill in`, n === 1 ? "One state. This is still fine." : n < 10 ? "Each on its own website, with its own questions." : n < 30 ? "Somebody at your company does this now. It wasn’t in the job description." : "Everywhere with a sales tax. Five states have none, and you think about them often."); $("button").disabled = false; };
      $("button").onclick = () => { const mine = ++run, n = +$("input").value; $("button").disabled = true; say("1 form", "Yours. Stripe sends the rest."); ORDER.slice(0, n).forEach((t, i) => setTimeout(() => { if (mine !== run) return; tile[t].classList.add("in"); if (i === n - 1) say("Registered", n === 1 ? "In one state, from one form." : `In ${n} states, from one form.`); }, calm ? 0 : 350 + i * Math.min(110, 2600 / n))); };
      $("input").oninput = draw; draw();
    },
    // The whole shopping trip, one part at a time.
    trip() {
      const [what, shops, when] = PRICES, most = Math.max(...shops.map(([, p]) => p)), least = Math.min(...shops.map(([, p]) => p));
      const screen = ({ head, rows, path, prices }) => prices ? `<h3>${what}</h3><ul class="shops">${shops.map(([city, p]) => `<li class="${p === least ? "least" : ""}"><span>${city}</span><i style="--w:${p / most * 100}%"></i><span>€${p.toLocaleString("en")}</span></li>`).join("")}</ul><p class="soft">${when}</p>` : `<h3>${head}</h3>${rows ? `<ul class="finds">${rows.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ul>` : `<ol class="path-of">${path.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ol>`}`;
      box.innerHTML = `<h2>A shopping trip, start to finish</h2>${tabs(TRIP.map(([n]) => n), "Part of the trip")}<p class="did" role="status"></p><div class="card"></div><p class="soft">Drawn for this page. Not the real screens.</p>`;
      choose(TRIP, (n) => { $(".did").textContent = TRIP[n][1]; $(".card").innerHTML = screen(TRIP[n][2]); });
    },
    // Two phones on the same bad network. Then the page itself goes slow for a few seconds.
    // The page itself goes slow for a few seconds. Text comes back a line at a time, the way it did.
    slow() {
      const phone = (name) => `<figure><div class="phone" data-at="0" aria-hidden="true"><div class="top"><i></i><i></i></div><div class="goods">${"<div><i></i><s></s><s></s></div>".repeat(4)}</div><p></p></div><figcaption>${name}</figcaption></figure>`, { tricks, visits, plain, note } = LITE; let run = 0, timers = [];
      box.innerHTML = `<h2>The same shop on the same slow network</h2>${tabs(visits.map(([n]) => n), "Visit")}<div class="phones">${phone("Everything at once")}${phone("A bit at a time")}</div><p class="why" role="status"></p><p><button type="button" class="pill again">Load it again</button></p><ol class="tricks">${tricks.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ol><p class="soft">${note}</p><h2>Or try it on this page</h2><p><button type="button" class="pill" id="bad">See this page on a bad connection</button></p><p class="soft" id="badsay" role="status"></p>`;
      const [a, b] = all(".phone"), lit = (n) => all(".tricks li").forEach((li, i) => li.classList.toggle("on", i === n));
      const load = (v) => {
        run = v; timers.forEach(clearTimeout); const [, steps, end] = visits[v], done = Math.max(plain[v], steps.at(-1)[0]) + 300, later = (f, t) => timers.push(setTimeout(f, t)); timers = [];
        for (const p of [a, b]) { p.dataset.at = 0; p.lastElementChild.textContent = ""; } lit(-1); $(".why").textContent = "Loading.";
        for (const [t, far, trick] of steps) later(() => { b.dataset.at = far; lit(trick); }, t);
        if (plain[v]) later(() => { a.dataset.at = 4; }, plain[v]); else later(() => { a.lastElementChild.textContent = "No internet"; }, 500);
        later(() => { $(".why").textContent = end; }, done);
      };
      $(".again").onclick = () => load(run); choose(visits, load);
      const calm = matchMedia("(prefers-reduced-motion: reduce)"); let busy = 0;
      $("#bad").onclick = () => {
        if (busy) return; busy = 1; const parts = [...document.querySelectorAll("main .lead, main .words > div, main .more, main .aside, main footer")], say = $("#badsay"), gap = calm.matches ? 500 : 900;
        parts.forEach((p) => { p.style.visibility = "hidden"; }); say.textContent = "Loading. Try not to press anything twice.";
        parts.forEach((p, i) => setTimeout(() => { p.style.visibility = ""; if (i === 1) say.textContent = "Still loading. The bus has reached your stop."; if (i === parts.length - 1) { say.textContent = `There. ${Math.round(gap * (parts.length + 1) / 1000)} seconds, and there wasn’t even a picture.`; busy = 0; } }, gap * (i + 2)));
      };
    },
  };
  if (box) SHOW[box.dataset.show]?.();
}
