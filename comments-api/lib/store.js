// Keeps comments and the visitor counters in Upstash Redis, through its web address (no library to install).
// Vercel's Upstash integration sets the address and token itself; both common names are accepted.

const MAX_PER_POST = 500; // old comments fall off the end, so one post can't grow without limit

export function upstashStore(env, fetchFn = fetch) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Storage is not set up: the Upstash address and token are missing");

  const run = async (...cmd) => {
    const res = await fetchFn(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(4000) });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || out.error) throw new Error(`Storage error ${res.status}`);
    return out.result;
  };

  return {
    async list(slug) {
      const rows = (await run("LRANGE", `c:${slug}`, 0, -1)) || [];
      return rows.map((r) => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean);
    },
    async add(slug, comment) {
      await run("RPUSH", `c:${slug}`, JSON.stringify(comment));
      await run("LTRIM", `c:${slug}`, -MAX_PER_POST, -1);
    },
    async remove(slug, id) {
      const rows = (await run("LRANGE", `c:${slug}`, 0, -1)) || [];
      const hit = rows.find((r) => { try { return JSON.parse(r).id === id; } catch { return false; } });
      if (!hit) return false;
      await run("LREM", `c:${slug}`, 1, hit);
      return true;
    },
    // Counts a visit under a key and lets the key expire, so nothing about a visitor is kept longer than the limit needs.
    async count(key, seconds) {
      const n = await run("INCR", key);
      if (n === 1) await run("EXPIRE", key, seconds);
      return n;
    },
    // True only for the first caller within the window.
    async claim(key, seconds) {
      return (await run("SET", key, "1", "NX", "EX", seconds)) === "OK";
    },
  };
}
