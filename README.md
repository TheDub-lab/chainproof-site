# chainproof-site

Static landing page and founder-deal funnel for **ChainProof** — tamper-evident
audit trails for AI agents.

No build step. Plain HTML, CSS, and a small JS file. Served by Caddy on the
ChainProof Hetzner VPS at `https://chainproof.site`.

## Before launch: set the public links

Edit `config.js`:

```js
window.CHAINPROOF_CONFIG = {
  stripeFounderLink: "", // optional text-link fallback; buy button is embedded
  bookingLink: "https://cal.com/michael-qppxjr/15min", // Cal.com event
  email: "founder@chainproof.site",
  cloudflareAnalyticsToken: ""                    // optional
};
```

- The founder CTA is the embedded Stripe buy button in `index.html`; the
  `stripeFounderLink` config is only a text-link fallback and can stay empty.
- `assets/app.js` captures `utm_*` / `ref` parameters, stores them in
  `sessionStorage`, sets `client-reference-id` on the buy button, and appends
  `client_reference_id` to a Stripe link fallback.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy (Hetzner VPS + Caddy)

The site is served from `/var/www/chainproof.site` on the same VPS as the
receiver.

```bash
rsync -az --delete --exclude '.git' --exclude 'README.md' --exclude '_headers' --exclude '_redirects' --exclude '.gitignore' ./ root@5.222.13.145:/var/www/chainproof.site/
ssh root@5.222.13.145 'chown -R root:root /var/www/chainproof.site && systemctl reload caddy'
```

Caddy handles TLS, `www → apex`, security headers, gzip/zstd, immutable asset
caching, and the custom 404 page. Add the Cloudflare Web Analytics token to
`config.js` if you want analytics.

## DNS (chainproof.site)

The domain is registered through Lovable (underlying registrar: Name.com) and
uses Cloudflare DNS (`daisy`/`milan`). The old Lovable app is retired.

Current records:

- `A @ → 5.222.13.145` (landing page, DNS only)
- `A www → 5.222.13.145` (redirects to apex, DNS only)
- `A evidence → 5.222.13.145` (receiver, DNS only)
- `MX @ → route1/route2/route3.mx.cloudflare.net` (Cloudflare Email Routing)
- `TXT @` SPF: `v=spf1 include:_spf.mx.cloudflare.net ~all`
- `TXT cf2024-1._domainkey` — Cloudflare Email Routing DKIM
- `TXT _dmarc`: `v=DMARC1; p=none; rua=mailto:founder@chainproof.site`

The A records are DNS-only so Caddy can issue and renew ACME certificates.

## Stripe (founder deal)

Live mode on the existing ChainProof account:

- Product: **Founder Deal**
- Price: **$24.99 per agent per month**, recurring, adjustable quantity.
- Embedded buy button: `buy_btn_1Uifxe1WySkNJSGEtB9cLus2` in
  `index.html`, using the live publishable key and card layout.
- Payment Link settings:
  - Collect customer email.
  - Allow quantity adjustment (1–20).
  - Custom fields: company, agent framework, what the agent does.
  - After payment: redirect to `https://chainproof.site/welcome.html`.
  - Limit to 3 payments (or deactivate the link after 3 founder customers).
  - Statement descriptor: `CHAINPROOF`.
- The buy button card currently says **Subscribe**; change its call to action
  and colors in the Stripe buy-button editor if you want it to match the site.

The flow is manual by design: payment → 15-minute onboarding call → the
operator creates the client/agent via the receiver admin API and sends the
agent key once, within 1 business day.

## Booking

Create a free Cal.com event at `cal.com/michael-qppxjr/15min`:

- 15 minutes, one host.
- Require name, email, company.
- Description: "ChainProof founder onboarding. We confirm your agent,
  framework, and how the guard ships events."
- No payment collection on the booking page.

## Email

Cloudflare Email Routing is enabled (receive-only):

- `founder@chainproof.site` → `chainproof1@gmail.com`
- `security@chainproof.site` → `chainproof1@gmail.com`
- MX: `route1/route2/route3.mx.cloudflare.net`
- SPF: `v=spf1 include:_spf.mx.cloudflare.net ~all`
- DKIM: Cloudflare Email Routing (`cf2024-1._domainkey`)
- DMARC: `v=DMARC1; p=none; rua=mailto:founder@chainproof.site`

Remaining: sending as `founder@chainproof.site` is not configured yet. Use
Gmail "Send mail as" with an SMTP relay, or move to a real mailbox provider
when volume justifies it. Send/receive tests to Gmail and Outlook before
outreach.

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
  returns 200 with a valid ACME certificate.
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
- The site has a strict CSP with no inline scripts/styles. It allows the
  Stripe buy button from `https://js.stripe.com`; update `_headers` and the
  Caddy header if you add another third-party embed.
