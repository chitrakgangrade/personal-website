// Makes the tab icon take the colour of the open tab. The fixed pink icon stays in the page for
// bookmarks, history and phones, and for browsers that ignore a changing icon.
(() => {
  const COLOURS = { work: "#ffa9c2", make: "#3fcf8a", walk: "#ffcd1f", read: "#4f74e3" };
  const AT = [14, 32, 50], C = [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 2], [2, 2]];
  const root = document.documentElement;
  const link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (!link) return;
  // With a PNG listed as well, some browsers keep showing it. Drop it so the coloured one is used.
  document.querySelectorAll('link[rel="icon"][type="image/png"]').forEach((l) => l.remove());
  const draw = () => {
    const colour = COLOURS[root.dataset.face];
    if (!colour) return;
    const dots = C.map(([x, y]) => `<circle cx="${AT[x]}" cy="${AT[y]}" r="7" fill="${colour}"/>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#16130f"/>${dots}</svg>`;
    link.href = "data:image/svg+xml," + encodeURIComponent(svg);
  };
  draw();
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ["data-face"] });
})();
