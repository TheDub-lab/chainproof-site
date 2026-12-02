// Public site configuration. No secrets belong in this file.
// Stripe Payment Links and Cal.com links are public URLs.
window.CHAINPROOF_CONFIG = {
  // Paste the Stripe Payment Link for the founder deal here.
  // Until it is set, the primary CTA falls back to the booking link.
  stripeFounderLink: "",

  // Cal.com event for the 15-minute founder onboarding call.
  // Leave empty until the event exists; CTAs then fall back to email.
  bookingLink: "",

  // Public contact address shown on the site.
  email: "founder@chainproof.site",

  // Optional: Cloudflare Web Analytics token. Leave blank to disable.
  cloudflareAnalyticsToken: ""
};
