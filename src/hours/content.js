// Shared by every version of the site. The posts and the dates below are written in at build time
// from src/content/blog (see src/pages/site/content.js.ts), so a new post shows up everywhere.
/*DATA*/
const PROJECTS = [
  { name: "Chore tracker", line: "Keeps every deep-clean chore and its due date. I just tell it what got done." },
  { name: "Morning report", line: "My watch hands in its report on the night, and a message tells me how I slept." },
  { name: "This website", line: "Changes colour with my day. It also tells the time." },
];
const LINKS = [
  { label: "GitHub", url: "https://github.com/chitrakgangrade" },
  { label: "LinkedIn", url: "https://linkedin.com/in/chitrak-gangrade" },
];

// Day or night, remembered across the versions.
const root = document.documentElement;
const setTheme = (night) => {
  root.dataset.theme = night ? "dark" : "light";
  for (const b of document.querySelectorAll("[data-night]")) b.textContent = night ? "Day" : "Night";
  try { localStorage.setItem("proto-theme", night ? "dark" : "light"); } catch {}
  dispatchEvent(new Event("themechange"));
};
let savedTheme = null;
try { savedTheme = localStorage.getItem("proto-theme"); } catch {}
setTheme(savedTheme ? savedTheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
addEventListener("DOMContentLoaded", () => {
  for (const b of document.querySelectorAll("[data-night]")) {
    b.textContent = root.dataset.theme === "dark" ? "Day" : "Night";
    b.addEventListener("click", () => setTheme(root.dataset.theme !== "dark"));
  }
});
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// The other versions get a small way back to the one I chose. Hours sets data-face before this runs, so it gets none.
if (!root.dataset.face) addEventListener("DOMContentLoaded", () => {
  const a = Object.assign(document.createElement("a"), { href: HOME, target: "_self", textContent: "Back to the site I chose" });
  a.style.cssText = "position:fixed;left:16px;bottom:16px;z-index:50;display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border-radius:99px;background:#16130f;color:#fff;font:500 14px/1 system-ui,sans-serif;text-decoration:none;box-shadow:0 0 0 1px #ffffff30";
  document.body.append(a);
});
