# Ritualeé — ecommerce

Catálogo público y pedido por WhatsApp. Monorepo TypeScript con npm workspaces.

La especificación viva del proyecto es `docs/plan/01-catalogo-y-pedido-whatsapp.md`
(la edita únicamente el agente `planner`). La identidad visual está en
`docs/brand/identidad-ritualee.md`.

---

## Estado de la implementación

| Paquete                                                 | Estado                                  |
| ------------------------------------------------------- | --------------------------------------- |
| Raíz del monorepo (tooling, tsconfig, eslint, prettier) | ✅ BE-1                                 |
| `packages/shared` (`@ritualee/shared`)                  | ✅ BE-2 — tipos del contrato y regla D9 |
| `apps/api` (`@ritualee/api`)                            | ✅ BE-3 … BE-16 — API completa          |
| `apps/web` (`@ritualee/web`)                            | 🚧 en curso (`frontend-coder`, FE-1…)   |

> **Pendiente de verificar contra PostgreSQL.** El backend se escribió y
> tipó completo, pero en la máquina de desarrollo **no había Docker instalado**,
> así que las migraciones, el seed y la suite de integración **nunca llegaron a
> ejecutarse**. Cuando Docker esté disponible, corre la lista de «Verificación»
> más abajo antes de dar el backend por bueno.

---

## Requisitos

- **Node.js ≥ 22** (probado en 24 LTS) y **npm ≥ 10**.
- **Docker Desktop** (para PostgreSQL 16).

## Puesta en marcha

```bash
# 1. Dependencias de todos los workspaces
npm install

# 2. Variables de entorno
cp .env.example .env        # en PowerShell: Copy-Item .env.example .env
#    edita .env: contraseña de Postgres, JWT_SECRET, WHATSAPP_PHONE, ADMIN_*

# 3. Base de datos
npm run db:up               # docker compose up -d
npm run db:migrate
npm run db:seed             # añade --demo para datos de ejemplo

# 4. Desarrollo
npm run dev                 # API + web en paralelo
```

## Scripts de la raíz

| Script                                        | Qué hace                                                      |
| --------------------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                                 | Levanta API y web en paralelo (`concurrently`)                |
| `npm run dev:api` / `npm run dev:web`         | Levanta solo uno de los dos                                   |
| `npm run build`                               | Compila `@ritualee/shared` y luego el resto de workspaces     |
| `npm run typecheck`                           | `tsc --noEmit` en cada workspace que lo defina                |
| `npm run lint`                                | ESLint 9 (flat config) sobre todo el repo, `--max-warnings=0` |
| `npm run format` / `format:check`             | Prettier                                                      |
| `npm test`                                    | Tests de cada workspace (vitest)                              |
| `npm run db:up` / `db:down`                   | Contenedor de PostgreSQL                                      |
| `npm run db:migrate` / `db:seed` / `db:reset` | Migraciones y semillas                                        |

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
├─ db/migrations/001_init.sql   # esquema versionado (nunca se edita una aplicada)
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
- `npm run db:reset` borra el esquema y lo reconstruye; está bloqueado con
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
npm run build -w @ritualee/shared
npm test  -w @ritualee/shared
```

`apps/api` lo construye solo en sus scripts `predev` / `prebuild` (riesgo R11).

---

## Verificación

```bash
npm run typecheck        # tsc --noEmit en todos los workspaces
npm run lint             # ESLint 9, --max-warnings=0
npm test                 # vitest en todos los workspaces
npm run build            # compila shared + api (+ web)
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
npm run db:up                     # el contenedor debe quedar (healthy)
docker compose ps                 # comprobar el healthcheck
npm run db:migrate                # y otra vez: debe decir "sin migraciones pendientes"
npm run db:seed -- --demo         # 11 tallas, 5 colores, 4 categorías, 6 productos
npm test -w @ritualee/api         # ~150 tests, ninguno saltado
npm run dev:api                   # GET http://localhost:3000/health -> { "db": "up" }
```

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
