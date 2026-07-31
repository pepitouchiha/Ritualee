# ---- Build stage ----
FROM node:22-alpine AS builder

RUN corepack enable && corepack prepare pnpm@11.17.0 --activate

WORKDIR /app

# 1. Copiar manifestos de dependencias (para cachear capa de install)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/web/package.json apps/web/

RUN pnpm install --frozen-lockfile

# 2. Copiar TODO el codigo fuente (preserva symlinks de workspace)
COPY packages/shared/ packages/shared/
COPY apps/web/ apps/web/

# 3. Compilar en orden: shared primero, luego web
RUN pnpm -F @ritualee/shared build
RUN pnpm -F @ritualee/web build

# ---- Runtime stage ----
FROM nginx:1.27-alpine

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
