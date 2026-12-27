// Connects the plain service to Vercel's request and response, using the real storage and email.
import { readFileSync } from "node:fs";
import { createService } from "./handlers.js";
import { upstashStore } from "./store.js";
import { resendMail } from "./mail.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8"));
const posts = read("posts.json");
const words = read("blocked-words.json");

export function vercelHandler(kind) {
  return async (req, res) => {
    const env = process.env;
    let status, headers, body;
    if (!env.DELETE_SECRET) {
      ({ status, headers, body } = { status: 503, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok: false, error: "Comments are not available right now." }) });
      console.error("DELETE_SECRET is not set");
    } else {
      // Storage is built per request so a missing setting shows up as a clear message, not a crashed function.
      let store;
      try { store = upstashStore(env); } catch (e) { console.error(e.message); store = { list: async () => { throw e; }, add: async () => { throw e; }, remove: async () => { throw e; }, count: async () => { throw e; }, claim: async () => { throw e; } }; }
      const handle = createService({ store, sendMail: resendMail(env), env, posts, words });
      const q = Object.fromEntries(new URL(req.url, "http://x").searchParams);
      ({ status, headers, body } = await handle(kind, { method: req.method, headers: req.headers, query: q, body: req.body }));
    }
    res.statusCode = status;
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    res.end(body);
  };
}
