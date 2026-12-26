// Makes the tab icon take the colour of the open tab. The fixed pink icon stays in the page for
// bookmarks, history and phones, and for browsers that ignore a changing icon.
(() => {
  const COLOURS = { work: "#ffa9c2", make: "#3fcf8a", walk: "#ffcd1f", read: "#4f74e3", blog: "#b9a2ff" };
  const ROWS = ["XXX.XXX", "X...X..", "X...X.X", "X...X.X", "XXX.XXX"], PITCH = 8.5, X0 = 6.5, Y0 = 15, R = 3.7;
  const root = document.documentElement;
  const link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (!link) return;
  // With a PNG listed as well, some browsers keep showing it. Drop it so the coloured one is used.
  document.querySelectorAll('link[rel="icon"][type="image/png"]').forEach((l) => l.remove());
  const draw = () => {
    const colour = COLOURS[root.dataset.face];
    if (!colour) return;
    const dots = ROWS.flatMap((row, y) => [...row].map((ch, x) => (ch === "X" ? `<circle cx="${X0 + x * PITCH}" cy="${Y0 + y * PITCH}" r="${R}" fill="${colour}"/>` : ""))).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#16130f"/>${dots}</svg>`;
    link.href = "data:image/svg+xml," + encodeURIComponent(svg);
  };
  draw();
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ["data-face"] });
})();
