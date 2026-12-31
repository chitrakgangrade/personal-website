// Builds the block under each post: an email sign-up (Kit) and a place for comments (our own small service, see comments-api/).
// Each half shows only when its setting is filled in, so a missing setting hides it instead of leaving a broken form.

// The Kit form number lives with the sign-up itself, in src/utils/signup.mjs.
import { KIT_FORM_ID, signupHtml } from "../utils/signup.mjs";
export { KIT_FORM_ID };
// Comments: the address of the deployed comments-api project on Vercel, like https://my-comments.vercel.app (no slash at the end).
export const COMMENTS_API = "";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function engageHtml(kit = KIT_FORM_ID, api = COMMENTS_API) {
  const signup = signupHtml("post", { kit, big: true });
  if (!signup && !api) return "";
  // The comments themselves are added by site/engage.js after the post is showing, so reading never waits on them.
  return `<section class="engage" id="engage"${api ? ` data-api="${esc(api)}"` : ""}>${signup}</section>`;
}
