// Builds the block under each post: an email sign-up (Kit) and an optional comment box (giscus, GitHub Discussions).
// Each half shows only when its settings are filled in, so a missing setting hides it instead of leaving a broken form.

// Kit: the form's number, from Kit > Grow > Landing pages & forms > the form > Embed > HTML (it is in the form's action address).
export const KIT_FORM_ID = "";
// giscus: the four values come from https://giscus.app once Discussions is on for the repo and the giscus app is installed.
export const GISCUS = { repo: "chitrakgangrade/personal-website", repoId: "", category: "Comments", categoryId: "" };

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function engageHtml(kit = KIT_FORM_ID, giscus = GISCUS) {
  const signup = kit
    ? `<p>Get the next post by email.</p><form action="https://app.kit.com/forms/${esc(kit)}/subscriptions" method="post"><label class="sr" for="kit-email">Email address</label><input id="kit-email" type="email" name="email_address" placeholder="you@example.com" autocomplete="email" required><button type="submit">Subscribe</button></form>`
    : "";
  const comments = giscus.repoId && giscus.categoryId
    ? `<button type="button" class="more" id="more">Leave a comment</button><div id="comments"></div>`
    : "";
  if (!signup && !comments) return "";
  const data = comments ? ` data-repo="${esc(giscus.repo)}" data-repo-id="${esc(giscus.repoId)}" data-category="${esc(giscus.category)}" data-category-id="${esc(giscus.categoryId)}"` : "";
  return `<section class="engage" id="engage"${data}>${signup}${comments}</section>`;
}
