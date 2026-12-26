// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Deployed via GitHub Pages as a project site (github.com/chitrakgangrade/personal-website
// -> chitrakgangrade.github.io/personal-website). If you later move to a custom
// domain or a root-level host (Vercel/Netlify/a "username.github.io" repo),
// update SITE_URL and set BASE_PATH to "/" -- every internal link in this
// project goes through src/utils/url.ts's withBase() so that's the only place
// that needs to change.
const SITE_URL = "https://chitrakgangrade.github.io";
const BASE_PATH = "/personal-website";

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  // Draws the pictures for shared links at build time. It has a compiled part, which can't be bundled.
  vite: { ssr: { external: ["@resvg/resvg-js"] }, optimizeDeps: { exclude: ["@resvg/resvg-js"] } },
  // /projects/ only points at the front page now, so search engines can skip it. /blog/ is a real page.
  // /changes/ is the change log, only linked from the footer.
  integrations: [sitemap({ filter: (page) => !/\/(projects|icon-preview|changes)\/$/.test(page) })],
});
