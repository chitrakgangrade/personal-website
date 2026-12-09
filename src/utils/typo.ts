// Posts get curly quotes and real dashes from Astro's Markdown pipeline.
// Titles and one-liners come from frontmatter and skip it, so do them here.
export function typo(text: string): string {
  return text
    .replace(/(^|[\s(])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s(])'/g, "$1‘")
    .replace(/'/g, "’")
    .replace(/ -- /g, " — ");
}
