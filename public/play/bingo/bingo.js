// The game. Each phone keeps its own card and its own calls, and sends all of it every time, so a dropped line never loses a move.
{
  const $ = (id) => document.getElementById(id), keep = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const five = [0, 1, 2, 3, 4], LINES = [...five.map((r) => five.map((c) => r * 5 + c)), ...five.map((c) => five.map((r) => r * 5 + c)), [0, 6, 12, 18, 24], [4, 8, 12, 16, 20]];
  const shuffle = () => { const a = Array.from({ length: 25 }, (_, i) => i + 1); for (let i = 24; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const full = (card, called) => LINES.filter((l) => l.every((i) => called.has(card[i])));
  const TURN = Array.from({ length: 25 }, () => Math.round(Math.random() * 40 - 20) + "deg");
  const pid = keep.get("bingo.pid") ?? "p" + Math.random().toString(36).slice(2, 10); keep.set("bingo.pid", pid);
  let me = null, them = null, link = null;

  // What comes from the other phone is checked before it is used.
  const check = (o) => {
    if (!o || typeof o !== "object") return null; const b = Array.isArray(o.b) ? o.b.map(Number) : [];
    if (b.length !== 25 || new Set(b).size !== 25 || b.some((n) => !(n >= 1 && n <= 25))) return null;
    const c = (Array.isArray(o.c) ? o.c : []).slice(0, 25).filter((x) => Array.isArray(x) && x.length === 2).map(([i, n]) => [i | 0, n | 0]).filter(([i, n]) => i >= 0 && i < 25 && n >= 1 && n <= 25);
    return { g: String(o.g ?? ""), pid: String(o.pid ?? "").slice(0, 20), nm: String(o.nm ?? "").slice(0, 16), host: !!o.host, mode: o.mode === 5 ? 5 : 1, r: Math.max(1, o.r | 0), v: Math.max(0, o.v | 0), b, c };
  };
  const save = () => keep.set("bingo.game", me && { me, them });
  const share = () => { me.v++; save(); link?.send(); render(); };
  function heard(raw) {
    const s = check(raw); if (!me || !s || s.g !== me.g || s.pid === pid || s.host === me.host) return;
    if (them && them.pid !== s.pid && them.c.length + me.c.length > 0 && link?.status === "on" && !me.host) return;
    if (them?.pid === s.pid && ((s.r - them.r) || (s.c.length - them.c.length) || (s.v - them.v)) <= 0) return;
    them = s; if (s.r > me.r) { me.r = s.r; me.b = shuffle(); me.c = []; return share(); }
    if (!me.host) me.mode = s.mode; save(); render();
  }

  function now() { // the game as it stands, worked out from both phones' calls
    const o = them?.r === me.r ? them : null, mode = me.host ? me.mode : them?.mode ?? 1, first = me.host === (me.r % 2 === 1), seen = new Set(), calls = [];
    for (const x of [...me.c.map(([i, n]) => ({ i, n, mine: 1 })), ...(o?.c ?? []).map(([i, n]) => ({ i, n, mine: 0 }))].sort((a, b) => a.i - b.i || b.mine - a.mine)) if (!seen.has(x.n)) { seen.add(x.n); calls.push(x); }
    let won = null; const set = new Set();
    for (const x of calls) { set.add(x.n); const m = full(me.b, set).length >= mode, t = o && full(o.b, set).length >= mode; if (m || t) { won = m && t ? "tie" : m ? "me" : "them"; break; } }
    return { o, mode, calls, set, won, mine: (calls.length % 2 === 0) === first };
  }

  const cells = (card, set, last) => card.map((n, i) => `<button class="cell${set.has(n) ? " m" : ""}${n === last ? " last" : ""}" data-n="${n}" style="--r:${TURN[i]}" aria-label="${n}${set.has(n) ? ", called" : ""}"><span>${n}</span></button>`).join("");
  const strokes = (card, set) => full(card, set).map((l) => { const p = (i) => [i % 5 + .5, Math.floor(i / 5) + .5], [ax, ay] = p(l[0]), [zx, zy] = p(l[4]), dx = (zx - ax) * .1, dy = (zy - ay) * .1; return `<line x1="${ax - dx}" y1="${ay - dy}" x2="${zx + dx}" y2="${zy + dy}"/>`; }).join("");
  const plural = (n) => `${n} line${n === 1 ? "" : "s"}`;
  let drawn = "";

  function render() {
    $("lobby").hidden = !!me; $("game").hidden = !me; if (!me) return;
    const d = now(), name = them?.nm || "They", last = d.calls.at(-1), mineLines = full(me.b, d.set).length, theirLines = d.o ? full(d.o.b, d.set).length : 0, on = link?.status === "on", can = !!d.o && !d.won && d.mine;
    $("code").textContent = me.g; $("meName").textContent = me.nm ? `${me.nm} (you)` : "You"; $("meLines").textContent = plural(mineLines);
    $("themName").textContent = them ? them.nm || "Player two" : "Waiting"; $("themLines").textContent = them ? plural(theirLines) : "not here yet"; $("dot").classList.toggle("on", on);
    $("meBox").classList.toggle("turn", can); $("themBox").classList.toggle("turn", !!d.o && !d.won && !d.mine);
    const lit = d.won === "me" || d.won === "tie" ? 5 : d.mode === 5 ? Math.min(5, mineLines) : 0; [...$("letters").children].forEach((el, i) => el.classList.toggle("lit", i < lit));
    const key = JSON.stringify([me.b, d.calls]); if (key !== drawn) { drawn = key; $("grid").innerHTML = cells(me.b, d.set, last?.n); $("strokes").innerHTML = strokes(me.b, d.set); }
    $("grid").classList.toggle("can", can);
    $("status").className = d.won ? "win" : "";
    $("status").textContent = !them ? "Send them the link" : d.won === "me" ? "BINGO! You win" : d.won === "them" ? `${name} won` : d.won === "tie" ? "It's a tie!" : them.r < me.r ? "Waiting for them to deal again" : d.mine ? "Your turn. Tap a number." : `${them.nm ? them.nm + "'s" : "Their"} turn`;
    $("lastcall").textContent = !them ? "" : last ? `${last.mine ? "You" : name} called` : d.mine ? "You go first" : `${name} go${them.nm ? "es" : ""} first`; if (last && them) $("lastcall").append(Object.assign(document.createElement("b"), { textContent: last.n }));
    const started = d.calls.length > 0; $("send").hidden = !!them || !me.host; $("shuffle").hidden = started; $("again").hidden = !d.won; $("mode").hidden = started;
    for (const b of $("mode").querySelectorAll("button")) { b.classList.toggle("on", +b.dataset.m === d.mode); b.setAttribute("aria-pressed", +b.dataset.m === d.mode); b.disabled = !me.host; }
    $("hist").innerHTML = d.calls.map((x) => `<i class="${x.mine ? "" : "o"}">${x.n}</i>`).join("");
    $("theirs").hidden = !(d.won && d.o); if (d.won && d.o) { $("theirsName").textContent = `${them.nm ? them.nm + "'s" : "Their"} card`; $("theirGrid").innerHTML = cells(d.o.b, d.set, last?.n); $("theirStrokes").innerHTML = strokes(d.o.b, d.set); }
    $("link").textContent = { on: "", waiting: them ? `${name} ${them.nm ? "has" : "have"} the game closed. It carries on when they're back.` : "Keep this page open while they join.", connecting: "Connecting…", missing: me.host ? "" : them ? "They have the game closed. It carries on when they're back." : "Looking for the game. Ask them to open it on their phone.", away: "The line dropped. Reconnecting…", trouble: "No connection right now. Trying again…", cannot: "This browser can't connect two phones. Try Chrome or Safari." }[link?.status ?? "connecting"];
  }

  function open() { link?.end(); drawn = ""; link = phoneLink({ code: me.g, host: me.host, state: () => me, heard, changed: render }); history.replaceState(null, "", "#" + me.g); render(); }
  function begin(host, code) { me = { g: code, pid, nm: $("name").value.trim().slice(0, 16), host, mode: 1, r: 1, v: 0, b: shuffle(), c: [] }; them = null; save(); open(); scrollTo(0, 0); }
  const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ", inLink = () => /^#([A-Za-z]{4})$/.exec(location.hash)?.[1].toUpperCase();

  $("name").value = keep.get("bingo.name") ?? ""; $("name").oninput = () => keep.set("bingo.name", $("name").value.trim());
  $("new").onclick = () => begin(true, Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(""));
  $("codeIn").oninput = (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ""); };
  const join = () => { const c = $("codeIn").value; c.length === 4 ? begin(false, c) : $("codeIn").focus(); }; $("join").onclick = join; $("codeIn").onkeydown = (e) => { if (e.key === "Enter") join(); };
  $("accept").onclick = () => begin(false, inLink());
  $("send").onclick = async () => {
    const url = location.origin + location.pathname + "#" + me.g;
    try { if (navigator.share) return await navigator.share({ title: "Bingo for two", text: "Play bingo with me", url }); await navigator.clipboard.writeText(url); $("send").textContent = "Link copied"; setTimeout(() => { $("send").textContent = "Send the link"; }, 2000); } catch (e) { if (e.name !== "AbortError") $("lastcall").textContent = url; }
  };
  $("grid").onclick = (e) => { const n = +e.target.closest(".cell")?.dataset.n, d = me && now(); if (!n || !d.o || d.won || !d.mine || d.set.has(n)) return; me.c.push([d.calls.length, n]); navigator.vibrate?.(15); share(); };
  $("shuffle").onclick = () => { if (!now().calls.length) { me.b = shuffle(); share(); } };
  $("again").onclick = () => { me.r++; me.b = shuffle(); me.c = []; share(); };
  $("mode").onclick = (e) => { const m = +e.target.closest("[data-m]")?.dataset.m; if (m && me.host && !now().calls.length) { me.mode = m; share(); } };
  $("leave").onclick = () => { link?.end(); link = null; me = them = null; keep.set("bingo.game", null); history.replaceState(null, "", location.pathname); $("invited").hidden = true; render(); };

  // Carry on with a game that was open, unless the link is for another one.
  const old = keep.get("bingo.game"), mine = check(old?.me), code = inLink();
  if (mine && (!code || code === mine.g)) { me = { ...mine, pid }; them = check(old.them); open(); } else { if (code) { $("invited").hidden = false; $("invite").textContent = `You're invited to game ${code}`; } render(); }
}
