import type { Post } from "./posts";
import type { PostShape } from "./ridge";
import { formatDate, formatMonth } from "./formatDate";

/** "2 October 2024, amended August 2026. 10 min." */
export function metaLine({ data }: Post, shape: PostShape, precise = false): string {
  const written = (precise ? formatDate : formatMonth)(data.date);
  const amended = data.amended ? `, amended ${formatMonth(data.amended)}` : "";
  return `${written}${amended}. ${shape.minutes} min.`;
}
