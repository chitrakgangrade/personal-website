// The checks a new comment must pass before it is stored. Pure functions, so they are easy to test.
// Nothing is approved by hand first, so these rules are the only gate.

export const LIMITS = { name: 40, text: 1000, perHour: 3, gapSeconds: 20 };

// A small list of words that are nearly always spam. It lives in a file so it can grow without touching code.
export function containsBlocked(text, words) {
  const t = String(text).toLowerCase();
  return words.some((w) => w && t.includes(String(w).toLowerCase()));
}

// Anything that looks like a link, with or without the "http". Links are never clickable on the page either.
const TLDS = "com|net|org|io|co|in|me|ly|xyz|info|biz|ru|cn|app|dev|shop|top|site|online|link|click|club|live|store|tk|cc|us|uk|de";
const LINKISH = new RegExp(`https?:|www\\.|\\b[a-z0-9-]+\\s?\\.\\s?(?:${TLDS})\\b`, "i");
export const hasLink = (text) => LINKISH.test(String(text));

// Returns { ok: true, name, text } with the cleaned values, or { ok: false, error } with a plain message for the reader.
export function checkComment({ name, text }, words) {
  const n = typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  const t = typeof text === "string" ? text.trim() : "";
  if (!n || !t) return { ok: false, error: "Please add a name and a comment." };
  if ([...n].length > LIMITS.name) return { ok: false, error: `Name can be up to ${LIMITS.name} characters.` };
  if ([...t].length > LIMITS.text) return { ok: false, error: `Comment can be up to ${LIMITS.text} characters.` };
  if (hasLink(n) || hasLink(t)) return { ok: false, error: "No links, please." };
  if (containsBlocked(n, words) || containsBlocked(t, words)) return { ok: false, error: "That comment can't be posted." };
  return { ok: true, name: n, text: t };
}
