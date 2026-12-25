// Sends the "new comment" email through Resend's web address. Plain text only, so a comment can't inject markup into the mail.

export function resendMail(env, fetchFn = fetch) {
  return async ({ subject, text }) => {
    if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL || !env.FROM_EMAIL) throw new Error("Email is not set up");
    const res = await fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.FROM_EMAIL, to: [env.NOTIFY_EMAIL], subject, text }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Email error ${res.status}`);
  };
}
