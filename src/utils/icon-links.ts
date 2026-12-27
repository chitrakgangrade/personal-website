// The tab icon links, written once so no page can fall behind. The "-v2" names are new so
// browsers drop the icon they have kept.
import { withBase } from "./url";

export function iconLinks(): string {
  return [
    `<link rel="icon" type="image/svg+xml" href="${withBase("/favicon-v2.svg")}">`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${withBase("/favicon-v2-32x32.png")}">`,
    `<link rel="apple-touch-icon" sizes="180x180" href="${withBase("/apple-touch-icon-v2.png")}">`,
  ].join("\n");
}
