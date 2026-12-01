# The production build of the app, served by nginx, which passes /api to the API.
FROM node:22.23.3-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402 AS build
WORKDIR /app
RUN npm install --global pnpm@12.23.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/domain/package.json packages/domain/
COPY packages/mock-api/package.json packages/mock-api/
# The build tools are development dependencies, some of them of the workspace root.
RUN pnpm install --frozen-lockfile --filter inventory-dashboard --filter web...

COPY tsconfig.base.json ./
COPY apps/web apps/web
COPY packages packages
COPY config config
RUN pnpm --filter web build

FROM nginx:1.28-alpine@sha256:a8b39bd9cf0f83869a2162827a0caf6137ddf759d50a171451b335cecc87d236
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
