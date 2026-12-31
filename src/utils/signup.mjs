// The email sign-up, in one place. Every page that asks for an email builds its form here, so they all post to the
// same Kit form and look alike. public/site/signup.js sends it in the background and remembers a sign-up;
// public/site/signup.css styles it. Newsletter sign-ups are the site's main measure (decided 28 Dec 2026).

// Kit: the form's number, from Kit > Grow > Landing pages & forms > the form > Publish > HTML (it is in the form's action address).
export const KIT_FORM_ID = "10394155";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// The words for each place. "lead" is the sentence above the form.
export const PLACES = {
  post: { lead: "Next post, in your inbox. No schedule, because I don't have one." },
  footer: { lead: "New posts, by email. Nothing else." },
  blog: { lead: "Ask for it by email." },
  home: { lead: "Get new posts by email." },
};
export const NOTE = "Unsubscribe any time.";

// place: one of PLACES. id: the element id, unique on the page. The footer one is #subscribe, which the header link opens.
export function signupHtml(place, { id = `signup-${place}`, kit = KIT_FORM_ID, big = false, foot = false } = {}) {
  if (!kit || !PLACES[place]) return "";
  const input = `${id}-email`;
  return `<div class="signup${big ? " big" : ""}${foot ? " foot" : ""}" id="${esc(id)}" data-place="${esc(place)}">`
    + `<p class="lead">${PLACES[place].lead}</p>`
    + `<form action="https://app.kit.com/forms/${esc(kit)}/subscriptions" method="post">`
    + `<label class="sr" for="${esc(input)}">Email address</label>`
    + `<input id="${esc(input)}" type="email" name="email_address" placeholder="you@example.com" autocomplete="email" required>`
    + `<button type="submit">Subscribe</button></form>`
    + `<p class="soft note">${NOTE}</p></div>`;
}

// The header link: it opens the footer form. Hidden once this browser has signed up.
export function subscribeLink() {
  return `<a href="#subscribe" class="sublink" data-sub-link><i class="of" style="--c: var(--violet)"></i>Subscribe</a>`;
}
