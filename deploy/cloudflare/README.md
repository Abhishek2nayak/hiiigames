# Cloudflare standalone launch

Player site: https://hiii-games.abhi18nayak.workers.dev

This launch uses the existing React Router player site with a repository-backed
catalogue. It includes all eight first-party games, search, categories, local
progress and recently played games. Account, library and developer upload pages
are replaced with explanatory pages. The contact and copyright forms arrive as
emails, see below. No database or paid storage is used.
The full platform with accounts and the Studio is separate, see DEPLOY.md in the root.

Each game is deployed as a separate static-assets Worker, with its own browser
origin, sandbox and CSP. The site uses server rendering on a Worker; this dynamic
traffic is subject to the account's free Workers quota. Static game requests use
Workers Static Assets. The existing `makeframe-cache` R2 bucket is not used.

With Node 24+, installed workspace dependencies and a Wrangler login:

```sh
node deploy/cloudflare/build.ts
node deploy/cloudflare/deploy.ts
node deploy/cloudflare/verify.ts https://hiii-games.abhi18nayak.workers.dev
node deploy/cloudflare/browser-check.ts
```

The build accepts `CLOUDFLARE_WORKERS_SUBDOMAIN` and optional `CONTACT_EMAIL`.
Without a contact email, the launch does not publish a personal email address.
Generated configs, game assets and catalogue data live in ignored `dist/`.
Rebuild before every deployment. Wrangler publishes games first and the site last.

## Contact and copyright forms

`/contact` and `/copyright` send what a visitor writes to a Gmail mailbox. The site
Worker checks the visitor with Turnstile and then talks to `smtp.gmail.com` itself,
so there is no email service to pay for and no domain to own. Gmail allows about
500 emails a day. Nothing is stored on our side. Use a Gmail account made for this:
its app password opens the whole mailbox.

| Setting | What it is |
|---|---|
| `GMAIL_USER` | Address of the Gmail account that sends |
| `GMAIL_APP_PASSWORD` | From https://myaccount.google.com/apppasswords, needs 2-Step Verification |
| `TURNSTILE_SITE_KEY` | From a Turnstile widget with the site's hostname, mode Managed |
| `TURNSTILE_SECRET` | From the same widget |
| `MAIL_TO` | Optional. Another mailbox that gets the messages |

Set the first four or none. Without them the forms are hidden and the site works as
before. `build.ts` needs the site key, `deploy.ts` needs the others. A secret that is
later left out stays in Cloudflare until `wrangler secret delete` removes it.
When a message does not arrive, `wrangler tail hiii-games` shows Gmail's answer.

## Deploying from GitHub

Every push to `main` that passes the tests is published by the `deploy` job in
`.github/workflows/ci.yml`. It reads the settings above from the repository's Actions
secrets, plus `CLOUDFLARE_API_TOKEN`, a token from the "Edit Cloudflare Workers"
template. A deploy from a laptop without the settings hides the forms again.

To run the full local application again, use the normal workspace build without
`VITE_GUEST_MODE=true`. The standalone build replaces `apps/web/build`.
