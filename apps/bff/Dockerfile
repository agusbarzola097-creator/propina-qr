# Build context is the repo root: docker build -f apps/bff/Dockerfile .
# Node 24 is the active LTS line; keep it in step with .nvmrc, engines and CI.
FROM node:24-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/config/package.json packages/config/
COPY packages/bff-contract/package.json packages/bff-contract/
COPY apps/tip-web/package.json apps/tip-web/
COPY apps/backoffice-web/package.json apps/backoffice-web/
COPY apps/bff/package.json apps/bff/
COPY apps/api/package.json apps/api/
COPY apps/mock-pay/package.json apps/mock-pay/
RUN npm ci --ignore-scripts
COPY packages packages
COPY apps/bff apps/bff
RUN npm run build -w @propina/bff-contract && npm run build -w apps/bff

FROM node:24-alpine AS prod-deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/config/package.json packages/config/
COPY packages/bff-contract/package.json packages/bff-contract/
COPY apps/tip-web/package.json apps/tip-web/
COPY apps/backoffice-web/package.json apps/backoffice-web/
COPY apps/bff/package.json apps/bff/
COPY apps/api/package.json apps/api/
COPY apps/mock-pay/package.json apps/mock-pay/
RUN npm ci --omit=dev --ignore-scripts -w apps/bff

FROM node:24-alpine AS runtime
ENV NODE_ENV=production     PORT=8080
WORKDIR /repo
COPY --from=prod-deps /repo/node_modules node_modules
COPY apps/bff/package.json apps/bff/
COPY packages/bff-contract/package.json packages/bff-contract/
COPY --from=build /repo/packages/bff-contract/dist packages/bff-contract/dist
COPY --from=build /repo/apps/bff/dist apps/bff/dist
USER node
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT ?? 8080}/health`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/bff/dist/server.js"]
