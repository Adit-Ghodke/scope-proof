FROM node:20-slim

RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
RUN corepack enable && corepack prepare pnpm@10.0.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

RUN pnpm install --frozen-lockfile

COPY packages/contracts packages/contracts
COPY apps/api apps/api
COPY apps/web apps/web

RUN pnpm --filter @scopeproof/contracts build
RUN pnpm --filter @scopeproof/api prisma:generate
RUN pnpm --filter @scopeproof/api build
RUN pnpm --filter @scopeproof/web build

EXPOSE 3000 4000
