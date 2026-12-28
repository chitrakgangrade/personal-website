// Builds the block under each post: an email sign-up (Kit) and a place for comments (our own small service, see comments-api/).
// Each half shows only when its setting is filled in, so a missing setting hides it instead of leaving a broken form.

// Kit: the form's number, from Kit > Grow > Landing pages & forms > the form > Embed > HTML (it is in the form's action address).
export const KIT_FORM_ID = "10394155";
// Comments: the address of the deployed comments-api project on Vercel, like https://my-comments.vercel.app (no slash at the end).
export const COMMENTS_API = "";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function engageHtml(kit = KIT_FORM_ID, api = COMMENTS_API) {
  const signup = kit
    ? `<p>Get the next post by email.</p><form action="https://app.kit.com/forms/${esc(kit)}/subscriptions" method="post"><label class="sr" for="kit-email">Email address</label><input id="kit-email" type="email" name="email_address" placeholder="you@example.com" autocomplete="email" required><button type="submit">Subscribe</button></form><p class="soft">Kit sends the emails. You can unsubscribe from any of them in one click.</p>`
    : "";
  if (!signup && !api) return "";
  // The comments themselves are added by site/engage.js after the post is showing, so reading never waits on them.
  return `<section class="engage" id="engage"${api ? ` data-api="${esc(api)}"` : ""}>${signup}</section>`;
}
