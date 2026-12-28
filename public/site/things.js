// What you see or press on a thing's own page. Needs me.js. Each one fills #show and changes one thing at a time.
{
  const box = document.querySelector("#show[data-show]"), $ = (q) => box.querySelector(q), all = (q) => [...box.querySelectorAll(q)];
  const pill = (t) => `<button type="button" class="pill">${t}</button>`;
  const SHOW = {
    // The site's colours through a day, with the same rule as the front page.
    hours() {
      const faces = { work: ["#ffa9c2", "#35061a", "#6e2540", "Pink. I’m at work."], make: ["#3fcf8a", "#04291a", "#0a4a30", "Green. I’m home, building something."], walk: ["#ffcd1f", "#271c00", "#5c4700", "Yellow. It’s the weekend, and I’m out for a walk."], read: ["#1b3c9c", "#f5f3ff", "#b9c6f5", "Blue. I’m reading, or asleep."] }, root = document.documentElement.style;
      let weekend = false; box.innerHTML = `<div class="hours"><p class="now" id="at"></p><p id="say" role="status"></p><input type="range" min="0" max="47" value="37" aria-label="Time of day"><div><button type="button" class="pill" data-w="0">A weekday</button><button type="button" class="pill" data-w="1">The weekend</button></div></div>`;
      const set = () => { const n = +$("input").value, h = n / 2, f = faces[h >= 22 || h < 8 ? "read" : weekend ? "walk" : h < 18 ? "work" : "make"], t = `${String(Math.floor(h)).padStart(2, "0")}:${n % 2 ? "30" : "00"}`; $("#at").textContent = t; $("#say").textContent = f[3]; $("input").setAttribute("aria-valuetext", t); ["--bg", "--ink", "--soft"].forEach((k, i) => root.setProperty(k, f[i])); all("[data-w]").forEach((b) => b.setAttribute("aria-pressed", String(!!+b.dataset.w === weekend))); };
      $("input").oninput = set; all("[data-w]").forEach((b) => { b.onclick = () => { weekend = !!+b.dataset.w; set(); }; }); set();
    },
    chores() {
      const due = (d) => (d < -1 ? `${-d} days late` : d === -1 ? "1 day late" : d === 0 ? "today" : `in ${d} days`); let left = CHORES.list.map((c) => c[2]);
      box.innerHTML = `<div class="says">${CHORES.say.map(([t]) => `<button type="button">${t}</button>`).join("")}</div><p class="reply" role="status">Press one to see what it does.</p><ul class="chores"></ul>`;
      const draw = (pick, done = []) => { $(".chores").classList.toggle("some", !!pick); $(".chores").innerHTML = CHORES.list.map(([t], i) => `<li class="${done.includes(i) ? "done" : left[i] <= 0 ? "late" : ""}${pick?.includes(i) ? " pickd" : ""}"><i></i><span>${t}</span><span>${done.includes(i) ? "done today" : due(left[i])}</span></li>`).join(""); };
      all(".says button").forEach((b, n) => { b.onclick = () => {
        const [, kind, which, reply] = CHORES.say[n]; let text = reply; all(".says button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        if (kind === "done") { which.forEach((i) => { left[i] = CHORES.list[i][3]; }); draw(null, which); }
        if (kind === "quick") { const q = CHORES.list.map((_, i) => i).filter((i) => CHORES.list[i][4] && left[i] <= 0), names = q.map((i) => CHORES.list[i][0].toLowerCase()); text = q.length > 1 ? `${["", "", "Two", "Three", "Four"][q.length]} quick ones: ${names.slice(0, -1).join(", ")} and ${names.at(-1)}.` : q.length ? `Just the ${names[0]}. You have done the rest.` : "The quick ones are done. There is still the extractor fan."; draw(q.length ? q : [4]); }
        if (kind === "ask") draw(which); $(".reply").textContent = text;
      }; }); draw();
    },
    news() { box.innerHTML = `<div class="chat" aria-label="Example messages from Warren"><p>Spotify reported this morning. Subscribers are up and the outlook is unchanged.</p><p>Does it matter? Not much. The plan you follow hasn’t changed.</p><p>Nothing for you to do. I’ll write again when something does.</p><p class="tag">Example, made up. An early version, and not financial advice.</p></div>`; },
    morning() { box.innerHTML = `<div class="chat"><p>Good morning. Here is how you slept, how you trained and what I think about both.</p><p class="tag">Made up. The real ones have numbers in them, and those stay between us.</p></div>`; },
    team() { box.innerHTML = `<ol class="steps">${[["Me", "I write the idea on a board. A sentence is enough."], ["Product manager", "Decides whether it’s worth doing, and writes down what “done” means. It can say no."], ["Designer", "Draws it, if there is something to look at."], ["Engineer", "Builds it."], ["Tester", "Tries to break it, and lists everything it couldn’t check."], ["Reviewer", "Compares the result with what I asked for."], ["Me again", "I try it, and say yes or no."]].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ol>`; },
    // The outline of each bit, its colour, and where its number goes. It is meant to be hard to guess at first.
    duck() {
      const bits = [["M18 196Q84 178 150 196T282 196V226H18Z", "#4d8fd6", 150, 217], ["M46 128C30 104 40 84 54 78C70 112 118 108 160 106C176 104 190 100 196 96C236 108 252 132 244 160C236 184 206 193 150 193C84 193 52 172 46 128Z", "#ffcd1f", 206, 158], ["M86 138C112 122 156 126 172 146C156 172 104 172 86 138Z", "#f0a018", 130, 152], ["M174 102A44 44 0 1 1 240 98C226 108 194 112 174 102ZM250 66L286 78L248 90Z", "#ffcd1f", 202, 92]];
      const say = ["Nothing yet. It could be anything.", "One bit done. It could still be anything.", "Two. I have a theory.", "Three. It’s probably not a car.", "It’s a duck."];
      box.innerHTML = `<svg id="duck" viewBox="0 0 300 236" aria-hidden="true">${bits.map(([d, c, x, y], i) => `<path d="${d}" data-bit style="--c:${c}"/><text x="${x}" y="${y}">${i + 1}</text>`).join("")}<circle cx="219" cy="70" r="5.5" fill="var(--ink)"/></svg><p role="status">${say[0]}</p>${pill("Colour the next bit")}`;
      const press = (x) => { const p = all("[data-bit]"); if (p.every((q) => q.classList.contains("on"))) p.forEach((q) => { q.classList.remove("on"); q.nextElementSibling.classList.remove("gone"); }); else { x = x && !x.classList.contains("on") ? x : p.find((q) => !q.classList.contains("on")); x.classList.add("on"); x.nextElementSibling.classList.add("gone"); } const n = p.filter((q) => q.classList.contains("on")).length; $("p").textContent = say[n]; $("button").textContent = n === p.length ? "Start again" : "Colour the next bit"; };
      $("button").onclick = () => press(); all("[data-bit]").forEach((x) => { x.onclick = () => press(x); });
    },
    triangle() {
      const sides = ["Poor me", "That bad person", "What do I do now?"], say = ["Side one. It’s very comfortable here.", "Side two. Also popular.", "Side three. Nobody stays long."]; let n = 0;
      box.innerHTML = `<svg id="tri" viewBox="30 6 240 206" role="img" aria-label="${sides[0]}"><g class="spin"><path d="M150 14 261 206H39Z"/><path d="M150 72 211 177H89Z"/>${sides.map((t, i) => `<g transform="rotate(${i * -120} 150 142)"><text x="150" y="198" class="${i ? "" : "up"}">${t}</text></g>`).join("")}</g></svg><p role="status">${say[0]}</p>${pill("Turn it")}`;
      $("button").onclick = () => { n++; $(".spin").style.transform = `rotate(${n * 120}deg)`; all("text").forEach((t, i) => t.classList.toggle("up", i === n % 3)); $("p").textContent = say[n % 3]; $("svg").setAttribute("aria-label", sides[n % 3]); };
    },
  };
  if (box) SHOW[box.dataset.show]?.();
}
