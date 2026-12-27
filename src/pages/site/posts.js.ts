// Every published post as HTML, for the pages that open posts in place.
import type { APIRoute } from "astro";
import { getPosts, postHtml } from "../../utils/posts";

export const GET: APIRoute = async () => {
  const body = Object.fromEntries(await Promise.all((await getPosts()).map(async (p) => [p.id, await postHtml(p)])));
  return new Response(`const BODY = ${JSON.stringify(body)};\n`, { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
};
