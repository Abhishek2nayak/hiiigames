# hiiigames

Browser games platform: a site for players, a Studio for developers, a panel for the team, and a separate
domain that runs the games. The full plan is in [PLAN.md](PLAN.md).

## Run it

Needs Node 24+ and pnpm.

```sh
pnpm install
pnpm dev
```

| Address | What it is |
|---|---|
| http://localhost:3000 | Player site |
| http://localhost:3001 | Developer Studio, with the docs for developers |
| http://localhost:3002 | Admin panel, for the team only |
| http://127.0.0.1:4000/api | API |
| `http://<game>.localhost:4000` | Games |

There is nothing else to set up. The API and the games run in Cloudflare's own runtime on this computer, with a
local database and local buckets in `.data/platform/`. The program that checks uploads starts too.
Emails are not sent: sign-in codes appear in the log.

### Become an admin

Create an account on the player site, stop `pnpm dev`, then:

```sh
pnpm --filter @hiii/api exec wrangler d1 execute hiii --local --persist-to ../../.data/platform/state \
  --command "update user set role = 'admin' where email = 'you@example.com'"
```

Start again, sign in on the admin panel and turn on two-step sign-in on its account page. From there, the Team page gives other people their role.

## Check it

```sh
pnpm typecheck
pnpm test
pnpm e2e      # uses the Chrome installed on this machine, and its own ports and data
```

`e2e/isolation.spec.ts` runs a deliberately hostile game and checks that it cannot reach the
player site. Keep it passing: it guards the main security promise of the platform.

`e2e/requests.spec.ts` counts what every page asks our servers for. The free plan allows 100,000 requests a day for
everything together, so a page may not start asking for more without a reason.

## Layout

| Folder | What it is |
|---|---|
| `apps/web` | Player site (React, React Router, Vite) |
| `apps/studio` | Developer Studio and its docs (React, React Router, Vite). Plain files, made while building |
| `apps/admin` | The team's panel: visitors, games, review, roles. On an address of its own, never inside of the Studio |
| `apps/api` | Accounts, catalogue, uploads and review (Cloudflare Worker with Hono, D1 and R2) |
| `apps/processor` | Command-line program that checks and unpacks uploads. Runs on the team's computer |
| `apps/game-edge` | Serves game files from the games domain (Cloudflare Worker) |
| `packages/ui` | Theme, forms and game player shared by the three sites |
| `packages/sdk` | SDK used by games, plus the page's side of the connection |
| `deploy/platform` | Runs the whole platform here, sets up Cloudflare and puts it live |
| `deploy/cloudflare` | The player site on its own, without accounts. This is what is live today |
| `design/ASSET-PROMPTS.md` | Prompts for every picture on the site |
| `games/` | Our own games. `catalog.json` lists them, `kit/` is their shared shell |

`pnpm dev` publishes everything in `games/catalog.json`. For the live platform, `pnpm processor own-games` does.

## Put it online

[DEPLOY.md](DEPLOY.md) goes through it step by step.

Known limits:

- Uploads are only checked while the processor runs on somebody's computer.
- Without a domain, only the team may open a studio. [DEPLOY.md](DEPLOY.md) says why.
- The developer agreement has not been checked by a lawyer, and there are no player terms yet.
- Ads and payouts do not exist. The SDK's ad calls answer that no ad was shown.
