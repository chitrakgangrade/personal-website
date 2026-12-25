// The AI menu in the header, as on the front page: copy the whole text, open in a chat, or read the plain text. Nothing is sent from here.
{
  const bar = document.getElementById("aimenu"), btn = bar.querySelector(".aibtn"), pop = bar.querySelector(".aipop"), note = bar.querySelector(".aimsg-top"), tx = bar.querySelector(".aibtn-t");
  const TEXT = new URL(bar.dataset.text, location.href).href;
  const get = () => fetch(TEXT + "all.txt").then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); });
  const copy = async () => {
    let say;
    try {
      // Safari only allows the copy if it starts inside the click, so the text is handed over as a promise.
      if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ "text/plain": get().then((t) => new Blob([t], { type: "text/plain" })) })]);
      else await navigator.clipboard.writeText(await get());
      say = "Copied. Paste it into your chat.";
    } catch { say = "Couldn't copy. The text is at " + TEXT + "all.txt"; }
    note.textContent = say; tx.textContent = say.startsWith("Copied") ? "Copied" : "Failed";
    setTimeout(() => { note.textContent = ""; tx.textContent = "AI"; }, 3500);
  };
  const items = () => [...pop.querySelectorAll(".aiitem")];
  const shut = (back) => { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); if (back) btn.focus({ preventScroll: true }); };
  btn.addEventListener("click", () => { const open = pop.hidden; pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); if (open) items()[0].focus({ preventScroll: true }); });
  document.addEventListener("pointerdown", (e) => { if (!pop.hidden && !bar.contains(e.target)) shut(false); });
  bar.addEventListener("keydown", (e) => {
    if (pop.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); shut(true); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { const l = items(), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.key === "ArrowDown" ? 1 : l.length - 1)) % l.length].focus(); }
  });
  bar.addEventListener("focusout", (e) => { if (!pop.hidden && e.relatedTarget && !bar.contains(e.relatedTarget)) shut(false); });
  pop.addEventListener("click", (e) => { if (e.target.closest(".aiitem")) shut(e.target.closest(".copyai") !== null); });
  pop.querySelector(".copyai").addEventListener("click", copy);
}
