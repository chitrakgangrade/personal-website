// What you press on a product's page. Needs me.js. Each one fills #show, and each one is there to show why the thing was hard.
{
  const box = document.querySelector("#show[data-show]"), $ = (q) => box.querySelector(q), all = (q) => [...box.querySelectorAll(q)];
  // A row of choices. One is always on, and changing it calls draw with its number.
  const choose = (names, draw, first = 0) => { const b = all(".tabs button"); const on = (n) => { b.forEach((x, i) => x.setAttribute("aria-pressed", String(i === n))); draw(n); }; b.forEach((x, i) => { x.onclick = () => on(i); }); on(first); };
  const tabs = (names, label) => `<div class="tabs" role="group" aria-label="${label}">${names.map((n) => `<button type="button" class="pill">${n}</button>`).join("")}</div>`;
  const SHOW = {
    // One booking in four countries, and how many nights were sold since you arrived: 1,235 million in 2025, by the year's 31,536,000 seconds.
    booking() {
      const names = Object.keys(BOOKED.in), came = Date.now();
      box.innerHTML = `<p class="since"><b>0</b> nights since you opened this page, at last year’s pace.</p><h2>One booking, four countries</h2>${tabs(names, "Country")}<dl class="facts" role="status">${BOOKED.rows.map((r) => `<div><dt>${r}</dt><dd></dd></div>`).join("")}</dl><p class="soft">${BOOKED.note}</p>`;
      const tick = () => { $(".since b").textContent = Math.floor((Date.now() - came) / 1000 * 1235e6 / 31536e3).toLocaleString("en"); }; tick(); setInterval(tick, 500);
      choose(names, (n) => all("dd").forEach((d, i) => { d.textContent = BOOKED.in[names[n]][i]; }));
    },
    grew() { box.innerHTML = `<ol class="steps">${GREW.map(([a, b, slug]) => `<li><b><a href="../${slug}/">${a}</a></b><span>${b}</span></li>`).join("")}</ol>`; },
    // The request on one side, the answer on the other. The line that makes the difference is marked.
    edges() {
      const lines = (l) => l.map(([k, v, on]) => `<div${on ? ' class="on"' : ""}><dt>${k}</dt><dd>${v}</dd></div>`).join("");
      box.innerHTML = `<h2>Same question, different sale</h2>${tabs(EDGES.map((e) => e.name), "The sale")}<div class="api"><section><h3>You send</h3><p class="path"></p><dl class="send"></dl></section><section role="status"><h3>You get back</h3><p class="path said"></p><dl class="got"></dl></section></div><p class="why"></p><p class="soft">The rules and the examples are from Stripe’s own documentation. I’ve shortened the names. Amounts are in cents.</p>`;
      choose(EDGES, (n) => { const e = EDGES[n]; $(".path").textContent = `POST ${e.to}`; $(".said").textContent = e.answer; $(".send").innerHTML = lines(e.send); $(".got").innerHTML = lines(e.back); $(".why").textContent = e.why; });
    },
    // Three ways to charge for the same work. Moving the price of a sale changes only one of them.
    pricing() {
      const money = (x) => `$${x.toLocaleString("en", { maximumFractionDigits: 0 })}`, { sales, plans, names } = FEES; let plan = 1;
      box.innerHTML = `<h2>One month of tax, three ways to pay</h2><p class="soft">Sales in the month</p>${tabs(plans.map(([n]) => n.toLocaleString("en")), "Sales in the month")}<label class="slide">Each sale is <b></b><input type="range" min="0" max="${sales.length - 1}" value="2"></label><ul class="shops fees">${names.map((n) => `<li><span>${n}</span><i></i><span></span></li>`).join("")}</ul><p class="why" role="status"></p><p class="soft">${FEES.note}</p>`;
      const draw = () => {
        const worth = sales[+$("input").value], [n, sub] = plans[plan], bills = [FEES.share * worth * n, FEES.fee * n, sub], most = Math.max(...bills), least = Math.min(...bills);
        $(".slide b").textContent = money(worth); $("input").setAttribute("aria-valuetext", money(worth));
        all(".fees li").forEach((li, i) => { li.classList.toggle("least", bills[i] === least); li.children[1].style.setProperty("--w", `${Math.max(2, bills[i] / most * 100)}%`); li.children[2].textContent = money(bills[i]); });
        $(".why").textContent = worth < 50 ? "Small sales. A share is by far the cheapest, because fifty cents is a lot to pay on a coffee." : worth < 100 ? "Still cheapest as a share, but it’s catching up." : worth === 100 ? "At $100 a sale, the share and the fee are the same. After this they swap places." : worth < 1000 ? "Now the share is the expensive one. The work hasn’t changed." : "Same sums, same work, and a very different bill. This is who the fee was for.";
      };
      $("input").oninput = draw; choose(plans, (i) => { plan = i; draw(); }, 1);
    },
    deadlines() {
      const [ask, states, end] = DEADLINES; box.innerHTML = `<h2>${ask}</h2>${tabs(states.map(([n]) => n), "State")}<div class="answer" role="status"><b></b><p></p></div><p class="soft">${end}</p>`;
      choose(states, (n) => { $(".answer b").textContent = states[n][1]; $(".answer p").textContent = states[n][2]; });
    },
    prices() {
      const [what, shops] = PRICES, home = shops[0][1], most = Math.max(...shops.map(([, p]) => p));
      box.innerHTML = `<h2>${what}</h2><ul class="shops">${shops.map(([city, price], i) => `<li><button type="button" aria-pressed="false" data-i="${i}"><span>${city}</span><i style="--w:${price / most * 100}%"></i><span>€${price.toLocaleString("en")}</span></button></li>`).join("")}</ul><div class="answer" role="status"><b></b><p></p></div><h2>${TRIP[0]}</h2><ol class="steps">${TRIP[1].map(([x, y]) => `<li><b>${x}</b><span>${y}</span></li>`).join("")}</ol>`;
      const b = all(".shops button"), on = (n) => { const d = shops[n][1] - home; b.forEach((x, i) => x.setAttribute("aria-pressed", String(i === n))); $(".answer b").textContent = d ? `€${Math.abs(d)} ${d < 0 ? "less" : "more"}` : "Home"; $(".answer p").textContent = shops[n][2]; };
      b.forEach((x, i) => { x.onclick = () => on(i); }); on(1);
    },
    // The page itself goes slow for a few seconds. Text comes back a line at a time, the way it did.
    slow() {
      box.innerHTML = `<p><button type="button" class="pill">See this page on a bad connection</button></p><p class="soft" role="status"></p>`;
      const calm = matchMedia("(prefers-reduced-motion: reduce)"); let busy = 0;
      $("button").onclick = () => {
        if (busy) return; busy = 1; const parts = [...document.querySelectorAll("main .lead, main .words > div, main .more, main .aside, main footer")], say = $("[role=status]"), gap = calm.matches ? 500 : 900;
        parts.forEach((p) => { p.style.visibility = "hidden"; }); say.textContent = "Loading. Try not to press anything twice.";
        parts.forEach((p, i) => setTimeout(() => { p.style.visibility = ""; if (i === 1) say.textContent = "Still loading. The bus has reached your stop."; if (i === parts.length - 1) { say.textContent = `There. ${Math.round(gap * (parts.length + 1) / 1000)} seconds, and there wasn’t even a picture.`; busy = 0; } }, gap * (i + 2)));
      };
    },
  };
  if (box) SHOW[box.dataset.show]?.();
}
