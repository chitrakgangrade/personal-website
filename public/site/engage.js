// The comment form and list under each post. The page itself holds the email sign-up; this adds the comments.
// It runs only after the post is on screen, and if the comments service is down the post reads exactly as before.
// Everything typed by readers goes in with textContent, so it can only ever show as plain text.
// Adding ?demo to the address fakes the service in this browser only (test data, nothing saved or sent), for judging the look.
(() => {
  const demo = new URLSearchParams(location.search).has("demo");
  const WAIT = 5000, MAX_NAME = 40, MAX_TEXT = 1000;
  const SAMPLE = [
    { name: "Test reader", text: "This is a test comment, only here to show how comments look.", time: "2026-12-23T09:00:00Z" },
    { name: "Another test", text: "A second test comment. It is longer, so you can see how a longer one wraps on a phone screen, and where the line breaks fall.", time: "2026-12-24T07:30:00Z" },
  ];
  let run = 0; // each call to show() gets a number, so a slow answer for the previous post is ignored

  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const when = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  // The one place that talks to the service. In demo mode it never leaves the browser.
  async function call(api, slug, body) {
    if (demo) {
      await new Promise((r) => setTimeout(r, 250));
      return body ? { ok: true, comment: { name: body.name, text: body.text, time: new Date().toISOString() } } : { off: false, comments: SAMPLE };
    }
    const res = await fetch(body ? `${api}/api/comments` : `${api}/api/comments?post=${encodeURIComponent(slug)}`, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(WAIT),
    });
    return res.json();
  }

  const note = (c) => el("li", {}, el("b", { textContent: c.name }), " ", el("span", { className: "soft", textContent: when(c.time) }), el("p", { textContent: c.text }));

  function form(api, slug, list) {
    const name = el("input", { id: "c-name", name: "name", maxLength: MAX_NAME, autocomplete: "name", required: true, placeholder: "Name" });
    const text = el("textarea", { id: "c-text", name: "text", maxLength: MAX_TEXT, rows: 4, required: true, placeholder: "Your comment" });
    const count = el("span", { className: "soft", textContent: `0 / ${MAX_TEXT}` });
    // The hidden field: people never see it or reach it, so only a bot fills it.
    const trap = el("input", { name: "website", tabIndex: -1, autocomplete: "off" });
    const status = el("p", { className: "status", role: "status" });
    const send = el("button", { type: "submit", textContent: "Post" });
    const hidden = el("div", { className: "trap" }, trap);
    hidden.setAttribute("aria-hidden", "true");
    const f = el("form", { className: "talk" },
      el("label", { className: "sr", htmlFor: "c-name", textContent: "Name" }), name,
      el("label", { className: "sr", htmlFor: "c-text", textContent: "Comment" }), text,
      hidden,
      el("div", { className: "row" }, send, count),
      el("p", { className: "soft", textContent: "Your name and comment will be public." }), status);
    text.addEventListener("input", () => { count.textContent = `${text.value.length} / ${MAX_TEXT}`; });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      send.disabled = true; status.textContent = "Posting…";
      try {
        const out = await call(api, slug, { post: slug, name: name.value, text: text.value, website: trap.value });
        if (!out.ok) throw new Error(out.error || "That didn't work.");
        if (out.comment.text) list.append(note(out.comment));
        text.value = ""; count.textContent = `0 / ${MAX_TEXT}`; status.textContent = demo ? "Posted (demo only, nothing was saved)." : "Posted. Thank you.";
      } catch (err) {
        status.textContent = err.name === "TimeoutError" || err instanceof TypeError ? "Comments are not available right now." : err.message;
      } finally { send.disabled = false; }
    });
    return f;
  }

  // The sign-up normally comes from the page itself. Only the demo adds a pretend one, so both parts can be judged.
  function demoSignup() {
    const status = el("p", { className: "soft", role: "status" });
    const f = el("form", {}, el("label", { className: "sr", htmlFor: "kit-email", textContent: "Email address" }),
      el("input", { id: "kit-email", type: "email", placeholder: "you@example.com", required: true }), el("button", { type: "submit", textContent: "Subscribe" }));
    f.addEventListener("submit", (e) => { e.preventDefault(); status.textContent = "Demo only, nothing was sent."; });
    return [el("p", { textContent: "Get the next post by email." }), f, status];
  }

  // The real Kit sign-up: sent in the background, so the reader stays on the post. Kit then emails them a link to confirm.
  // If the script or the network fails, the form is sent the plain way and Kit shows its own page instead.
  function kit() {
    const f = document.querySelector('#engage form[action^="https://app.kit.com/forms/"]');
    if (!f || f.dataset.ready) return;
    f.dataset.ready = "1";
    const status = el("p", { className: "soft", role: "status" });
    f.after(status);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const send = f.querySelector("button");
      send.disabled = true; status.textContent = "Sending…";
      try {
        const res = await fetch(f.action, { method: "POST", body: new FormData(f), headers: { Accept: "application/json" }, signal: AbortSignal.timeout(WAIT) });
        const out = await res.json();
        if (out.status === "success") {
          f.hidden = true;
          status.textContent = "Nearly done: check your inbox and tap the link to confirm.";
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
  kit();

  async function show(slug) {
    kit();
    const mine = ++run;
    let eng = document.getElementById("engage");
    if (!eng && demo) {
      eng = el("section", { className: "engage", id: "engage" }, el("p", { className: "soft", textContent: "Demo: test data. Nothing is saved or sent." }), ...demoSignup());
      const prose = document.getElementById("prose");
      prose?.after(eng);
    }
    if (!eng) return;
    eng.querySelector(".talkbox")?.remove();
    const api = eng.dataset.api;
    if (!api && !demo) return;
    const box = el("div", { className: "talkbox" });
    eng.append(box);
    try {
      const out = await call(api, slug);
      if (mine !== run) return;
      if (out.off || !Array.isArray(out.comments)) { box.remove(); return; }
      const list = el("ol", { className: "notes" }, ...out.comments.map(note));
      box.append(el("h2", { textContent: "Comments" }), list, form(api, slug, list));
    } catch {
      if (mine === run) box.replaceChildren(el("p", { className: "soft", textContent: "Comments are not available right now." }));
    }
  }

  window.engage = { show };
})();
