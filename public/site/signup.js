// The email sign-up on every page (the forms come from src/utils/signup.mjs).
// Each form goes to Kit in the background, so the reader stays where they are, and Kit emails them a link to confirm.
// If the script or the network fails, the form is sent the plain way and Kit shows its own page instead.
// After a sign-up this browser remembers it: the forms say thank you and the header link goes away, so nobody is asked twice.
(() => {
  const KEY = "signed-up";
  const WAIT = 5000;
  const signedUp = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
  const remember = () => { try { localStorage.setItem(KEY, "1"); } catch { /* private mode: just this page then */ } };
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

  function thank(box, text) {
    box.querySelector("form")?.remove();
    box.querySelector(".lead")?.remove();
    box.querySelector('[role="status"]')?.remove();
    box.prepend(el("p", { className: "done", textContent: text }));
  }

  function wire(box) {
    const f = box.querySelector('form[action^="https://app.kit.com/forms/"]');
    if (!f || f.dataset.ready) return;
    f.dataset.ready = "1";
    if (signedUp()) { thank(box, "You’re on the list. Thank you."); return; }
    const status = el("p", { className: "soft", role: "status" });
    f.after(status);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const send = f.querySelector("button");
      send.disabled = true; status.textContent = "Sending…";
      const body = new FormData(f);
      body.set("referrer", `${location.origin}${location.pathname}#via-${box.dataset.place}`); // which ask worked, for Kit's records
      try {
        const res = await fetch(f.action, { method: "POST", body, headers: { Accept: "application/json" }, signal: AbortSignal.timeout(WAIT) });
        const out = await res.json();
        if (out.status === "success") {
          remember();
          thank(box, "One more step: open the email from me and tap the link. Check spam if it hides.");
          for (const other of document.querySelectorAll(".signup")) if (other !== box) thank(other, "You’re on the list. Thank you.");
          for (const a of document.querySelectorAll("[data-sub-link]")) a.hidden = true;
          return;
        }
        status.textContent = out.errors?.messages?.[0] ?? "That didn't work. Check the address and try again.";
      } catch {
        f.submit(); // Kit's own page takes over
        return;
      }
      send.disabled = false;
    });
  }

  // The header link (and the line halfway through a long post) scrolls to the nearest form on show and puts the cursor in it.
  const visible = (n) => n && n.offsetParent !== null;
  function target(a) {
    const named = document.getElementById(a.getAttribute("href").slice(1));
    return visible(named) ? named : [...document.querySelectorAll(".signup")].find((b) => visible(b) && b.querySelector("form"));
  }
  function link(a) {
    if (a.dataset.ready) return;
    a.dataset.ready = "1";
    if (signedUp()) { a.hidden = true; return; }
    a.addEventListener("click", (e) => {
      const box = target(a);
      if (!box) return;
      e.preventDefault();
      box.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      box.querySelector("input")?.focus({ preventScroll: true });
    });
  }

  // Pages that swap their content without reloading call this again.
  function scan() {
    document.querySelectorAll(".signup").forEach(wire);
    document.querySelectorAll("[data-sub-link]").forEach(link);
  }
  scan();
  window.signup = { scan, done: signedUp };
})();
