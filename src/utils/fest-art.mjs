// One small one-colour drawing for each big festival card, as inline SVG that takes the page's ink colour.
const line = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const ART = {
  kings: line("M8 38 L12 14 L22 26 L32 8 L42 26 L52 14 L56 38 Z M8 44 H56"),
  pride: line("M6 40 A26 26 0 0 1 58 40 M15 40 A17 17 0 0 1 49 40 M24 40 A8 8 0 0 1 40 40"),
  ade: line("M8 24 V30 M16 16 V38 M24 8 V44 M32 14 V40 M40 6 V46 M48 16 V38 M56 24 V30"),
  sail: line("M32 6 V36 M32 8 L52 32 H32 M30 14 L14 32 H30 M8 38 H56 L50 46 H14 Z"),
  museum: line("M6 18 L32 6 L58 18 Z M12 24 V40 M24 24 V40 M40 24 V40 M52 24 V40 M6 46 H58"),
  light: line("M32 14 A10 10 0 1 0 32.1 14 M32 2 V6 M32 42 V46 M10 24 H14 M50 24 H54 M16 8 L19 11 M48 8 L45 11 M16 40 L19 37 M48 40 L45 37"),
};

export const festArt = (id) => (ART[id] ? `<svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true" focusable="false">${ART[id]}</svg>` : "");
