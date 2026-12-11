// A page that used to exist and now lives somewhere on the front page.
import { withBase } from "../utils/url";

export const moved = (to: string, what: string) => {
  const href = withBase(to);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${what} | Chitrak Gangrade</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${href}">
<meta http-equiv="refresh" content="0; url=${href}">
<style>body { margin: 0; padding: 40px 24px; background: #ffa9c2; color: #35061a; font: 18px/1.5 system-ui, sans-serif; } a { color: inherit; }</style>
</head>
<body><p>${what} moved to the <a href="${href}">front page</a>.</p></body>
</html>`;
};
