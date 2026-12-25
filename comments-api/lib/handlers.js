// The whole comments service as plain functions: list, post, and delete. It knows nothing about Vercel.
// The storage and the email sender are passed in, so tests can use fakes and no real service is touched.
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { checkComment, LIMITS } from "./rules.js";

export const SITE_ORIGIN = "https://chitrakgangrade.github.io";
const SITE_POSTS = `${SITE_ORIGIN}/personal-website/blog/`;

const json = (status, body, extra = {}) => ({ status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }, body: JSON.stringify(body) });
const page = (status, inner) => ({
  status,
  headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Comments</title><body style="font:18px/1.5 system-ui;max-width:30em;margin:12vh auto;padding:0 20px">${inner}`,
});
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Same token for the same comment, impossible to guess without the secret.
export const deleteToken = (secret, slug, id) => createHmac("sha256", secret).update(`${slug}:${id}`).digest("hex");
const sameToken = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// The visitor's key: a hash of the address with a salt that changes every day. The address itself is never stored or logged.
export function visitorKey(ip, secret, now) {
  const salt = createHmac("sha256", secret).update(now.toISOString().slice(0, 10)).digest("hex");
  return createHash("sha256").update(`${ip}|${salt}`).digest("hex").slice(0, 32);
}

export function createService({ store, sendMail, env, posts, words, now = () => new Date(), id = () => randomBytes(8).toString("hex") }) {
  const origin = env.SITE_ORIGIN || SITE_ORIGIN;
  const on = () => env.COMMENTS_ON === "1";
  const cors = (headers) => (headers.origin === origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } : {});

  async function list(req) {
    const c = cors(req.headers);
    const slug = String(req.query.post || "");
    if (!on()) return json(200, { off: true, comments: [] }, c);
    if (!posts[slug]) return json(404, { error: "Unknown post." }, c);
    const rows = await store.list(slug);
    return json(200, { off: false, comments: rows.map(({ name, text, time }) => ({ name, text, time })) }, c);
  }

  async function post(req) {
    const c = cors(req.headers);
    if (!on()) return json(503, { ok: false, error: "Comments are turned off right now." }, c);
    if (req.headers.origin !== origin) return json(403, { ok: false, error: "Not allowed." });
    const b = req.body && typeof req.body === "object" ? req.body : {};
    // The hidden field: people never see it, bots fill it. Look like a success, store nothing, send nothing.
    if (typeof b.website === "string" && b.website !== "") return json(200, { ok: true, comment: { name: "", text: "", time: now().toISOString() } }, c);
    const checked = checkComment(b, words);
    if (!checked.ok) return json(400, checked, c);
    const slug = String(b.post || "");
    if (!posts[slug]) return json(400, { ok: false, error: "Unknown post." }, c);

    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
    const who = visitorKey(ip, env.DELETE_SECRET, now());
    if (!(await store.claim(`g:${who}`, LIMITS.gapSeconds))) return json(429, { ok: false, error: "Please wait a few seconds before posting again." }, c);
    if ((await store.count(`h:${who}`, 3600)) > LIMITS.perHour) return json(429, { ok: false, error: "That's enough for this hour. Please come back later." }, c);

    const comment = { id: id(), name: checked.name, text: checked.text, time: now().toISOString() };
    await store.add(slug, comment);

    // The comment is already saved. If the email fails, it stays, and the failure is logged without any visitor detail.
    try {
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const link = `https://${host}/api/delete?post=${encodeURIComponent(slug)}&id=${comment.id}&token=${deleteToken(env.DELETE_SECRET, slug, comment.id)}`;
      await sendMail({ subject: `New comment on ${posts[slug]}`, text: `${comment.name} wrote:\n\n${comment.text}\n\nPost: ${SITE_POSTS}${slug}/\n\nDelete it: ${link}\n` });
    } catch (e) {
      console.error("comment email failed:", e.message);
    }
    return json(200, { ok: true, comment: { name: comment.name, text: comment.text, time: comment.time } }, c);
  }

  // Opening the link only shows a button. A mail scanner that opens links can't delete anything; pressing the button does.
  async function remove(req) {
    const { post: slug = "", id: cid = "", token = "" } = req.query;
    if (!posts[slug] || !cid || !sameToken(token, deleteToken(env.DELETE_SECRET, slug, cid))) return page(403, "<p>This delete link isn't valid.</p>");
    if (req.method === "POST") {
      const gone = await store.remove(slug, cid);
      return page(200, gone ? "<p>Deleted.</p>" : "<p>That comment is already gone.</p>");
    }
    const action = `?post=${encodeURIComponent(slug)}&amp;id=${esc(cid)}&amp;token=${esc(token)}`;
    return page(200, `<p>Delete this comment on <b>${esc(posts[slug])}</b>?</p><form method="post" action="${action}"><button style="font:inherit;padding:10px 22px">Delete this comment</button></form>`);
  }

  // One door for everything. Errors become a short message, never a stack trace.
  return async function handle(kind, req) {
    try {
      if (req.method === "OPTIONS") return { status: 204, headers: cors(req.headers), body: "" };
      if (kind === "delete") return await remove(req);
      if (req.method === "GET") return await list(req);
      if (req.method === "POST") return await post(req);
      return json(405, { error: "Method not allowed." });
    } catch (e) {
      console.error("comments error:", e.message);
      return json(500, { ok: false, error: "Comments are not available right now." }, cors(req.headers));
    }
  };
}
