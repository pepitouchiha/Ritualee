# ---- Build stage ----
FROM node:22-alpine AS builder

RUN corepack enable && corepack prepare pnpm@11.17.0 --activate

WORKDIR /app

# 1. Copiar manifestos y configs de build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/

RUN pnpm install --frozen-lockfile

# 2. Copiar TODO el codigo fuente
COPY packages/shared/ packages/shared/
COPY apps/api/ apps/api/

# 3. Compilar
RUN pnpm -F @ritualee/shared build
RUN pnpm -F @ritualee/api build

# ---- Runtime stage ----
FROM node:22-alpine

RUN corepack enable && corepack prepare pnpm@11.17.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/

RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/packages/shared/dist packages/shared/dist/
COPY --from=builder /app/apps/api/dist apps/api/dist/

RUN mkdir -p apps/api/uploads

EXPOSE 3000

WORKDIR /app/apps/api
CMD ["node", "dist/index.js"]
