# Ritualeé — ecommerce

Catálogo público y pedido por WhatsApp. Monorepo TypeScript con pnpm workspaces.

La especificación viva del proyecto es `docs/plan/01-catalogo-y-pedido-whatsapp.md`
(la edita únicamente el agente `planner`). La identidad visual está en
`docs/brand/identidad-ritualee.md`.

---

## Estado de la implementación

| Paquete                                                 | Estado                                  |
| ------------------------------------------------------- | --------------------------------------- |
| Raíz del monorepo (tooling, tsconfig, eslint, prettier) | ✅ BE-1                                 |
| `packages/shared` (`@ritualee/shared`)                  | ✅ BE-2 — tipos del contrato y regla D9 |
| `apps/api` (`@ritualee/api`)                            | ✅ BE-3 … BE-18 — API completa, verificada contra PostgreSQL real |
| `apps/web` (`@ritualee/web`)                            | ✅ FE-1 … FE-16 — storefront y panel admin completos, assets de marca reales (Q8) |

Verificado extremo a extremo: `docker compose up -d db`, migraciones, seed
`--demo`, `pnpm run dev` (API + web) y navegación real del storefront con
datos de PostgreSQL. `apps/api` y `apps/web` también tienen Dockerfile propio
para desplegar el stack completo en contenedores (ver «Docker» más abajo).

---

## Requisitos

- **Node.js ≥ 22** (probado en 24 LTS) y **pnpm ≥ 11** (`corepack enable` o
  `npm install -g pnpm` si no lo tienes).
- **Docker Desktop** (para PostgreSQL 16, y opcionalmente para correr toda la
  app en contenedores).

## Puesta en marcha

```bash
# 1. Dependencias de todos los workspaces
pnpm install

# 2. Variables de entorno
cp .env.example .env        # en PowerShell: Copy-Item .env.example .env
#    edita .env: contraseña de Postgres, JWT_SECRET, WHATSAPP_PHONE, ADMIN_*

# 3. Base de datos (solo Postgres en Docker; API y web corren con pnpm)
pnpm run db:up               # docker compose up -d db
pnpm run db:migrate
pnpm run db:seed             # añade --demo para datos de ejemplo

# 4. Desarrollo
pnpm run dev                 # API + web en paralelo
```

## Docker (stack completo)

`docker-compose.yml` también levanta la API y el web como contenedores propios
(`apps/api/Dockerfile`, `apps/web/Dockerfile` con Nginx), útil para probar el
build de producción sin instalar Node localmente:

```bash
docker compose up -d          # db + api + web
docker compose logs -f api    # logs de un servicio puntual
docker compose down           # detener todo
```

Para desarrollo del día a día es más rápido levantar solo `db` con Docker y
correr `api`/`web` con `pnpm run dev` (recarga en caliente); el stack completo
en contenedores es para verificar el build de producción, no para iterar.

## Scripts de la raíz

| Script                                          | Qué hace                                                             |
| ------------------------------------------------ | ----------------------------------------------------------------------- |
| `pnpm run dev`                                  | Levanta API y web en paralelo (`concurrently`)                      |
| `pnpm run dev:api` / `dev:web`                  | Levanta solo uno de los dos                                         |
| `pnpm run build`                                | Compila `@ritualee/shared`. `apps/api`/`apps/web` se compilan con su propio `pnpm -F <paquete> build` (o vía `predev`/`prebuild`) |
| `pnpm run typecheck`                            | `tsc --noEmit` en cada workspace que lo defina (`pnpm -r`)          |
| `pnpm run lint`                                 | ESLint 9 (flat config) sobre todo el repo, `--max-warnings=0`       |
| `pnpm run format` / `format:check`              | Prettier                                                             |
| `pnpm test`                                     | Tests de cada workspace (vitest, `pnpm -r`)                         |
| `pnpm run db:up` / `db:down`                    | `docker compose up -d db` / `down`                                   |
| `pnpm run db:migrate` / `db:seed` / `db:reset`  | Migraciones y semillas (delegan a `apps/api`)                        |

Para un workspace puntual: `pnpm -F @ritualee/api <script>` o
`pnpm -F @ritualee/web <script>` (equivalente al `-w` de npm).

## Variables de entorno

Todas viven en `.env` en la raíz (nunca se versiona; el ejemplo sí).

| Variable                                              | Ejemplo                      | Para qué                                    |
| ----------------------------------------------------- | ---------------------------- | ------------------------------------------- |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `ritualee`                   | Credenciales del contenedor                 |
| `POSTGRES_PORT`                                       | `5432`                       | Puerto publicado en el host                 |
| `DATABASE_URL`                                        | `postgres://…/ritualee`      | Conexión de la API                          |
| `DATABASE_URL_TEST`                                   | `postgres://…/ritualee_test` | Base de datos de los tests de integración   |
| `API_PORT`                                            | `3000`                       | Puerto HTTP de la API                       |
| `NODE_ENV`                                            | `development`                | `development` \| `test` \| `production`     |
| `JWT_SECRET`                                          | _(≥ 32 caracteres)_          | Firma de la cookie de sesión del panel      |
| `COOKIE_SECURE`                                       | `false`                      | `true` solo detrás de HTTPS                 |
| `CORS_ORIGIN`                                         | `http://localhost:5173`      | Origen autorizado del storefront            |
| `PUBLIC_BASE_URL`                                     | `http://localhost:3000`      | Base de las URLs absolutas de imágenes      |
| `UPLOAD_DIR`                                          | `./uploads`                  | Carpeta de imágenes (relativa a `apps/api`) |
| `MAX_UPLOAD_MB`                                       | `8`                          | Tamaño máximo por imagen                    |
| `STORE_NAME`                                          | `Ritualeé`                   | Nombre mostrado en la tienda                |
| `WHATSAPP_PHONE`                                      | `573001234567`               | **Número que recibe los pedidos**           |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD`                      | —                            | Usuario del panel creado por el seed        |

### Cómo cambiar el número de WhatsApp

Es el único punto por el que entran los pedidos, así que merece su propio párrafo.

1. Edita `WHATSAPP_PHONE` en `.env`: **solo dígitos**, con indicativo de país y
   sin `+`, espacios ni guiones. Colombia: `57` + celular de 10 dígitos →
   `573001234567`.
2. Reinicia la API. El valor se sirve en `GET /api/v1/config` y el storefront lo
   usa para construir el enlace `wa.me`.
3. `573001234567` es el **número de ejemplo**. La API se niega a arrancar con
   `NODE_ENV=production` si sigue puesto (riesgo R1 del plan).

---

## Estructura

```
/
├─ packages/shared/   # @ritualee/shared — contrato de tipos + dominio puro
├─ apps/api/          # @ritualee/api    — Express 5 + PostgreSQL
├─ apps/web/          # @ritualee/web    — Vue 3 + Vite
└─ docs/              # plan y marca (propiedad de `planner`)
```

### `@ritualee/api`

Express 5 + `pg` con SQL parametrizado. Sin ORM.

```
apps/api/
├─ db/migrations/*.sql          # esquema versionado (nunca se edita una aplicada)
│  ├─ 001_init.sql                  # esquema completo inicial
│  └─ 002_size_group_sizes_trigger.sql  # cuarto constraint trigger de D9 (BE-18)
└─ src/
   ├─ index.ts / app.ts         # bootstrap y composición de Express
   ├─ config/env.ts             # validación de entorno con zod (falla al arrancar)
   ├─ db/                       # pool, runner de migraciones, seed, reset
   ├─ http/                     # error-handler, not-found, rate-limit, require-admin
   ├─ lib/                      # errors, logger, slug, pg-errors, image-processor
   └─ modules/
      ├─ catalog/  cart/  config/  auth/
      └─ admin/    # categories, products, variants, colors, sizes, images
```

Capas: **rutas → servicio → repositorio**. El SQL vive solo en los repositorios,
la lógica de negocio solo en los servicios, y las rutas se limitan a validar con
zod y serializar. Los DTO salen de `@ritualee/shared`; la API no declara tipos
de respuesta propios.

Tres reglas transversales que conviene conocer antes de tocar nada:

- **Disponibilidad (D1).** `computeEffectiveSoldOut()` en
  `modules/catalog/catalog.mapper.ts` es la única implementación. El backend
  devuelve `isSoldOut` ya resuelto; el frontend no lo recalcula.
- **Grupos de talla (D9).** La regla es `isSizeAllowedForCategory()` de
  `@ritualee/shared`. Se aplica en los servicios (para dar un `409` con la lista
  de variantes conflictivas) y además la refuerzan tres constraint triggers en la
  base de datos. Ninguna capa reimplementa la condición.
- **Errores.** Todo sale por el envelope `ApiErrorBody`. La traducción de errores
  de PostgreSQL está centralizada en `lib/pg-errors.ts` (`23505` → `CONFLICT`,
  `23503` → `CATEGORY_NOT_EMPTY` o `404`, `23514` del trigger de D9 →
  `INCOMPATIBLE_SIZE_GROUP`). Nunca se filtra SQL ni stack al cliente.

#### Endpoints

| Público                      | Admin (cookie `rt_admin`)                                   |
| ---------------------------- | ----------------------------------------------------------- |
| `GET /health`                | `POST/GET /api/v1/admin/auth/{login,logout,me}`             |
| `GET /api/v1/config`         | `GET POST PATCH DELETE /api/v1/admin/categories[/:id]`      |
| `GET /api/v1/categories`     | `GET POST PATCH DELETE /api/v1/admin/colors[/:id]`          |
| `GET /api/v1/products`       | `GET POST PATCH DELETE /api/v1/admin/sizes[/:id]`           |
| `GET /api/v1/products/:slug` | `GET POST /api/v1/admin/products`, `GET PATCH DELETE /:id`  |
| `POST /api/v1/cart/validate` | `PATCH /api/v1/admin/products/:id/sold-out`                 |
| `GET /uploads/*` (imágenes)  | `POST /api/v1/admin/products/:id/variants`                  |
|                              | `PATCH DELETE /api/v1/admin/variants/:variantId[/sold-out]` |
|                              | `POST /api/v1/admin/products/:id/images`                    |
|                              | `PUT /api/v1/admin/products/:id/images/order`               |
|                              | `PATCH DELETE /api/v1/admin/images/:imageId`                |

El contrato exacto (parámetros, cuerpos y códigos de error) está en la sección
«Contrato de API» del plan.

#### Migraciones

`apps/api/db/migrations/*.sql`, aplicadas por un runner propio
(`src/db/migrate.ts`) que registra cada versión en `schema_migrations` y ejecuta
cada archivo **en su propia transacción**. Es idempotente.

- Un cambio de esquema es **siempre** un archivo nuevo (`002_*.sql`, `003_*.sql`).
- **Nunca** se edita una migración ya aplicada.
- `pnpm run db:reset` borra el esquema y lo reconstruye; está bloqueado con
  `NODE_ENV=production`.

### `@ritualee/shared`

Es la **única** fuente de tipos entre backend y frontend: nadie redeclara un DTO
en su propio paquete (riesgo R10). Contiene además el dominio puro y testeable:

- `catalog.ts` — DTOs del catálogo público y `isSizeAllowedForCategory()`, la
  única implementación de la regla de grupos de talla (D9).
- `api.ts` — envelope de error, códigos y paginación.
- `admin.ts` — DTOs de escritura y lectura del panel.
- `money.ts`, `whatsapp.ts` — formato de moneda y builder del mensaje (FE-8).

Se consume compilado (`dist/`), así que **hay que construirlo antes de arrancar
los apps**:

```bash
pnpm -F @ritualee/shared build
pnpm -F @ritualee/shared test
```

`apps/api` lo construye solo en sus scripts `predev` / `prebuild` (riesgo R11).

### `@ritualee/web`

Vue 3 + Vite, Pinia y Vue Router. CSS plano con tokens de marca (sin
framework de UI).

```
apps/web/
├─ public/fonts/         # Bodoni Moda + Questrial self-hosted (.woff2)
└─ src/
   ├─ assets/
   │  ├─ brand/           # wordmark.svg, isotype.svg, pattern.svg (vectores reales del manual)
   │  └─ styles/          # tokens.css, typography.css, base.css
   ├─ components/
   │  ├─ storefront/      # catálogo, producto, carrito
   │  └─ admin/           # panel de administración
   ├─ views/               storefront/ y admin/
   ├─ stores/               cart.ts, auth.ts, config.ts, toast.ts (Pinia)
   ├─ services/             http.ts + un cliente por dominio (catalog, cart, admin, config)
   └─ composables/          useAsync, useCart, useWhatsAppCheckout, useSizeOptions
```

- **Assets de marca (Q8, resuelta).** `wordmark.svg` e `isotype.svg` llevan el
  color fijo en el propio archivo (no `currentColor`): se referencian con
  `<img :src="...">`, y un SVG externo cargado así queda aislado del CSS del
  documento. El header usa el lockup horizontal de la página 8 del manual
  (isotipo a la izquierda + logotipo); los espacios sin foto de producto
  (`ProductCard.vue`, `ProductGallery.vue`) muestran el isotipo como marca de
  agua (`.rt-media-placeholder` en `base.css`) en vez de un bloque vacío.
- **Disponibilidad (D1) y grupos de talla (D9).** El frontend nunca recalcula
  estas reglas: consume `isSoldOut` e `isSizeAllowedForCategory()` ya
  resueltos desde `@ritualee/shared` / la API.
- **Checkout por WhatsApp (D2/D3).** El carrito vive en `localStorage`
  (snapshot denormalizado); `POST /api/v1/cart/validate` lo revalida al
  entrar a `/carrito`. El mensaje se arma con funciones puras de
  `@ritualee/shared/whatsapp.ts` y abre `wa.me` con un `<a href>`
  precomputado (nunca `window.open` tras un `await`, para no perder el gesto
  del usuario en Safari/Chrome iOS).

---

## Verificación

```bash
pnpm run typecheck       # tsc --noEmit / vue-tsc en todos los workspaces
pnpm run lint            # ESLint 9, --max-warnings=0
pnpm test                # vitest en todos los workspaces
pnpm run build           # compila shared (api/web tienen su propio build)
```

Los tests del backend se dividen en dos grupos:

- **Unitarios** (`apps/api/test/unit/`) — no necesitan base de datos: `slugify`,
  `computeEffectiveSoldOut` (tabla de verdad de D1), traducción de errores de
  PostgreSQL, validación del entorno y detección de firmas de imagen.
- **Integración** (`apps/api/test/integration/`) — necesitan PostgreSQL. Si no
  hay base de datos, la suite **se salta con un aviso explícito** (aparecen como
  `skipped`, nunca como verdes falsos).

Con Docker disponible, la verificación completa del backend es:

```bash
pnpm run db:up                    # docker compose up -d db; el contenedor debe quedar (healthy)
docker compose ps                 # comprobar el healthcheck
pnpm run db:migrate               # y otra vez: debe decir "sin migraciones pendientes"
pnpm run db:seed -- --demo        # 11 tallas, 5 colores, 4 categorías, 6 productos
pnpm -F @ritualee/api test        # tests de integración, ninguno saltado
pnpm run dev:api                  # GET http://localhost:3000/health -> { "db": "up" }
```

Esta secuencia ya se corrió de punta a punta contra un Postgres real (no es
solo la teoría del plan): migraciones, seed `--demo` y ambos dev servers
levantan sin errores.

La base de pruebas (`ritualee_test`, variable `DATABASE_URL_TEST`) la crea el
propio `globalSetup` de vitest si no existe; entre tests se truncan todas las
tablas y se reinserta el seed base.

## Convenciones

- ESM en todo el repo (`"type": "module"`); los imports relativos en TypeScript
  llevan extensión `.js` (`moduleResolution: NodeNext`).
- `strict: true`, sin `any` implícito. Un `any` explícito exige un comentario que
  lo justifique.
- `tsconfig.base.json` fija `lib: ["ES2023"]` **sin DOM** a propósito, para que
  `packages/shared` no pueda tocar `window` ni `document`. `apps/web` amplía
  `lib` con `DOM` en su propio `tsconfig.json`.
- Backend en `kebab-case.ts`; componentes Vue en `PascalCase.vue`.
- JSON de la API en `camelCase`; base de datos en `snake_case`.
- Prettier formatea; ESLint no discute estilo.
