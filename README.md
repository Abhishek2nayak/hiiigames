# hiiigames

Browser games platform: a site for players, a Studio for developers, and a separate domain that runs
the games. The full plan is in [PLAN.md](PLAN.md).

## Run it

Needs Node 24+ and pnpm.

```sh
pnpm install
pnpm dev
```

| Address | What it is |
|---|---|
| http://localhost:3000 | Player site |
| http://localhost:3001 | Developer Studio and review page |
| http://localhost:4100 | API |
| `http://<game>.localhost:4000` | Games |

There is nothing else to set up. The local database, uploaded files and outgoing emails live in `.data/`.
Emails are not sent: open the newest file in `.data/outbox/` for the link, for example to confirm an account.

### Become an admin

Create an account, stop `pnpm dev`, then:

```sh
node apps/api/src/make-admin.ts you@example.com
```

Start again, turn on two-step sign-in on the Studio's account page, and open Review.

## Check it

```sh
pnpm typecheck
pnpm test
pnpm e2e      # uses the Chrome installed on this machine, and its own ports and data
```

`e2e/isolation.spec.ts` runs a deliberately hostile game and checks that it cannot reach the
player site. Keep it passing: it guards the main security promise of the platform.

## Layout

| Folder | What it is |
|---|---|
| `apps/web` | Player site (Next.js) |
| `apps/studio` | Developer Studio and review page (Next.js) |
| `apps/api` | Accounts, catalogue, uploads and review (Fastify, Postgres) |
| `apps/game-edge` | Serves game files from the games domain (Cloudflare Worker) |
| `packages/ui` | Theme, forms and game player shared by both sites |
| `packages/sdk` | SDK used by games, plus the page's side of the connection |
| `games/` | Our own games. `catalog.json` lists them, `kit/` is their shared shell |

The API publishes everything in `games/catalog.json` when it starts.

## Before it can go online

`.env.example` lists every setting. These parts are not done yet:

- Uploaded games are stored on the API's own disk. The Worker reads from R2, so `apps/api/src/storage.ts`
  needs an R2 version before the two can run on different machines.
- Upload checks run inside the API process. Run one copy of the API until they move to a shared queue.
- Rate limits are counted in memory, per copy of the API.
