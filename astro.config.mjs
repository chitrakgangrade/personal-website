// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Deployed by GitHub Pages at its own domain, https://chitrakgangrade.com. The domain
// itself is set in the repository's Pages settings, not in a file here. Pull request
// previews build with BASE_PATH + /preview/<number> (see .github/workflows/deploy.yml),
// so internal links still go through src/utils/url.ts's withBase().
const SITE_URL = "https://chitrakgangrade.com";
const BASE_PATH = "/";

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  // Draws the pictures for shared links at build time. It has a compiled part, which can't be bundled.
  vite: { ssr: { external: ["@resvg/resvg-js"] }, optimizeDeps: { exclude: ["@resvg/resvg-js"] } },
  // /projects/ only points at the front page now, so search engines can skip it. /blog/ is a real page.
  // /changes/ is the change log, only linked from the footer.
  integrations: [sitemap({ filter: (page) => !/\/(projects|icon-preview|changes)\/$/.test(page) })],
});
