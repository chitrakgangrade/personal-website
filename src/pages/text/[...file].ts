// The text version of the site, written at build time: /text/index.txt, one .md per tab and per post, and all.txt for the Copy button.
import { pathToFileURL } from "node:url";
import type { APIRoute, GetStaticPaths } from "astro";
import { buildTexts, loadSiteData } from "../../utils/agent-text.mjs";
import { getPosts, monthYear } from "../../utils/posts";
import { withBase } from "../../utils/url";

async function texts(site: URL) {
  const siteUrl = new URL(withBase("/"), site).href;
  const posts = (await getPosts()).map((p) => ({ id: p.id, title: p.data.title, date: monthYear(p.data.date), description: p.data.description, body: p.body ?? "" }));
  const links = [
    { label: "GitHub", url: "https://github.com/chitrakgangrade" },
    { label: "LinkedIn", url: "https://linkedin.com/in/chitrak-gangrade" },
  ];
  return buildTexts(loadSiteData(pathToFileURL(`${process.cwd()}/`)),posts, { base: `${siteUrl}text/`, siteUrl, links });
}

export const getStaticPaths = (async () => {
  const files = await texts(new URL("https://chitrakgangrade.github.io"));
  return Object.keys(files).map((file) => ({ params: { file } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, site }) => {
  const files = await texts(site!);
  const body = files[params.file!];
  if (body === undefined) return new Response("Not found", { status: 404 });
  const type = params.file!.endsWith(".md") ? "text/markdown" : "text/plain";
  return new Response(body, { headers: { "Content-Type": `${type}; charset=utf-8` } });
};
