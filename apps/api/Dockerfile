# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@12.18.0 --activate

FROM base AS deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc turbo.json ./
COPY packages/config/package.json ./packages/config/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/api-client/package.json ./packages/api-client/package.json
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
RUN pnpm install --frozen-lockfile

FROM deps AS builder
COPY . .
RUN pnpm --filter @cpgmae/contracts build \
  && pnpm --filter @cpgmae/api build

FROM builder AS tools
ENTRYPOINT ["pnpm", "--filter", "@cpgmae/api"]
CMD ["db:migrate"]

FROM builder AS prod-deps
RUN pnpm --filter @cpgmae/api deploy --prod /prod/api

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV PORT=3001
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system --gid 1001 cpgmae \
  && useradd --system --uid 1001 --gid cpgmae --create-home cpgmae
WORKDIR /app/apps/api
COPY --from=prod-deps --chown=cpgmae:cpgmae /prod/api ./
RUN rm -rf src scripts .turbo drizzle.config.ts eslint.config.mjs \
  tsconfig.json tsconfig.build.json vitest.config.ts vitest.integration.config.ts \
  pnpm-lock.yaml pnpm-workspace.yaml \
  && find dist -name '*.map' -delete
RUN mkdir -p /var/lib/cpgmae/uploads \
  && chown -R cpgmae:cpgmae /var/lib/cpgmae
USER cpgmae
EXPOSE 3001
CMD ["node", "dist/server.js"]
