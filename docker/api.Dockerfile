# The API and its commands. The workspace packages ship source, which tsx runs.
FROM node:22.23.3-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402
WORKDIR /app
RUN npm install --global pnpm@12.23.0

# The manifests first, so that a source change does not install again.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/domain/package.json packages/domain/
COPY packages/mock-api/package.json packages/mock-api/
RUN pnpm install --frozen-lockfile --prod --filter api...

COPY tsconfig.base.json ./
COPY apps/api apps/api
COPY packages/contracts packages/contracts
COPY packages/domain packages/domain
COPY config config
COPY seed seed
COPY docker/api-start.sh /usr/local/bin/api-start

USER node
CMD ["sh", "/usr/local/bin/api-start"]
