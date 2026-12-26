// One picture per published post and per side, for when it's shared. Made at build time, so a new post gets its own by itself.
import type { APIRoute } from "astro";
import { card } from "../../og/card";
import { sides } from "../../hours/sides";
import { getPosts, metaLine, type Post } from "../../utils/posts";

export async function getStaticPaths() {
  return [
    ...sides().map((s) => ({ params: { slug: s.slug }, props: { title: s.say, side: s.face, foot: `${s.name}.` } })),
    ...(await getPosts()).map((post: Post) => ({ params: { slug: post.id }, props: { title: post.data.title, side: post.data.side, foot: metaLine(post) } })),
    { params: { slug: "stats" }, props: { title: "My year in numbers", side: "stats", foot: "Steps, workouts, books and trips." } },
  ];
}

export const GET: APIRoute = ({ props }) =>
  new Response(new Uint8Array(card(props as { title: string; side: string; foot: string })), { headers: { "Content-Type": "image/png" } });
