// Every published post as HTML, for the pages that open posts in place.
import type { APIRoute } from "astro";
import { getPosts } from "../../utils/posts";

export const GET: APIRoute = async () => {
  const body = Object.fromEntries((await getPosts()).map((p) => [p.id, p.rendered?.html ?? ""]));
  return new Response(`const BODY = ${JSON.stringify(body)};\n`, { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
};
