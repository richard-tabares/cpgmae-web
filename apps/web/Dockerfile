# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@12.18.0 --activate

FROM base AS deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc turbo.json ./
COPY packages/config/package.json ./packages/config/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/api-client/package.json ./packages/api-client/package.json
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
RUN pnpm install --frozen-lockfile

FROM deps AS builder
ENV NODE_ENV=production
COPY . .
RUN pnpm --filter @cpgmae/contracts build \
  && pnpm --filter @cpgmae/api-client build \
  && pnpm --filter @cpgmae/web build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system --gid 1001 cpgmae \
  && useradd --system --uid 1001 --gid cpgmae --create-home cpgmae
WORKDIR /app
COPY --from=builder --chown=cpgmae:cpgmae /app/apps/web/.next/standalone ./
COPY --from=builder --chown=cpgmae:cpgmae /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=cpgmae:cpgmae /app/apps/web/public ./apps/web/public
USER cpgmae
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
