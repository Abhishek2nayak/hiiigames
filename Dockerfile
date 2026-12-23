# One file, three images: api, web and studio. Build one with `docker build --target api .`
FROM node:24-slim AS base
RUN npm install --global pnpm@12.30.1
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 CI=true

# Downloads every package once. Only a changed lockfile repeats this step.
FROM base AS packages
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

FROM packages AS source
COPY . .
RUN pnpm install --offline --frozen-lockfile && pnpm build:sdk

# Built aside, so the images below carry only what runs and not the download cache.
FROM packages AS api-files
COPY . .
RUN pnpm install --offline --frozen-lockfile --prod --filter "@hiii/api..."
COPY --from=source /app/packages/sdk/dist packages/sdk/dist

FROM base AS api
COPY --from=api-files /app /app
RUN mkdir .data && chown node .data
ENV NODE_ENV=production PORT=4100
USER node
EXPOSE 4100
HEALTHCHECK --start-period=60s CMD node -e "fetch('http://127.0.0.1:4100/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "apps/api/src/main.ts"]

# The sites write these addresses into their security headers while building.
FROM source AS sites
ARG SITE_ORIGIN STUDIO_ORIGIN API_ORIGIN API_URL GAMES_ORIGIN_TEMPLATE CONTACT_EMAIL
RUN pnpm --parallel --filter @hiii/web --filter @hiii/studio build

FROM packages AS site-files
COPY . .
RUN pnpm install --offline --frozen-lockfile --prod --filter "@hiii/web..." --filter "@hiii/studio..."

FROM base AS site
COPY --from=site-files /app /app
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
HEALTHCHECK --start-period=30s CMD node -e "fetch('http://127.0.0.1:3000/icon.svg').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"

FROM site AS web
COPY --from=sites --chown=node /app/apps/web/.next apps/web/.next
WORKDIR /app/apps/web
USER node
CMD ["node", "node_modules/next/dist/bin/next", "start"]

FROM site AS studio
COPY --from=sites --chown=node /app/apps/studio/.next apps/studio/.next
WORKDIR /app/apps/studio
USER node
CMD ["node", "node_modules/next/dist/bin/next", "start"]
