// Turns a post into the mountain on its postage stamp.
// Each sentence is a point; its height is how many words it runs to. So a
// steep stamp is an honest warning about the prose.

export interface PostShape {
  sentences: number[]; // word count of every sentence, in order
  words: number;
  minutes: number;
  longest: number;
}

const WORDS_PER_MINUTE = 230;

/** Markdown in, plain sentences out. Good enough for drawing, not for parsing. */
export function readShape(markdown: string): PostShape {
  const text = markdown
    .replace(/```[\s\S]*?```/g, "\n\n")
    .replace(/^\s*\|.*$/gm, "") // tables are not sentences
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[\^[^\]]+\]:?/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,6}|[-*>]|\d+\.)\s+/gm, "\n\n") // each item starts afresh
    .replace(/[*_`\\]/g, "");

  const sentences = text
    .split(/\n\s*\n|(?<=[.!?]["')]?)\s+(?=["'(]?[A-Z0-9])/)
    .map((s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length)
    .filter((n) => n > 1);

  const words = sentences.reduce((a, b) => a + b, 0);
  return {
    sentences,
    words,
    minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
    longest: Math.max(...sentences, 0),
  };
}

/** Several pieces of writing treated as one long one. */
export function joinShapes(shapes: PostShape[]): PostShape {
  return {
    sentences: shapes.flatMap((s) => s.sentences),
    words: shapes.reduce((sum, s) => sum + s.words, 0),
    minutes: shapes.reduce((sum, s) => sum + s.minutes, 0),
    longest: Math.max(0, ...shapes.map((s) => s.longest)),
  };
}

/** Squeeze (or stretch) the sentence list to `bins` points, keeping the peaks. */
function resample(values: number[], bins: number, pick: "max" | "mean"): number[] {
  if (!values.length) return Array(bins).fill(0); // nothing written, nothing to climb
  return Array.from({ length: bins }, (_, i) => {
    const from = Math.floor((i * values.length) / bins);
    const to = Math.max(from + 1, Math.floor(((i + 1) * values.length) / bins));
    const slice = values.slice(from, to);
    return pick === "max" ? Math.max(...slice) : slice.reduce((a, b) => a + b, 0) / slice.length;
  });
}

/** SVG polygon points for one ridge inside a `width` x `height` box. */
export function ridge(
  sentences: number[],
  { width, height, bins, top, base, pick = "max" }: {
    width: number;
    height: number;
    bins: number;
    top: number; // y of the highest peak
    base: number; // y of the lowest valley
    pick?: "max" | "mean";
  },
): string {
  const values = resample(sentences, bins, pick);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => {
    const x = (i / (bins - 1)) * width;
    const y = base - ((v - min) / span) * (base - top);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `0,${height} ${points.join(" ")} ${width},${height}`;
}
