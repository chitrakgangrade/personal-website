// Connects two phones directly to each other. PeerJS's free public service only introduces them; after that the game
// goes from phone to phone. Nothing is stored anywhere but on the two phones.
// The one who starts the game waits at an address made from the code. The other calls it, and keeps calling if the line drops.
function phoneLink({ code, host, state, heard, changed, prefix = "cg-bingo-v1-" }) {
  const at = prefix + code.toLowerCase(), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const options = local ? { host: location.hostname, port: 9000, path: "/", debug: 0 } : { debug: 0 };
  let peer = null, line = null, last = 0, closed = false, wait = 0, status = "connecting";
  const set = (s) => { if (s !== status) { status = s; changed(s); } };
  const later = (f, ms) => { clearTimeout(wait); wait = setTimeout(() => { if (!closed) f(); }, ms); };
  const use = (c) => {
    c.on("open", () => { if (closed) return; if (line && line !== c) line.close(); line = c; last = Date.now(); set("on"); c.send({ s: state() }); });
    c.on("data", (d) => { if (closed || typeof d !== "object" || !d) return; last = Date.now(); if (line === c) set("on"); if (d.s) heard(d.s); });
    c.on("close", () => { if (line === c) { line = null; set("away"); if (!host) later(call, 1200); } });
    c.on("error", () => {});
  };
  const call = () => { if (closed || line?.open) return; if (!peer || peer.destroyed) return start(); if (peer.disconnected) { peer.reconnect(); return later(call, 1500); } use(peer.connect(at, { reliable: true })); later(call, 6000); };
  const start = () => {
    if (closed) return; peer?.destroy();
    peer = host ? new Peer(at, options) : new Peer(options);
    peer.on("open", () => { if (host) { if (!line) set("waiting"); } else call(); });
    peer.on("connection", use);
    peer.on("disconnected", () => { if (!closed && !peer.destroyed) later(() => { try { peer.reconnect(); } catch { start(); } }, 1500); });
    peer.on("error", (e) => {
      if (e.type === "peer-unavailable") { set("missing"); return later(call, 2500); }
      if (e.type === "browser-incompatible") return set("cannot");
      // "unavailable-id" is usually this same phone a moment ago, so wait for the old line to clear.
      if (!line?.open) { set(e.type === "unavailable-id" ? "connecting" : "trouble"); later(start, 3000); }
    });
  };
  const beat = setInterval(() => {
    if (line?.open) { try { line.send({ hi: 1 }); } catch {} if (Date.now() - last > 9000) { const old = line; line = null; old.close(); set("away"); if (!host) later(call, 300); } }
  }, 3000);
  const woke = () => { if (!document.hidden && !line?.open) host ? (peer?.disconnected && !peer.destroyed ? peer.reconnect() : peer?.destroyed && start()) : call(); };
  document.addEventListener("visibilitychange", woke); addEventListener("online", woke); start();
  return {
    send: () => { if (line?.open) line.send({ s: state() }); },
    get status() { return status; },
    end: () => { closed = true; clearTimeout(wait); clearInterval(beat); document.removeEventListener("visibilitychange", woke); removeEventListener("online", woke); line?.close(); peer?.destroy(); },
  };
}
