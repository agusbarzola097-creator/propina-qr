# Build context is the repo root: docker build -f apps/backoffice-web/Dockerfile .
# Node 24 is the active LTS line; keep it in step with .nvmrc, engines and CI.
FROM node:24-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/config/package.json packages/config/
COPY packages/bff-contract/package.json packages/bff-contract/
COPY packages/design-tokens/package.json packages/design-tokens/
COPY apps/tip-web/package.json apps/tip-web/
COPY apps/backoffice-web/package.json apps/backoffice-web/
COPY apps/bff/package.json apps/bff/
COPY apps/api/package.json apps/api/
COPY apps/mock-pay/package.json apps/mock-pay/
RUN npm ci --ignore-scripts
COPY packages packages
COPY apps/backoffice-web apps/backoffice-web
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @propina/bff-contract && npm run build -w apps/backoffice-web

FROM node:24-alpine AS runtime
ENV NODE_ENV=production     NEXT_TELEMETRY_DISABLED=1     PORT=8080     HOSTNAME=0.0.0.0
WORKDIR /repo
# The standalone output holds the traced server and its node_modules; static assets are copied beside it.
COPY --from=build --chown=node:node /repo/apps/backoffice-web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/backoffice-web/.next/static apps/backoffice-web/.next/static
USER node
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT ?? 8080}/health`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/backoffice-web/server.js"]
