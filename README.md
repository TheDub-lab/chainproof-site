# chainproof-site

Static landing page and founder-deal funnel for **ChainProof** — tamper-evident
audit trails for AI agents.

No build step. Plain HTML, CSS, and a small JS file. Deployed on Cloudflare
Pages at `https://chainproof.site`.

## Before launch: set the public links

Edit `config.js`:

```js
window.CHAINPROOF_CONFIG = {
  stripeFounderLink: "https://buy.stripe.com/...", // founder deal Payment Link
  bookingLink: "https://cal.com/chainproof/15min", // Cal.com event
  email: "founder@chainproof.site",
  cloudflareAnalyticsToken: ""                    // optional
};
```

- If `stripeFounderLink` is empty, the primary CTA falls back to the booking
  link (or email if booking is also empty). The site is safe to deploy before
  Stripe is ready.
- `assets/app.js` captures `utm_*` / `ref` parameters, stores them in
  `sessionStorage`, and appends `client_reference_id` to the Stripe link and
  the UTM parameters to the Cal.com link.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy (Cloudflare Pages)

1. Push this repo to GitHub.
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Select this repo. Framework preset: **None**. Build command: empty.
   Build output directory: `/` (root).
4. Add custom domain `chainproof.site` to the Pages project.
5. Add `www.chainproof.site` and redirect it to the apex with a Cloudflare
   Redirect Rule (the `_redirects` file covers it when both domains are on the
   Pages project, but a Redirect Rule is more reliable).
6. Add the Cloudflare Web Analytics token to `config.js` if you want analytics.

## DNS (chainproof.site)

The domain is registered through Lovable (underlying registrar: Name.com) and
currently uses Lovable-managed DNS. Current records:

- `A @ → 185.158.133.1` (old Lovable app)
- `A www → 185.158.133.1`
- no email/MX records yet

To move it to Cloudflare and retire the old app:

1. Add `chainproof.site` as a zone in Cloudflare (Free plan).
2. In Lovable → **Workspace settings → Workspace domains → chainproof.site**
   → **Advanced → Nameservers**, replace Lovable's nameservers with the pair
   Cloudflare assigns, then confirm.
3. In Cloudflare, add `A evidence → 5.222.13.145`, **DNS only** (grey cloud),
   so Caddy can issue its own TLS certificate.
4. Set up iCloud email for `founder@chainproof.site` and add its MX, SPF,
   Apple verification TXT, DKIM CNAME, and DMARC TXT in Cloudflare.
5. Connect the Pages project to `chainproof.site` and `www`; Cloudflare will
   create the records automatically.

Do not remove Lovable DNS until the new records are ready, or email/site
services that still depend on it will break.

## Stripe (founder deal)

Create in live mode on the existing ChainProof account:

- Product: **ChainProof Agent Evidence**
- Price: **$24 per agent per month**, recurring, adjustable quantity.
- Payment Link settings:
  - Collect customer email.
  - Allow quantity adjustment (1–20).
  - Custom fields: company, agent framework, what the agent does.
  - After payment: redirect to `https://chainproof.site/welcome.html`.
  - Limit to 3 payments (or deactivate the link after 3 founder customers).
  - Statement descriptor: `CHAINPROOF`.
- Paste the link into `config.js` as `stripeFounderLink`.

The flow is manual by design: payment → 15-minute onboarding call → the
operator creates the client/agent via the receiver admin API and sends the
agent key once, within 1 business day.

## Booking

Create a free Cal.com event at `cal.com/chainproof/15min`:

- 15 minutes, one host.
- Require name, email, company.
- Description: "ChainProof founder onboarding. We confirm your agent,
  framework, and how the guard ships events."
- No payment collection on the booking page.

## Email

The domain already has iCloud MX, SPF, Apple domain verification, and iCloud
DKIM. Remaining steps:

1. Verify `chainproof.site` under iCloud+ → Custom Email Domain.
2. Create `founder@chainproof.site` (and `security@` if available).
3. Add the DMARC TXT record above.
4. Send/receive tests to Gmail and Outlook; run the message through
   mail-tester.com before cold outreach.

## Receiver

Deployed at `https://evidence.chainproof.site` on a Hetzner VPS (Ubuntu 26.04).
The receiver code lives in `TheDub-lab/agentcover-sovereign`; deployment is via
`business-plans/deploy_receiver.sh`.

- `GET /v1/health` is public and returns `{"status":"ok","time":"..."}`.
- systemd service: `agentcover-receiver` (listens on `127.0.0.1:8787`).
- Caddy terminates TLS and proxies `evidence.chainproof.site`.
- Data: `/opt/agentcover/data/receiver.db`; admin key in
  `/opt/agentcover/data/admin_key` (never commit or paste it publicly).
- Nightly local backup at 03:15 UTC via `chainproof-backup.timer`, retained
  14 days under `/opt/agentcover/backups`.
- Public endpoint verified: `https://evidence.chainproof.site/v1/health`
  returns 200 with a valid Let's Encrypt certificate.
- Still required: an off-VPS copy of the backups and an external uptime
  monitor.

## Copy rules (important)

The landing page must match what the product actually does. Do not add claims
for features that are not implemented:

- **No** "90-day retention" — evidence is append-only and retained for the
  life of the subscription; deletion is on request.
- **No** CSV/PDF export — events and monthly summaries are JSON through the
  API.
- **No** self-serve signup — onboarding and key creation are manual.
- **No** on-chain claims — the on-chain layer is simulated.
- Verify endpoint is `GET /v1/agents/{id}/verify`, not `/verify`.

If a product feature is added, update the page and this file together.

## Files

```
index.html            Landing page
welcome.html          Post-Stripe onboarding
terms.html            Terms of Service (fill in legal entity fields)
privacy.html          Privacy Policy (fill in legal entity fields)
404.html              Not found
config.js             Public links and analytics token
assets/styles.css     Styles
assets/app.js         UTM capture, link wiring, analytics injection
assets/favicon.svg    Favicon
assets/og.svg/png     1200x630 social card
assets/injection-demo.mp4 / -poster.png
_headers              Security headers and asset caching
_redirects            www → apex
robots.txt, sitemap.xml
.well-known/security.txt
```

## Security

- Never commit secrets. Stripe Payment Links and Cal.com links are public;
  Stripe secret keys, Cloudflare API tokens, receiver admin keys, and customer
  data are not.
- The site has a strict CSP and no inline scripts or styles. If you add a
  third-party embed, update `_headers` accordingly.
