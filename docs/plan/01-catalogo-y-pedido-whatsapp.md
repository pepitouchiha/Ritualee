# Catálogo público y pedido por WhatsApp (entrega 1)

**Estado:** propuesto
**Fecha:** 2026-07-30
**Revisión:** 3 — enmiendas de mantenimiento documental post-implementación (`CategoryDto.isActive`, versión real de Vite, cobertura real de `whatsapp.ts`) y un hueco de diseño detectado en D9, dejado como propuesta sin aprobar. Ver «Cambios de la revisión 3» al final.
**Agentes:** ambos (backend-coder + frontend-coder)

---

## Preguntas abiertas

Q1–Q4 fueron **resueltas por el usuario** (revisión 2) y se conservan en la tabla como registro de la decisión. Q5–Q9 siguen abiertas con supuesto operativo; ninguna bloquea la ejecución.

| # | Pregunta | Estado | Decisión / supuesto | Impacto si cambia |
|---|---|---|---|---|
| Q1 | **Número de WhatsApp de destino** | ✅ **Resuelta** (usuario, rev. 2) | Se confirma el supuesto: placeholder `573001234567`, configurado por el usuario en `.env` mediante `WHATSAPP_PHONE` y expuesto en `GET /api/v1/config`. Fallback en el front: `VITE_WHATSAPP_PHONE`. **Se mantiene la validación que impide arrancar en producción con el placeholder** (ver R1 y BE-3). | Cambio de un valor en `.env`. Cero código. |
| Q2 | **Categorías reales del catálogo** | ✅ **Resuelta** (usuario, rev. 2) | Son **4**: `pijamas` (Pijamas), `batas` (Batas/Robes), `pantuflas` (Pantuflas), `sets-de-descanso` (Sets de descanso). **«Accesorios» queda eliminada del seed.** Todas editables desde el panel. La confirmación de «pantuflas» obliga a introducir grupos de talla — ver **D9**. | Cero código: se editan en el panel o en el seed. |
| Q3 | **¿El precio varía por talla o color?** | ✅ **Resuelta** (usuario, rev. 2) | Se confirma el supuesto: **no**. El precio vive en el producto. `product_variants` no tiene columna de precio. | Si algún día varía, es una migración nueva (`price_cop` nullable en variante con herencia del producto) + ajuste en el builder del mensaje. Cambio acotado. |
| Q4 | **¿El mensaje de WhatsApp debe incluir el link de cada producto?** | ✅ **Resuelta** (usuario, rev. 2) | Se confirma el supuesto: **no**. El mensaje lleva solo productos y total, sin links de producto y sin datos de envío (esto cierra también Q5). Se identifica el ítem por nombre + talla + color. | Añadir una línea por ítem en `buildWhatsAppMessage` + `PUBLIC_STORE_URL`. Cambio de ~10 líneas y sus tests. |
| Q5 | **¿El mensaje menciona envío / ciudad / costo de envío?** | ✅ **Resuelta** (implícita en Q4, rev. 2) | **No.** El envío se acuerda por chat. El mensaje termina en el total de productos. | Añadir bloque opcional al final del mensaje. |
| Q6 | **¿Más de una administradora?** | ⏳ Abierta | **Una sola** cuenta, creada por seed desde `ADMIN_EMAIL` / `ADMIN_PASSWORD`. La tabla soporta N usuarios pero no hay UI de gestión de usuarios en v1. | La tabla ya lo soporta; solo falta UI. |
| Q7 | **Hex exacto del dorado de marca** | ⏳ Abierta | `#c9a227` como token `--rt-gold`, usado solo en detalles decorativos (nunca texto). Ya marcado como supuesto en el manual extraído. | Cambio de una variable CSS. |
| Q8 | **Assets vectoriales del logotipo/isotipo** | ⏳ Abierta | No están exportados del PDF. Se usa un **wordmark tipográfico** en Bodoni Moda + un isotipo SVG placeholder. | Reemplazo de 2 archivos SVG. Ver FE-16 y Riesgos. |
| Q9 | **Dominio público y hosting** | ⏳ Abierta | Fuera de alcance de esta entrega. Todo corre en local (`docker compose` + dos dev servers). | Entrega 2. |
| Q10 | **¿Las pantuflas se venden por talla individual (35, 36…) o por rango (35-36, 37-38)?** | ⏳ Abierta (nueva en rev. 2) | Se siembran tallas individuales **35 a 40**. Si la marca vende por rangos, la administradora crea `35-36`, `37-38`, `39-40` desde el panel (grupo `calzado`) y borra las que no use: **cero código**. | Ninguno. Es dato editable. |

---

## Objetivo

Construir la primera versión del ecommerce de Ritualeé: un catálogo público de productos (pijamas, batas, pantuflas, sets de descanso) con carrito en el navegador y un checkout que **no cobra**: genera un mensaje de WhatsApp con el detalle del pedido y abre `wa.me`. La venta se cierra por chat.

Incluye además un panel de administración con login para que la marca gestione su catálogo (productos, variantes de talla y color, imágenes, categorías) y marque manualmente lo que está agotado, sin control de inventario por cantidades.

---

## Alcance

### Incluye

- Monorepo TypeScript con npm workspaces: `apps/api`, `apps/web`, `packages/shared`.
- PostgreSQL 16 en Docker con `docker-compose.yml`, migraciones versionadas en SQL y seed.
- API REST pública de catálogo (categorías, listado y detalle de producto, configuración de tienda).
- Endpoint de **revalidación** del carrito (solo lectura, no persiste nada).
- Autenticación de administrador (email + contraseña, sesión por cookie httpOnly con JWT).
- CRUD admin: categorías, colores, tallas, productos, variantes, imágenes.
- Switch manual de **agotado** en dos niveles (producto y variante). Justificación en «Supuestos y decisiones».
- **Grupos de talla** (`ropa` / `calzado` / `unica`) para que el tallaje de pantuflas no se mezcle con el de pijamas. Ver D9.
- Subida de imágenes a disco local con derivados WebP (sharp) y servido estático.
- Storefront Vue 3: home, catálogo con filtro por categoría, detalle de producto con selector de talla/color, carrito en `localStorage`, vista de carrito.
- Constructor del mensaje de WhatsApp como funciones puras testeadas en `packages/shared`.
- Sistema de diseño derivado del manual de marca (tokens CSS, tipografías self-hosted, reglas de contraste).
- Tests: unitarios (builder del mensaje, servicios, stores) e integración de API con base de datos real.

### No incluye

- Pasarela de pago, módulo de ventas, módulo de compras, facturación.
- Persistencia de pedidos, clientes, pagos o carritos en base de datos.
- Bandeja de pedidos en el admin (no hay nada que listar).
- Inventario por cantidades, reservas de stock, alertas de bajo stock.
- Cuentas de cliente, wishlist, reseñas, cupones, descuentos.
- Envíos, cotización de flete, integración con transportadoras.
- Multi-idioma, multi-moneda (solo es-CO / COP).
- SSR / SSG / SEO avanzado (el storefront es SPA; sitemap y meta dinámica quedan para entrega 2).
- Tests end-to-end con navegador (Playwright). El flujo crítico se cubre con tests unitarios del builder + integración de API.
- Almacenamiento de imágenes en la nube (S3/Cloudinary), CDN, backups.
- CI/CD, despliegue, dominio, HTTPS.

---

## Supuestos y decisiones

### D1 — Granularidad del switch de «agotado»: **ambos niveles**

Se implementan **dos** banderas independientes:

- `products.is_sold_out` — interruptor maestro del producto.
- `product_variants.is_sold_out` — por combinación talla + color.

**Justificación.** El caso real más frecuente en ropa de dormir es *«se acabó la talla S en rosa, el resto sigue disponible»*: eso exige nivel de variante. Pero también existe *«esta bata se descontinuó / se agotó la tela»*, donde obligar a la administradora a apagar 12 variantes una por una es fricción pura y propensa a error: eso exige nivel de producto. Sin la bandera de producto, la única alternativa sería borrar variantes, perdiendo su configuración. Sin la de variante, se perdería venta al ocultar un producto que sí tiene tallas disponibles.

**Regla de disponibilidad (única fuente de verdad, idéntica en backend y frontend):**

```
variante_disponible = producto.is_published
                   && !producto.is_sold_out
                   && !variante.is_sold_out

producto_agotado    = producto.is_sold_out
                   || no existe ninguna variante con !variante.is_sold_out
```

El backend calcula `isSoldOut` **efectivo** y lo devuelve ya resuelto en `ProductListItem` y `ProductDetail`. El frontend nunca recalcula esa regla a partir de columnas crudas; solo usa `variant.isSoldOut` para deshabilitar opciones individuales del selector.

### D2 — El backend no participa en el checkout, con una excepción de solo lectura

El pedido no se guarda. El frontend arma el mensaje y abre `wa.me`. **Excepción justificada:** al entrar a la vista de carrito, el front llama `POST /api/v1/cart/validate` para refrescar precios y disponibilidad de los ítems guardados en `localStorage`. Motivo: el precio viaja dentro del mensaje de WhatsApp y un carrito de hace tres semanas enviaría un precio que la marca no puede honrar. El endpoint **no escribe nada** en base de datos, no crea sesión ni identifica al usuario; es un `SELECT` disfrazado de POST (usa POST para poder enviar la lista de ítems en el body). Si la llamada falla, el carrito sigue funcionando con los datos del snapshot local y se muestra un aviso no bloqueante.

### D3 — Snapshot en el carrito

`localStorage` guarda un snapshot denormalizado (nombre, talla, color, precio, imagen) además de los IDs. Así el carrito se renderiza sin red y sobrevive a que un producto se despublique. La revalidación de D2 corrige lo que haya cambiado y avisa al usuario antes de generar el mensaje.

### D4 — Dinero como entero

Los precios se guardan en `INTEGER` de pesos colombianos **sin decimales** (`price_cop`). No se usa `numeric` ni centavos: en COP los decimales no existen en la práctica comercial y el entero elimina errores de coma flotante. Máximo representable ≈ 2.147.483.647 COP, de sobra.

### D5 — Formato de moneda propio, sin `Intl`

`formatCop()` se implementa con una regex de agrupación de miles, **no** con `Intl.NumberFormat`. Motivo: el resultado debe ser byte-a-byte determinista entre Node y navegador y entre versiones de ICU (`es-CO` puede producir espacios duros ` ` que ensucian la URL de WhatsApp). Ver especificación exacta más abajo.

### D6 — Catálogo global de tallas y colores

Tallas y colores viven en tablas propias (`sizes`, `colors`) y las variantes las referencian. Motivo: consistencia visual (cada color tiene su hex para el swatch, algo que la marca necesita por su estética) y evita que «Rosa palo», «rosa palo» y «Rosa Palo» convivan como tres colores distintos.

`sizes` incluye una talla `U` («Única») para los productos que se venden en un solo tallaje — típicamente **sets de descanso** y batas de corte holgado. Su función técnica es igual de importante: permite que `product_variants.size_id` sea `NOT NULL` y que la restricción `UNIQUE(product_id, size_id, color_id)` funcione sin la trampa de los `NULL` distintos de Postgres (con `size_id` nullable, Postgres consideraría distintas dos filas `(p, NULL, c)` y permitiría duplicados).

> Corrección de la revisión 1: la justificación original de la talla `U` decía «para accesorios sin tallaje». La categoría «accesorios» no existe (Q2), pero la talla `U` **se mantiene** por el motivo real descrito arriba.

### D9 — Grupos de talla (`size_group`) — nuevo en revisión 2

**Problema.** Al confirmarse la categoría **Pantuflas** (Q2), una lista global y plana de tallas degenera en `S, M, L, XL, U, 35, 36, 37, 38, 39, 40` mezcladas. El editor de variantes de una pijama le ofrecería «37» a la administradora, y el de unas pantuflas le ofrecería «XL». Es un error de usabilidad que además genera datos absurdos en producción.

**Solución.** Se clasifica cada talla en un grupo y cada categoría declara qué grupo usa:

- `sizes.size_group`: `'ropa' | 'calzado' | 'unica'`.
- `categories.size_group`: `'ropa' | 'calzado'`.

**Regla de compatibilidad (única fuente de verdad, en `packages/shared`):**

```ts
export type SizeGroup = 'ropa' | 'calzado' | 'unica';
export type CategorySizeGroup = Exclude<SizeGroup, 'unica'>;  // 'ropa' | 'calzado'

/** Una talla es válida para un producto si comparte grupo con su categoría, o si es 'unica'. */
export function isSizeAllowedForCategory(
  sizeGroup: SizeGroup,
  categoryGroup: CategorySizeGroup,
): boolean {
  return sizeGroup === 'unica' || sizeGroup === categoryGroup;
}
```

`'unica'` es **transversal**, no un grupo asignable a una categoría: cualquier producto, sea de ropa o de calzado, puede tener la talla Única. Por eso `categories.size_group` solo admite dos valores. Esto es exactamente lo que hace falta para que un set de descanso (categoría de grupo `ropa`) pueda venderse en talla `U` sin excepciones ad hoc.

**Caso borde: un producto cambia de categoría teniendo variantes de otro grupo.** (Ej.: unas pantuflas con tallas 37 y 38 se mueven a «Pijamas».) Alternativas evaluadas:

| Opción | Veredicto |
|---|---|
| Borrar en silencio las variantes incompatibles | **Rechazada.** Pérdida de datos invisible para la administradora. |
| Reasignar automáticamente a una talla del grupo nuevo | **Rechazada.** No existe una equivalencia real entre «37» y «M»; inventaría datos. |
| Permitir la inconsistencia y filtrar solo en la UI | **Rechazada.** El catálogo público mostraría «Talla 37» en una pijama. |
| **Bloquear el cambio y exigir acción explícita** | **Elegida.** |

Regla adoptada: `PATCH /admin/products/:id` que cambie `categoryId` a una categoría de **otro grupo** falla con `409 INCOMPATIBLE_SIZE_GROUP`, y `details` enumera las variantes conflictivas. El frontend muestra ese detalle y ofrece un botón que borra esas variantes (llamadas `DELETE` explícitas del usuario) y reintenta el cambio. Las variantes de talla `'unica'` **nunca** son conflictivas, así que mover un producto de talla única entre categorías siempre funciona.

Simétricamente: cambiar `categories.size_group` de una categoría que ya tiene productos con variantes incompatibles falla con el mismo `409`.

**Defensa en profundidad.** La validación vive en el servicio (para dar un 409 con mensaje útil), pero además se instala un **trigger** en la base de datos como red de seguridad, porque hay tres caminos de escritura distintos que pueden romper la invariante (insertar/actualizar variante, cambiar la categoría del producto, cambiar el grupo de la categoría). El trigger levanta `SQLSTATE 23514`, que el error handler traduce a `409 INCOMPATIBLE_SIZE_GROUP`.

> **Hueco detectado en la revisión 3 — cuarto camino de escritura sin trigger.** Los tres triggers de arriba cubren variante, categoría del producto y grupo de la categoría, pero existe un **cuarto camino que este diseño no contempló**: `UPDATE sizes SET size_group = ...`, es decir, cambiar el grupo de una **talla** (no de una categoría). No hay ningún trigger sobre la tabla `sizes`, así que una escritura SQL directa contra esa tabla puede dejar variantes inconsistentes sin que Postgres lo impida.
>
> **Qué queda protegido hoy y qué no.** Por la API la invariante **sí se sostiene**: el endpoint `PATCH /admin/sizes/:id` pasa por `findConflictsIfSizeGroupChanges` (tarea BE-14), que comprueba los conflictos antes de escribir y responde `409 INCOMPATIBLE_SIZE_GROUP`. Lo que falta es la **defensa en profundidad a nivel de base de datos** que sí existe para los otros tres caminos: cualquier escritura a `sizes` que se salte el servicio (una migración futura, un script de mantenimiento, un `psql` directo) puede romper la invariante sin que la base de datos lo note.
>
> **Propuesta, no aprobada:** un cuarto constraint trigger sobre `sizes`, reutilizando `assert_variant_size_group()` con una rama adicional para `TG_TABLE_NAME = 'sizes'`. Ver tarea propuesta **BE-18** (al final de «Tareas — Backend», marcada explícitamente como no aprobada) y el riesgo **R16**. Esto no está aprobado por el usuario; queda documentado para que decida si lo quiere en esta entrega o lo acepta como límite conocido.

### D7 — Autenticación por cookie httpOnly

Login con email + contraseña. Hash con **bcryptjs** (JS puro, cost 12) en lugar de argon2 para evitar compilación nativa en Windows. El token es un **JWT firmado con `jose`** (HS256, expiración 8 h) guardado en cookie `rt_admin` con `httpOnly`, `sameSite: 'strict'`, `secure` en producción, `path: '/api/v1/admin'`. `sameSite: 'strict'` es la mitigación de CSRF (el panel y la API viven en el mismo sitio). Rate limit de 10 intentos / 15 min por IP en el login.

### D8 — Convenciones que decido yo (no requieren consulta)

- API versionada bajo `/api/v1`. JSON en `camelCase`. Base de datos en `snake_case`.
- IDs `uuid` con `DEFAULT gen_random_uuid()` (nativo en PG 13+), para no exponer conteo de catálogo.
- Fechas en ISO 8601 UTC (`timestamptz`), serializadas como string.
- Framework HTTP: **Express 5** + **zod** para validación de entrada. Acceso a datos: **pg** (node-postgres) con SQL parametrizado en repositorios; nada de ORM.
- Migraciones: archivos `.sql` numerados + runner propio (~60 líneas) que las aplica en transacción y registra en `schema_migrations`. Sin dependencia de librería de migraciones.
- Frontend: Vite + Vue Router + Pinia. Estilos con CSS plano + tokens en variables CSS (sin framework de UI; la estética de la marca es demasiado específica para Bootstrap/Vuetify).
- Node 22 LTS, ESM (`"type": "module"`), TypeScript `strict: true` en los tres paquetes.
- Nombres de archivos: `kebab-case.ts` en backend, `PascalCase.vue` en componentes.

---

## Estructura de carpetas

```
/
├─ docker-compose.yml
├─ package.json                  # workspaces + scripts raíz
├─ tsconfig.base.json
├─ eslint.config.js              # flat config, raíz
├─ .prettierrc
├─ .editorconfig
├─ .gitignore
├─ .env.example
├─ README.md
├─ docs/
│  ├─ brand/identidad-ritualee.md      (existente, NO tocar)
│  └─ plan/01-catalogo-y-pedido-whatsapp.md
├─ packages/
│  └─ shared/
│     ├─ package.json            # @ritualee/shared
│     ├─ tsconfig.json
│     └─ src/
│        ├─ index.ts
│        ├─ catalog.ts           # tipos de catálogo
│        ├─ admin.ts             # DTOs de escritura del admin
│        ├─ api.ts               # envelopes, errores, paginación
│        ├─ money.ts             # formatCop
│        └─ whatsapp.ts          # builder del mensaje (funciones puras)
├─ apps/
│  ├─ api/
│  │  ├─ package.json
│  │  ├─ tsconfig.json
│  │  ├─ db/migrations/001_init.sql
│  │  ├─ uploads/                # gitignored, volumen de imágenes
│  │  └─ src/
│  │     ├─ index.ts             # bootstrap http
│  │     ├─ app.ts               # composición de express
│  │     ├─ config/env.ts
│  │     ├─ db/pool.ts | migrate.ts | seed.ts
│  │     ├─ http/                # middlewares: error-handler, require-admin, rate-limit
│  │     ├─ modules/
│  │     │  ├─ catalog/          # routes, controller, service, repository
│  │     │  ├─ cart/
│  │     │  ├─ auth/
│  │     │  └─ admin/            # categories, products, variants, images, colors, sizes
│  │     └─ lib/                 # slug, errors, logger, image-processor
│  └─ web/
│     ├─ package.json
│     ├─ vite.config.ts
│     ├─ index.html
│     ├─ public/fonts/           # woff2 self-hosted
│     └─ src/
│        ├─ main.ts, App.vue, router/
│        ├─ assets/styles/       # tokens.css, base.css
│        ├─ services/            # http.ts, catalog.service.ts, admin.service.ts...
│        ├─ stores/              # cart.ts, auth.ts
│        ├─ composables/         # useWhatsAppCheckout.ts, useAsync.ts
│        ├─ components/          # storefront/ y admin/
│        └─ views/               # storefront/ y admin/
```

### Ownership de archivos (para que los agentes no colisionen)

| Ruta | Dueño |
|---|---|
| `docker-compose.yml`, `apps/api/**`, `packages/shared/src/{index,catalog,admin,api}.ts`, raíz del monorepo (`package.json`, `tsconfig.base.json`, `eslint.config.js`, `.env.example`, `README.md`) | **backend-coder** |
| `apps/web/**`, `packages/shared/src/{money,whatsapp}.ts` y sus tests | **frontend-coder** |
| `docs/**` | **planner** (nadie más edita) |

`packages/shared/src/index.ts` es creado por backend-coder ya exportando `./money.js` y `./whatsapp.js`; frontend-coder solo crea el contenido de esos dos archivos. Así ningún agente edita un archivo del otro.

---

## Modelo de datos

PostgreSQL 16. Todo en el esquema `public`. Migración única inicial `001_init.sql`.

### Extensiones y utilidades

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;   -- búsqueda por nombre con ILIKE

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;
```

Se aplica un trigger `BEFORE UPDATE` con `set_updated_at()` a **todas** las tablas que tengan `updated_at`.

### `categories`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `uuid` | PK, `DEFAULT gen_random_uuid()` |
| `slug` | `text` | `NOT NULL`, `UNIQUE`, `CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')` |
| `name` | `text` | `NOT NULL`, `CHECK (char_length(name) BETWEEN 2 AND 80)` |
| `description` | `text` | nullable |
| `size_group` | `text` | `NOT NULL DEFAULT 'ropa'`, `CHECK (size_group IN ('ropa','calzado'))` |
| `position` | `integer` | `NOT NULL DEFAULT 0` |
| `is_active` | `boolean` | `NOT NULL DEFAULT true` |
| `created_at` / `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

Índices: `UNIQUE(slug)`; `idx_categories_position ON (position, name)`.

`size_group` no admite `'unica'`: es un grupo transversal disponible para toda categoría (ver D9).

### `sizes`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `uuid` | PK |
| `code` | `text` | `NOT NULL`, `UNIQUE`, `CHECK (char_length(code) BETWEEN 1 AND 10)` |
| `label` | `text` | `NOT NULL` |
| `size_group` | `text` | `NOT NULL`, `CHECK (size_group IN ('ropa','calzado','unica'))` |
| `position` | `integer` | `NOT NULL DEFAULT 0` |
| `created_at` / `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

Índices: `UNIQUE(code)`; `idx_sizes_group ON (size_group, position, code)`.

Semilla (11 filas):

| `code` | `label` | `size_group` | `position` |
|---|---|---|---|
| `S` | Talla S | `ropa` | 0 |
| `M` | Talla M | `ropa` | 1 |
| `L` | Talla L | `ropa` | 2 |
| `XL` | Talla XL | `ropa` | 3 |
| `35` | Talla 35 | `calzado` | 20 |
| `36` | Talla 36 | `calzado` | 21 |
| `37` | Talla 37 | `calzado` | 22 |
| `38` | Talla 38 | `calzado` | 23 |
| `39` | Talla 39 | `calzado` | 24 |
| `40` | Talla 40 | `calzado` | 25 |
| `U` | Única | `unica` | 90 |

Los huecos en `position` (3 → 20 → 90) son deliberados: permiten insertar tallas nuevas (`XS`, `XXL`, `34`, rangos como `35-36` de Q10) sin reordenar toda la tabla.

### `colors`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `uuid` | PK |
| `slug` | `text` | `NOT NULL`, `UNIQUE`, mismo `CHECK` de slug que categorías |
| `name` | `text` | `NOT NULL` |
| `hex` | `text` | `NOT NULL`, `CHECK (hex ~* '^#[0-9a-f]{6}$')` |
| `hex_secondary` | `text` | nullable, mismo `CHECK` (para estampados/duotono en el swatch) |
| `position` | `integer` | `NOT NULL DEFAULT 0` |
| `created_at` / `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

Semilla inicial (editable en admin): `marfil #f4efe9`, `rosa-palo #dfb1be`, `vino #a25066`, `negro #101010`, `champagne #e8d9c3`.

### `products`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `uuid` | PK |
| `category_id` | `uuid` | `NOT NULL`, FK → `categories(id)` `ON DELETE RESTRICT` |
| `slug` | `text` | `NOT NULL`, `UNIQUE`, `CHECK` de slug |
| `name` | `text` | `NOT NULL`, `CHECK (char_length(name) BETWEEN 2 AND 120)` |
| `short_description` | `text` | nullable, `CHECK (char_length(short_description) <= 200)` |
| `description` | `text` | nullable |
| `composition` | `text` | nullable (ej. «100% satín de poliéster») |
| `care_instructions` | `text` | nullable |
| `price_cop` | `integer` | `NOT NULL`, `CHECK (price_cop >= 0)` |
| `is_published` | `boolean` | `NOT NULL DEFAULT false` |
| `is_sold_out` | `boolean` | `NOT NULL DEFAULT false` |
| `position` | `integer` | `NOT NULL DEFAULT 0` (curaduría manual del orden) |
| `created_at` / `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

Índices:
- `UNIQUE(slug)`
- `idx_products_category ON (category_id)`
- `idx_products_published ON (is_published, position, created_at DESC)`
- `idx_products_name_trgm ON products USING gin (name gin_trgm_ops)`

`ON DELETE RESTRICT` en la categoría: borrar una categoría con productos devuelve `409 CATEGORY_NOT_EMPTY`. Es intencional — evita huérfanos silenciosos.

### `product_variants`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `uuid` | PK |
| `product_id` | `uuid` | `NOT NULL`, FK → `products(id)` `ON DELETE CASCADE` |
| `size_id` | `uuid` | `NOT NULL`, FK → `sizes(id)` `ON DELETE RESTRICT` |
| `color_id` | `uuid` | `NOT NULL`, FK → `colors(id)` `ON DELETE RESTRICT` |
| `sku` | `text` | nullable, `UNIQUE` (índice parcial `WHERE sku IS NOT NULL`) |
| `is_sold_out` | `boolean` | `NOT NULL DEFAULT false` |
| `position` | `integer` | `NOT NULL DEFAULT 0` |
| `created_at` / `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

Índices: `UNIQUE(product_id, size_id, color_id)`; `idx_variants_product ON (product_id, position)`; `idx_variants_size ON (size_id)`; `idx_variants_color ON (color_id)` (los dos últimos hacen barata la comprobación de «talla/color en uso» al borrar).

Sin columna de precio (Q3, confirmado por el usuario en la revisión 2).

**Invariante de grupo de talla (D9), garantizada por trigger:**

```sql
CREATE OR REPLACE FUNCTION assert_variant_size_group() RETURNS trigger AS $$
DECLARE bad_count integer;
BEGIN
  SELECT count(*) INTO bad_count
  FROM product_variants v
  JOIN products  p ON p.id = v.product_id
  JOIN categories c ON c.id = p.category_id
  JOIN sizes     s ON s.id = v.size_id
  WHERE s.size_group <> 'unica'
    AND s.size_group <> c.size_group
    AND (
      (TG_TABLE_NAME = 'product_variants' AND v.id = NEW.id) OR
      (TG_TABLE_NAME = 'products'         AND p.id = NEW.id) OR
      (TG_TABLE_NAME = 'categories'       AND c.id = NEW.id)
    );

  IF bad_count > 0 THEN
    RAISE EXCEPTION 'Talla incompatible con el grupo de la categoria (% variantes)', bad_count
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_variant_size_group
  AFTER INSERT OR UPDATE OF product_id, size_id ON product_variants
  DEFERRABLE INITIALLY IMMEDIATE
  FOR EACH ROW EXECUTE FUNCTION assert_variant_size_group();

CREATE CONSTRAINT TRIGGER trg_product_category_size_group
  AFTER UPDATE OF category_id ON products
  DEFERRABLE INITIALLY IMMEDIATE
  FOR EACH ROW EXECUTE FUNCTION assert_variant_size_group();

CREATE CONSTRAINT TRIGGER trg_category_size_group
  AFTER UPDATE OF size_group ON categories
  DEFERRABLE INITIALLY IMMEDIATE
  FOR EACH ROW EXECUTE FUNCTION assert_variant_size_group();
```

Son triggers `AFTER` (no `BEFORE`) para poder consultar el estado ya escrito de la fila. El `SQLSTATE 23514` se traduce en el error handler a `409 INCOMPATIBLE_SIZE_GROUP`. El trigger es la **red de seguridad**; el mensaje útil para la administradora lo produce la validación del servicio (BE-12/BE-13), que se ejecuta antes.

> Son exactamente **estos tres** triggers, y no hay un cuarto sobre `sizes`. Eso es un hueco detectado en la revisión 3 (`UPDATE sizes SET size_group = ...` no está protegido a nivel de base de datos, solo por el servicio) — ver la nota en D9 y la propuesta **BE-18**.

### `product_images`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `uuid` | PK |
| `product_id` | `uuid` | `NOT NULL`, FK → `products(id)` `ON DELETE CASCADE` |
| `color_id` | `uuid` | nullable, FK → `colors(id)` `ON DELETE SET NULL` |
| `storage_key` | `text` | `NOT NULL`, `UNIQUE` — ruta relativa del original, ej. `products/<productId>/<uuid>.webp` |
| `thumb_key` | `text` | `NOT NULL` |
| `alt_text` | `text` | `NOT NULL DEFAULT ''` |
| `width` / `height` | `integer` | `NOT NULL`, `CHECK (> 0)` |
| `position` | `integer` | `NOT NULL DEFAULT 0` |
| `created_at` / `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

Índices: `idx_images_product ON (product_id, position)`; `idx_images_color ON (color_id)`.

La imagen principal es la de menor `position`. `color_id` permite que la galería del detalle filtre por el color seleccionado (si hay imágenes de ese color; si no, muestra todas).

### `admin_users`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `uuid` | PK |
| `email` | `text` | `NOT NULL`; índice `UNIQUE (lower(email))` |
| `password_hash` | `text` | `NOT NULL` |
| `display_name` | `text` | `NOT NULL` |
| `is_active` | `boolean` | `NOT NULL DEFAULT true` |
| `last_login_at` | `timestamptz` | nullable |
| `created_at` / `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

### `schema_migrations`

| Columna | Tipo | |
|---|---|---|
| `version` | `text` | PK (nombre del archivo, ej. `001_init.sql`) |
| `applied_at` | `timestamptz` | `NOT NULL DEFAULT now()` |

**No existen** tablas de pedidos, clientes, pagos, compras ni carritos. Es una decisión del modelo de negocio, no un olvido.

---

## Contrato de API

Base: `/api/v1`. Content-Type `application/json` salvo la subida de imágenes (`multipart/form-data`).

### Envelope de error (único para toda la API)

```ts
// packages/shared/src/api.ts
export type ApiErrorCode =
  | 'VALIDATION_ERROR'      // 400
  | 'UNAUTHORIZED'          // 401
  | 'FORBIDDEN'             // 403
  | 'NOT_FOUND'             // 404
  | 'CONFLICT'              // 409  (slug duplicado, variante duplicada)
  | 'CATEGORY_NOT_EMPTY'    // 409
  | 'INCOMPATIBLE_SIZE_GROUP' // 409  (ver D9)
  | 'PAYLOAD_TOO_LARGE'     // 413
  | 'UNSUPPORTED_MEDIA_TYPE'// 415
  | 'RATE_LIMITED'          // 429
  | 'INTERNAL_ERROR';       // 500

export interface ValidationDetail { path: string; message: string; }

/** Variantes que impiden un cambio de categoría o de grupo de talla (D9). */
export interface IncompatibleVariantDetail {
  variantId: string; sizeCode: string; sizeLabel: string;
  sizeGroup: 'ropa' | 'calzado' | 'unica'; colorName: string;
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;                 // legible, en español, sin detalles internos
    // VALIDATION_ERROR -> ValidationDetail[]
    // INCOMPATIBLE_SIZE_GROUP -> IncompatibleVariantDetail[]
    details?: ValidationDetail[] | IncompatibleVariantDetail[];
  };
}

export interface Paginated<T> {
  items: T[];
  page: number;      // 1-based
  pageSize: number;
  total: number;
  totalPages: number;
}
```

Las respuestas exitosas devuelven el recurso **desnudo** (sin envoltura `data`). Los listados devuelven `Paginated<T>`.

### Tipos compartidos de catálogo

```ts
// packages/shared/src/catalog.ts
export type CopAmount = number; // entero, pesos colombianos, sin decimales

export type SizeGroup = 'ropa' | 'calzado' | 'unica';
export type CategorySizeGroup = Exclude<SizeGroup, 'unica'>;

/** Regla D9. Única implementación; backend y frontend la importan, nadie la duplica. */
export function isSizeAllowedForCategory(
  sizeGroup: SizeGroup,
  categoryGroup: CategorySizeGroup,
): boolean {
  return sizeGroup === 'unica' || sizeGroup === categoryGroup;
}

export interface CategoryDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sizeGroup: CategorySizeGroup;
  position: number;
  /**
   * Añadido en la revisión 3 (ya implementado en `packages/shared/src/catalog.ts`
   * y `apps/api/src/modules/catalog/catalog.mapper.ts`). Existe para que el
   * panel admin distinga categorías activas de ocultas. NO relaja el filtrado
   * público: `GET /api/v1/categories` sigue devolviendo solo `is_active = true`
   * (aquí siempre viene `true`); `GET /admin/categories` devuelve todas y usa
   * este campo para la columna Activa/Oculta.
   */
  isActive: boolean;
  productCount: number;   // solo productos publicados
}

export interface ColorDto {
  id: string;
  slug: string;
  name: string;
  hex: string;
  hexSecondary: string | null;
  position: number;
}

export interface SizeDto {
  id: string;
  code: string;
  label: string;
  sizeGroup: SizeGroup;
  position: number;
}

export interface ProductImageDto {
  id: string;
  url: string;        // absoluta, ej. http://localhost:3000/uploads/products/.../x.webp
  thumbUrl: string;
  alt: string;
  width: number;
  height: number;
  position: number;
  colorId: string | null;
}

export interface ProductVariantDto {
  id: string;
  size: SizeDto;
  color: ColorDto;
  sku: string | null;
  isSoldOut: boolean;   // bandera propia de la variante
  position: number;
}

export interface ProductListItemDto {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  priceCop: CopAmount;
  isSoldOut: boolean;   // EFECTIVO (ver regla de disponibilidad D1)
  category: Pick<CategoryDto, 'id' | 'slug' | 'name'>;
  primaryImage: ProductImageDto | null;
  colors: ColorDto[];   // colores distintos con al menos una variante
}

export interface ProductDetailDto extends Omit<ProductListItemDto, 'primaryImage'> {
  description: string | null;
  composition: string | null;
  careInstructions: string | null;
  images: ProductImageDto[];      // ordenadas por position asc
  variants: ProductVariantDto[];  // ordenadas por size.position, color.position
  sizes: SizeDto[];               // tallas distintas presentes en las variantes
  createdAt: string;              // ISO 8601
  updatedAt: string;
}

export interface StoreConfigDto {
  storeName: string;              // 'Ritualeé'
  currency: 'COP';
  whatsappPhone: string;          // solo dígitos con indicativo, ej. '573001234567'
  whatsappGreeting: string;       // 'Hola, quiero comprar los siguientes productos:'
}
```

### Endpoints públicos (sin auth)

#### `GET /api/v1/config`
- Respuesta `200`: `StoreConfigDto`.
- Se cachea en el front por sesión.

#### `GET /api/v1/categories`
- Respuesta `200`: `CategoryDto[]` (solo `is_active = true`, orden `position, name`). No paginado. Cada elemento trae `isActive: true` (el campo es para el panel admin — ver revisión 3 —, no cambia este filtrado). Implementado como `listCategories(pool, true)` → `findCategories(db, { onlyActive: true })` → `WHERE c.is_active` en el repositorio.

#### `GET /api/v1/products`
Query params (todos opcionales, validados con zod):

| Param | Tipo | Default | Notas |
|---|---|---|---|
| `category` | slug | — | 404 si el slug no existe |
| `q` | string 1..80 | — | `ILIKE '%q%'` sobre `name` |
| `sort` | `destacados` \| `recientes` \| `precio_asc` \| `precio_desc` \| `nombre` | `destacados` | `destacados` = `position ASC, created_at DESC` |
| `page` | int ≥ 1 | `1` | |
| `pageSize` | int 1..48 | `12` | |
| `soloDisponibles` | boolean | `false` | excluye los efectivamente agotados |

- Solo devuelve productos con `is_published = true` y categoría activa.
- Respuesta `200`: `Paginated<ProductListItemDto>`.
- `400 VALIDATION_ERROR` con params inválidos; `404 NOT_FOUND` si `category` no existe.

#### `GET /api/v1/products/:slug`
- `200`: `ProductDetailDto`.
- `404 NOT_FOUND` si no existe o no está publicado.

#### `POST /api/v1/cart/validate`

```ts
// packages/shared/src/catalog.ts
export interface CartValidateRequest {
  items: Array<{ productId: string; variantId: string; qty: number }>; // 1..50 ítems, qty 1..99
}

export interface CartValidatedItemDto {
  productId: string;
  variantId: string;
  exists: boolean;          // el producto y la variante siguen existiendo y publicados
  available: boolean;       // exists && regla de disponibilidad D1
  productName: string | null;
  productSlug: string | null;
  sizeLabel: string | null;
  colorName: string | null;
  currentPriceCop: CopAmount | null;
  imageUrl: string | null;
}

export interface CartValidateResponse {
  items: CartValidatedItemDto[];  // mismo orden que la petición
}
```

- `200` siempre que el body sea válido (los ítems inexistentes se reportan con `exists: false`, no con 404).
- `400 VALIDATION_ERROR` si el body no cumple el esquema.
- **No persiste absolutamente nada.**

### Endpoints de administración (auth requerida)

Todos bajo `/api/v1/admin`, protegidos por el middleware `requireAdmin` (lee la cookie `rt_admin`, verifica el JWT y carga el usuario). Sin sesión válida: `401 UNAUTHORIZED`.

```ts
// packages/shared/src/admin.ts
export interface AdminUserDto { id: string; email: string; displayName: string; }
export interface LoginRequest { email: string; password: string; }

export interface UpsertCategoryInput {
  name: string; slug?: string; description?: string | null;
  sizeGroup: CategorySizeGroup;          // obligatorio al crear
  position?: number; isActive?: boolean;
}
export interface UpsertColorInput {
  name: string; slug?: string; hex: string; hexSecondary?: string | null; position?: number;
}
export interface UpsertSizeInput {
  code: string; label: string;
  sizeGroup: SizeGroup;                  // obligatorio al crear
  position?: number;
}
// El detalle del 409 INCOMPATIBLE_SIZE_GROUP es `IncompatibleVariantDetail`, definido en api.ts.

export interface CreateProductInput {
  categoryId: string; name: string; slug?: string;
  shortDescription?: string | null; description?: string | null;
  composition?: string | null; careInstructions?: string | null;
  priceCop: number; isPublished?: boolean; isSoldOut?: boolean; position?: number;
}
export type UpdateProductInput = Partial<CreateProductInput>;

export interface CreateVariantInput {
  sizeId: string; colorId: string; sku?: string | null;
  isSoldOut?: boolean; position?: number;
}
export type UpdateVariantInput = Partial<Omit<CreateVariantInput, 'sizeId' | 'colorId'>> & {
  sizeId?: string; colorId?: string;
};

export interface SoldOutInput { isSoldOut: boolean; }
export interface UpdateImageInput { alt?: string; position?: number; colorId?: string | null; }
export interface ReorderImagesInput { imageIds: string[]; }  // orden final completo

// Vista de administración: incluye no publicados y banderas crudas
export interface AdminProductListItemDto extends Omit<ProductListItemDto, 'isSoldOut'> {
  isPublished: boolean;
  isSoldOut: boolean;          // bandera CRUDA del producto, no la efectiva
  effectiveSoldOut: boolean;   // la efectiva, para el semáforo de la tabla
  variantCount: number;
  imageCount: number;
  position: number;
  updatedAt: string;
}
export interface AdminProductDetailDto extends AdminProductListItemDto {
  shortDescription: string | null; description: string | null;
  composition: string | null; careInstructions: string | null;
  images: ProductImageDto[]; variants: ProductVariantDto[];
  categoryId: string; createdAt: string;
}
```

| Método | Ruta | Body | Respuesta | Errores |
|---|---|---|---|---|
| POST | `/admin/auth/login` | `LoginRequest` | `200 AdminUserDto` + `Set-Cookie: rt_admin` | `400`, `401 UNAUTHORIZED` (mensaje genérico «Credenciales inválidas»), `429 RATE_LIMITED` |
| POST | `/admin/auth/logout` | — | `204` + cookie borrada | — |
| GET | `/admin/auth/me` | — | `200 AdminUserDto` | `401` |
| GET | `/admin/categories` | — | `200 CategoryDto[]` (incluye inactivas) | `401` |
| POST | `/admin/categories` | `UpsertCategoryInput` | `201 CategoryDto` | `400`, `409 CONFLICT` (slug) |
| PATCH | `/admin/categories/:id` | `Partial<UpsertCategoryInput>` | `200 CategoryDto` | `400`, `404`, `409 CONFLICT` (slug), `409 INCOMPATIBLE_SIZE_GROUP` (cambiar `sizeGroup` con variantes incompatibles) |
| DELETE | `/admin/categories/:id` | — | `204` | `404`, `409 CATEGORY_NOT_EMPTY` |
| GET | `/admin/colors` | — | `200 ColorDto[]` | `401` |
| POST | `/admin/colors` | `UpsertColorInput` | `201 ColorDto` | `400`, `409` |
| PATCH | `/admin/colors/:id` | `Partial<UpsertColorInput>` | `200 ColorDto` | `404`, `409` |
| DELETE | `/admin/colors/:id` | — | `204` | `404`, `409 CONFLICT` si hay variantes usándolo |
| GET | `/admin/sizes` | query opcional `group` (`ropa`\|`calzado`\|`unica`) y `forCategory` (uuid de categoría; devuelve las de su grupo **más** las `unica`) | `200 SizeDto[]` ordenadas por `size_group`, `position` | `400`, `401`, `404` (categoría inexistente) |
| POST | `/admin/sizes` | `UpsertSizeInput` | `201 SizeDto` | `400`, `409` |
| PATCH | `/admin/sizes/:id` | `Partial<UpsertSizeInput>` | `200 SizeDto` | `404`, `409` |
| DELETE | `/admin/sizes/:id` | — | `204` | `404`, `409` si está en uso |
| GET | `/admin/products` | query: `q`, `categoryId`, `estado` (`todos`\|`publicados`\|`borradores`\|`agotados`), `page`, `pageSize` (def. 20, máx 100) | `200 Paginated<AdminProductListItemDto>` | `400`, `401` |
| POST | `/admin/products` | `CreateProductInput` | `201 AdminProductDetailDto` | `400`, `404` (categoría), `409` (slug) |
| GET | `/admin/products/:id` | — | `200 AdminProductDetailDto` | `404` |
| PATCH | `/admin/products/:id` | `UpdateProductInput` | `200 AdminProductDetailDto` | `400`, `404`, `409 CONFLICT` (slug), `409 INCOMPATIBLE_SIZE_GROUP` (cambio de `categoryId` con variantes incompatibles; `details: IncompatibleVariantDetail[]`) |
| DELETE | `/admin/products/:id` | — | `204` (borra variantes, imágenes y archivos en disco) | `404` |
| PATCH | `/admin/products/:id/sold-out` | `SoldOutInput` | `200 AdminProductDetailDto` | `404` |
| POST | `/admin/products/:id/variants` | `CreateVariantInput` | `201 ProductVariantDto` | `400`, `404`, `409 CONFLICT` (combinación duplicada), `409 INCOMPATIBLE_SIZE_GROUP` (talla de otro grupo) |
| PATCH | `/admin/variants/:variantId` | `UpdateVariantInput` | `200 ProductVariantDto` | `400`, `404`, `409 CONFLICT`, `409 INCOMPATIBLE_SIZE_GROUP` |
| PATCH | `/admin/variants/:variantId/sold-out` | `SoldOutInput` | `200 ProductVariantDto` | `404` |
| DELETE | `/admin/variants/:variantId` | — | `204` | `404` |
| POST | `/admin/products/:id/images` | `multipart/form-data`, campo `files` (1..8 archivos) | `201 ProductImageDto[]` | `400`, `404`, `413`, `415` |
| PATCH | `/admin/images/:imageId` | `UpdateImageInput` | `200 ProductImageDto` | `400`, `404` |
| PUT | `/admin/products/:id/images/order` | `ReorderImagesInput` | `200 ProductImageDto[]` | `400` (ids que no pertenecen al producto), `404` |
| DELETE | `/admin/images/:imageId` | — | `204` (borra también los archivos) | `404` |

**Reglas de escritura transversales:**
- `slug` se autogenera desde `name` si no viene (normaliza tildes, minúsculas, guiones). Si colisiona, la API devuelve `409`, **no** añade sufijos silenciosos.
- `PATCH` solo aplica los campos presentes en el body (distinguir `undefined` de `null`).
- Toda escritura que relacione talla ↔ producto valida la regla D9 con `isSizeAllowedForCategory()` importada de `@ritualee/shared`. Nadie reimplementa esa condición.
- Toda escritura devuelve el recurso completo actualizado.
- La subida acepta `image/jpeg`, `image/png`, `image/webp`; máximo 8 MB por archivo. Se generan dos derivados WebP: original redimensionado a máx. 2000 px de lado mayor (q82) y `thumb` de 600 px (q80). Se descarta el archivo subido original.

---

## Especificación del constructor del mensaje de WhatsApp

Todo vive en `packages/shared/src/whatsapp.ts` y `packages/shared/src/money.ts` como **funciones puras sin acceso al DOM**, para poder testearlas en Node con vitest.

### `formatCop`

```ts
// packages/shared/src/money.ts
export function formatCop(value: number): string {
  const negative = value < 0;
  const n = Math.round(Math.abs(value));
  const grouped = n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}$${grouped}`;
}
```

Ejemplos exactos que deben pasar en test: `formatCop(0) === '$0'`, `formatCop(89000) === '$89.000'`, `formatCop(189000) === '$189.000'`, `formatCop(1250000) === '$1.250.000'`, `formatCop(1000) === '$1.000'`.

### Tipos del builder

```ts
// packages/shared/src/whatsapp.ts
export interface WhatsAppLineItem {
  productName: string;
  sizeLabel: string | null;
  colorName: string | null;
  qty: number;             // entero >= 1
  unitPriceCop: number;    // entero >= 0
}

export interface BuildMessageOptions {
  greeting?: string;   // default DEFAULT_GREETING
  signature?: string | null; // default DEFAULT_SIGNATURE; null => sin firma
  compact?: boolean;   // default false
}

export const DEFAULT_GREETING = 'Hola, quiero comprar los siguientes productos:';
export const DEFAULT_SIGNATURE = 'Pedido armado desde la tienda en línea de Ritualeé.';
export const MAX_URL_LENGTH = 1900;

export function buildWhatsAppMessage(items: WhatsAppLineItem[], options?: BuildMessageOptions): string;
export function normalizeWhatsAppPhone(raw: string): string;   // solo dígitos; lanza si inválido
export function buildWhatsAppUrl(phone: string, message: string): string;
export function buildWhatsAppCheckoutUrl(
  phone: string,
  items: WhatsAppLineItem[],
  options?: BuildMessageOptions,
): { url: string; message: string; truncated: boolean; mode: 'full' | 'compact' | 'truncated' };
```

### Formato exacto — modo `full`

Separador de línea: `\n` (LF). Sin espacios finales en ninguna línea.

```
<greeting>
<línea en blanco>
1. <productName>
   - Talla: <sizeLabel> | Color: <colorName>
   - Cantidad: <qty> x <formatCop(unit)> = <formatCop(qty*unit)>
<línea en blanco>
2. <productName>
   ...
<línea en blanco>
Total: <formatCop(suma de subtotales)>
<línea en blanco>
<signature>
```

Reglas de detalle:

1. La sublínea usa exactamente **tres espacios + `- `** de prefijo.
2. Si `sizeLabel` es `null`, esa línea queda `   - Color: <colorName>`. Si `colorName` es `null`, `   - Talla: <sizeLabel>`. Si ambos son `null`, la línea se omite por completo.
3. El separador entre talla y color es ` | ` (espacio, barra vertical, espacio).
4. Los ítems van numerados `1.`, `2.`, … en el orden del array recibido (que es el orden del carrito).
5. Entre ítems hay exactamente una línea en blanco.
6. `Total` suma `qty * unitPriceCop` de todos los ítems.
7. Si `signature` es `null` o cadena vacía, el mensaje termina en la línea del total (sin línea en blanco final).
8. `buildWhatsAppMessage([])` lanza `Error('El carrito está vacío')`. La UI nunca debe llamarlo con carrito vacío (el CTA está deshabilitado).

**Ejemplo canónico** (test de snapshot obligatorio):

```
Hola, quiero comprar los siguientes productos:

1. Bata Satín Aurora
   - Talla: M | Color: Rosa palo
   - Cantidad: 2 x $189.000 = $378.000

2. Pantuflas Nube
   - Talla: Única | Color: Marfil
   - Cantidad: 1 x $89.000 = $89.000

Total: $467.000

Pedido armado desde la tienda en línea de Ritualeé.
```

### Formato exacto — modo `compact`

Un ítem por línea, sin línea en blanco entre ítems:

```
<greeting>

1. <productName> — <sizeLabel>/<colorName> — x<qty> — <formatCop(subtotal)>
2. ...

Total: <formatCop(total)>
```

Si falta talla o color, se usa solo el que exista; si faltan ambos, se omite ese segmento y su ` — `. El guion largo es `—` (U+2014). En modo compacto no se incluye la firma.

### URL

```ts
export function buildWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${normalizeWhatsAppPhone(phone)}?text=${encodeURIComponent(message)}`;
}
```

Reglas no negociables:

- **`encodeURIComponent`, jamás `URLSearchParams` ni `qs`.** `URLSearchParams` codifica el espacio como `+`, y WhatsApp lo muestra literalmente como `+` en el chat. Con `encodeURIComponent` el espacio queda `%20`, correcto.
- Los saltos de línea `\n` quedan como `%0A`, que WhatsApp renderiza como salto de línea real. No usar `\r\n`.
- `normalizeWhatsAppPhone`: elimina todo carácter no numérico (espacios, `+`, `-`, paréntesis) y quita ceros a la izquierda. Debe cumplir `/^[1-9]\d{7,14}$/`; si no, lanza `Error('Número de WhatsApp inválido')`. Ejemplo: `'+57 300 123 4567'` → `'573001234567'`.
- Se usa el dominio `wa.me` (no `api.whatsapp.com`): es el canal oficial y resuelve solo el destino según dispositivo.

### Control de longitud — `buildWhatsAppCheckoutUrl`

Algunos navegadores Android truncan intents largos y ciertos clientes recortan la query. Algoritmo determinista:

1. Construir en modo `full`. Si `url.length <= MAX_URL_LENGTH` → `mode: 'full'`, `truncated: false`.
2. Si no, construir en modo `compact`. Si cabe → `mode: 'compact'`, `truncated: false`.
3. Si sigue sin caber, en modo `compact` ir quitando ítems desde el final, uno a uno, hasta que la URL con la coletilla quepa. La coletilla se añade **antes** de la línea `Total` (el total siempre refleja el carrito **completo**, no el truncado):

   ```
   (+<N> producto(s) más, te paso el detalle por aquí)
   ```

   Resultado: `mode: 'truncated'`, `truncated: true`. Debe quedar siempre al menos 1 ítem; si ni con uno cabe, se devuelve igual (caso imposible con los límites de longitud de nombre de la BD).

### Comportamiento en móvil vs escritorio

El CTA **es un elemento `<a>` real**, no un `<button>` con `window.open`:

```html
<a :href="checkout.url" target="_blank" rel="noopener noreferrer" class="btn-whatsapp">Pedir por WhatsApp</a>
```

Justificación: `window.open()` disparado tras un `await` (por ejemplo, después de revalidar el carrito) pierde el «user gesture» y lo bloquean Safari iOS y Chrome. Un ancla con `href` precomputado no tiene ese problema, es accesible por teclado, permite «abrir en pestaña nueva» y funciona con JS parcialmente degradado.

- **Móvil (Android/iOS):** `wa.me` redirige al esquema de la app instalada. Si no está instalada, cae en la página de descarga de WhatsApp. No hacemos detección de user-agent.
- **Escritorio:** `wa.me` abre `web.whatsapp.com` con el borrador cargado (requiere sesión iniciada) o lanza la app de escritorio si el sistema tiene registrado el protocolo. Como no podemos detectar el resultado, bajo el botón se muestra siempre un bloque de ayuda: *«¿No se abrió WhatsApp?»* con (a) un botón **Copiar mensaje** (`navigator.clipboard.writeText`, con fallback a `document.execCommand('copy')` sobre un `<textarea>` oculto) y (b) el número visible en formato legible.
- El `@click` del ancla **no** hace `preventDefault`; solo registra que el usuario completó el flujo (para futura analítica) y, si el carrito quedó vacío o con ítems no disponibles, el ancla se renderiza como `<button disabled>` en lugar de `<a>`.
- Antes de habilitar el CTA, el carrito debe estar revalidado (D2). Si hay ítems no disponibles, el CTA está deshabilitado con el mensaje «Quita los productos agotados para continuar». Si hay cambios de precio, se muestra un aviso y el CTA se habilita con los precios nuevos.

---

## Tareas — Backend

> Ejecuta **backend-coder**. No tocar `apps/web/**` ni `packages/shared/src/{money,whatsapp}.ts`.

### BE-1 — Andamiaje del monorepo
**Archivos:** `package.json`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc`, `.editorconfig`, `.gitignore`, `README.md`.
- npm workspaces: `apps/*`, `packages/*`. Node ≥ 22, `"type": "module"`, `"private": true`.
- `tsconfig.base.json`: `strict: true`, `target ES2023`, `module NodeNext`, `moduleResolution NodeNext`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noEmitOnError`.
- ESLint 9 flat config con `typescript-eslint` + `eslint-plugin-vue` (aplicable a `apps/web`), Prettier como formateador.
- `.gitignore`: `node_modules`, `dist`, `.env`, `apps/api/uploads/`, `coverage`.
- Scripts raíz: `dev`, `dev:api`, `dev:web`, `build`, `typecheck`, `lint`, `test`, `db:up`, `db:migrate`, `db:seed`, `db:reset`.
- **Aceptación:** `npm install` en la raíz instala los tres workspaces sin errores; `npm run lint` corre (aunque no haya archivos aún) y `npm run typecheck` sale en 0.

### BE-2 — Paquete `@ritualee/shared` con el contrato
**Archivos:** `packages/shared/package.json`, `packages/shared/tsconfig.json`, `packages/shared/src/{index,api,catalog,admin}.ts`.
- `package.json`: `"name": "@ritualee/shared"`, `"type": "module"`, `"main": "./dist/index.js"`, `"types": "./dist/index.d.ts"`, `"exports": { ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" } }`, script `build: tsc -p tsconfig.json`.
- `index.ts` reexporta: `./api.js`, `./catalog.js`, `./admin.js`, `./money.js`, `./whatsapp.js`. **Crear `money.ts` y `whatsapp.ts` como stubs vacíos con un `export {}`** para que compile; frontend-coder los implementa en FE-8.
- Transcribir **literalmente** los tipos de la sección «Contrato de API» de este plan. Cero desviaciones de nombres. Incluye `SizeGroup`, `CategorySizeGroup`, la función `isSizeAllowedForCategory()`, `ValidationDetail` e `IncompatibleVariantDetail` (D9).
- `isSizeAllowedForCategory` es la **única** implementación de la regla D9 en todo el repo; lleva un test unitario propio con la tabla de verdad completa (3 grupos de talla × 2 grupos de categoría = 6 casos).
- **Aceptación:** `npm run build -w @ritualee/shared` genera `dist/index.d.ts` con todos los tipos exportados; importar `import type { ProductDetailDto } from '@ritualee/shared'` desde `apps/api` y desde `apps/web` compila; los 6 casos de `isSizeAllowedForCategory` pasan.

### BE-3 — Docker Compose + configuración de entorno
**Archivos:** `docker-compose.yml`, `.env.example`, `apps/api/src/config/env.ts`.
- Servicio `db`: imagen `postgres:16-alpine`, `container_name: ritualee-db`, volumen nombrado `ritualee_pgdata`, `healthcheck` con `pg_isready -U $POSTGRES_USER`, puerto `${POSTGRES_PORT:-5432}:5432`, `restart: unless-stopped`, credenciales desde `.env`.
- `.env.example` documentado: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `DATABASE_URL`, `API_PORT=3000`, `NODE_ENV`, `JWT_SECRET`, `COOKIE_SECURE`, `CORS_ORIGIN=http://localhost:5173`, `PUBLIC_BASE_URL=http://localhost:3000`, `UPLOAD_DIR=./uploads`, `MAX_UPLOAD_MB=8`, `WHATSAPP_PHONE=573001234567`, `STORE_NAME=Ritualeé`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
- `env.ts` valida **todas** las variables con zod al arrancar y falla rápido con un mensaje claro si falta alguna. `JWT_SECRET` mínimo 32 caracteres. `WHATSAPP_PHONE` debe cumplir `/^[1-9]\d{7,14}$/` y, **si `NODE_ENV === 'production'`**, no puede ser el placeholder `573001234567`: el proceso aborta con «WHATSAPP_PHONE sigue siendo el número de ejemplo; configúralo antes de desplegar» (confirmado por el usuario, Q1).
- **Aceptación:** `docker compose up -d` deja el contenedor `healthy`; arrancar la API sin `.env` falla con un error legible que lista las variables faltantes; arrancar con `NODE_ENV=production` y el teléfono de ejemplo aborta con el mensaje anterior; en `development` arranca sin problema.

### BE-4 — Runner de migraciones + esquema inicial
**Archivos:** `apps/api/src/db/pool.ts`, `apps/api/src/db/migrate.ts`, `apps/api/db/migrations/001_init.sql`.
- `pool.ts`: `pg.Pool` desde `DATABASE_URL`, `max: 10`, cierre limpio en `SIGTERM`/`SIGINT`.
- `migrate.ts`: crea `schema_migrations` si no existe, lee `db/migrations/*.sql` ordenados por nombre, aplica los pendientes **cada uno dentro de su propia transacción** y registra la versión. Idempotente. Ejecutable con `npm run db:migrate`.
- `001_init.sql`: extensión `pg_trgm`, función y triggers `set_updated_at`, y las 7 tablas del «Modelo de datos» (`categories`, `sizes`, `colors`, `products`, `product_variants`, `product_images`, `admin_users`; `schema_migrations` la crea el runner) con **todos** los tipos, `CHECK`, FKs, acciones `ON DELETE` e índices tal como están especificados. Incluye `categories.size_group`, `sizes.size_group` y la función `assert_variant_size_group()` con sus **tres** constraint triggers, copiados literalmente de la sección «Invariante de grupo de talla».
- **Aceptación:** contra una BD vacía, `npm run db:migrate` crea todo; ejecutarlo dos veces seguidas no falla ni duplica; `\d+ products` muestra los índices `idx_products_published` e `idx_products_name_trgm`; un `INSERT` manual de una variante con talla `37` en un producto de categoría `pijamas` es rechazado con `SQLSTATE 23514`, y el mismo `INSERT` con talla `U` se acepta.

### BE-5 — Seed
**Archivos:** `apps/api/src/db/seed.ts`.
- Inserta con `ON CONFLICT DO NOTHING`: **11 tallas** (tabla de semilla de `sizes`, con su `size_group`), **5 colores** y **4 categorías** (Q2 resuelta) con su `size_group`:

  | `slug` | `name` | `size_group` | `position` |
  |---|---|---|---|
  | `pijamas` | Pijamas | `ropa` | 0 |
  | `batas` | Batas/Robes | `ropa` | 1 |
  | `pantuflas` | Pantuflas | `calzado` | 2 |
  | `sets-de-descanso` | Sets de descanso | `ropa` | 3 |

  **No sembrar «accesorios»** (eliminada por el usuario en la revisión 2). Más el usuario admin desde `ADMIN_EMAIL`/`ADMIN_PASSWORD` (hash bcryptjs, cost 12).
- Flag `--demo` opcional: 6 productos de ejemplo con variantes, sin imágenes. Deben cubrir los tres grupos de talla: al menos una pijama con `S/M/L`, unas pantuflas con `37/38/39` y un set de descanso con talla `U`.
- Nunca imprime la contraseña en el log.
- **Aceptación:** `npm run db:seed` sobre BD migrada crea las filas; correrlo dos veces no duplica; `SELECT count(*) FROM sizes` = 11, `FROM categories` = 4; `SELECT count(*) FROM categories WHERE slug = 'accesorios'` = 0; el seed `--demo` se aplica sin disparar el trigger de grupo de talla.

### BE-6 — Bootstrap de la API
**Archivos:** `apps/api/src/index.ts`, `app.ts`, `http/error-handler.ts`, `http/not-found.ts`, `http/rate-limit.ts`, `lib/errors.ts`, `lib/logger.ts`, `lib/slug.ts`.
- Express 5 con `helmet`, `cors` (`origin: CORS_ORIGIN`, `credentials: true`), `cookie-parser`, `express.json({ limit: '1mb' })`, servido estático de `UPLOAD_DIR` en `/uploads` con `Cache-Control: public, max-age=31536000, immutable`.
- `lib/errors.ts`: clase `AppError` con `code: ApiErrorCode`, `status`, `message`, `details?`, y helpers (`notFound()`, `conflict()`, `unauthorized()`, `validation()`).
- Error handler central: convierte `AppError` y `ZodError` al envelope `ApiErrorBody`; cualquier otro error → `500 INTERNAL_ERROR` con mensaje genérico y log del stack real. **Nunca** filtra SQL ni stack al cliente.
- Traducción de errores de Postgres, en un único mapa: `23505` → `409 CONFLICT`, `23503` → `409 CATEGORY_NOT_EMPTY` o `404` según la restricción, `23514` proveniente de `assert_variant_size_group` → `409 INCOMPATIBLE_SIZE_GROUP` (mensaje genérico: el detalle rico lo produce la validación del servicio, no el trigger).
- `lib/slug.ts`: `slugify(text)` que quita tildes (NFD + strip de diacríticos), pasa a minúsculas y une con guiones.
- `GET /health` → `{ status: 'ok', db: 'up' | 'down' }` (hace `SELECT 1`).
- **Aceptación:** `npm run dev -w @ritualee/api` levanta en `API_PORT`; `GET /health` responde 200 con `db: 'up'`; una ruta inexistente devuelve el envelope con `NOT_FOUND`.

### BE-7 — Capa de datos del catálogo
**Archivos:** `apps/api/src/modules/catalog/catalog.repository.ts`, `catalog.mapper.ts`, `catalog.service.ts`.
- Repositorio con SQL parametrizado: `findCategories`, `findProducts(filters)` (con `COUNT(*) OVER ()` para el total en una sola consulta), `findProductBySlug`, `findVariantsByProductIds`, `findImagesByProductIds`.
- **Prohibido N+1:** el listado resuelve imagen principal y colores con `LATERAL` / agregación, no con una consulta por producto.
- `catalog.mapper.ts`: filas snake_case → DTOs camelCase, incluida la construcción de `url`/`thumbUrl` absolutas con `PUBLIC_BASE_URL`, y el cálculo del `isSoldOut` **efectivo** según D1 en una única función `computeEffectiveSoldOut()` reutilizada por catálogo, carrito y admin.
- **Aceptación:** test de integración que inserta 25 productos y verifica que `findProducts` con `pageSize: 12` ejecuta ≤ 3 consultas y devuelve `total: 25`.

### BE-8 — Endpoints públicos de catálogo
**Archivos:** `apps/api/src/modules/catalog/catalog.routes.ts`, `catalog.controller.ts`, `catalog.schemas.ts`, `apps/api/src/modules/config/config.routes.ts`.
- `GET /api/v1/config`, `GET /api/v1/categories`, `GET /api/v1/products`, `GET /api/v1/products/:slug` exactamente como el contrato.
- Validación de query con zod (`catalog.schemas.ts`), con coerción de `page`/`pageSize` y defaults.
- **Aceptación:** tests de integración cubren: filtro por categoría, búsqueda `q`, los 5 `sort`, paginación en el borde (`page` fuera de rango → `items: []`), `soloDisponibles`, 404 de slug inexistente, y que un producto con `is_published = false` no aparece ni en el listado ni en el detalle.

### BE-9 — Revalidación de carrito
**Archivos:** `apps/api/src/modules/cart/cart.routes.ts`, `cart.controller.ts`, `cart.service.ts`, `cart.schemas.ts`.
- `POST /api/v1/cart/validate` según contrato. Resuelve todos los ítems en **una sola** consulta con `WHERE variant_id = ANY($1)`.
- Devuelve los ítems en el mismo orden recibido, rellenando `exists: false` para los que no encuentre.
- **Aceptación:** test que envía 3 ítems (uno válido, uno con variante borrada, uno de producto despublicado) y verifica `exists`/`available` y que el precio devuelto es el actual de la BD. Test que confirma que ninguna tabla cambió tras la llamada.

### BE-10 — Autenticación de administrador
**Archivos:** `apps/api/src/modules/auth/auth.routes.ts`, `auth.controller.ts`, `auth.service.ts`, `auth.repository.ts`, `apps/api/src/http/require-admin.ts`.
- `login` / `logout` / `me` según contrato. bcryptjs cost 12; JWT HS256 con `jose`, `exp` 8 h, claims `sub`, `email`.
- Cookie `rt_admin`: `httpOnly`, `sameSite: 'strict'`, `secure: COOKIE_SECURE`, `path: '/api/v1/admin'`, `maxAge` 8 h.
- Credenciales inválidas y usuario inexistente devuelven **el mismo** 401 con el mismo mensaje y tiempo comparable (comparar hash siempre, incluso si el usuario no existe).
- Rate limit 10/15 min por IP solo en `login`.
- Actualiza `last_login_at` en login exitoso.
- **Aceptación:** tests que verifican: login correcto devuelve `AdminUserDto` y `Set-Cookie` con `HttpOnly`; contraseña incorrecta → 401 `UNAUTHORIZED`; `GET /admin/auth/me` sin cookie → 401; con cookie válida → 200; tras `logout` → 401; token expirado → 401.

### BE-11 — CRUD de categorías (admin)
**Archivos:** `apps/api/src/modules/admin/categories/*.ts`.
- Endpoints según contrato, todos tras `requireAdmin`. `sizeGroup` es obligatorio al crear y solo admite `'ropa' | 'calzado'`.
- `DELETE` con productos asociados → `409 CATEGORY_NOT_EMPTY` (aprovechar el `ON DELETE RESTRICT`, capturando el error `23503` de Postgres y traduciéndolo).
- **Cambiar `sizeGroup`** de una categoría con productos cuyas variantes usen tallas de otro grupo → `409 INCOMPATIBLE_SIZE_GROUP`, con `details: IncompatibleVariantDetail[]` (una consulta previa que lista las variantes conflictivas de todos los productos de la categoría).
- **Aceptación:** test que crea categoría, crea producto en ella, intenta borrarla → 409; borra el producto y luego sí borra la categoría → 204. Slug duplicado → 409. Crear categoría sin `sizeGroup` o con `sizeGroup: 'unica'` → 400 `VALIDATION_ERROR`. Cambiar el `sizeGroup` de `pantuflas` a `ropa` teniendo un producto con talla `38` → 409 con la variante listada en `details`; hacerlo cuando todos sus productos usan solo talla `U` → 200.

### BE-12 — CRUD de productos (admin) + switch de agotado
**Archivos:** `apps/api/src/modules/admin/products/*.ts`.
- Endpoints según contrato, incluida la lista con filtro `estado` y `PATCH /:id/sold-out`.
- `DELETE` de producto borra en cascada variantes e imágenes en BD **y** los archivos del disco (best-effort: si falla el borrado del archivo, se loguea y la transacción de BD igual se confirma).
- **Cambio de categoría (D9):** si `UpdateProductInput.categoryId` apunta a una categoría de otro `size_group`, comprobar **antes** de escribir qué variantes del producto tienen tallas con `size_group` distinto de `'unica'` e incompatible con el destino. Si hay al menos una → `409 INCOMPATIBLE_SIZE_GROUP` con `details: IncompatibleVariantDetail[]` y mensaje «Este producto tiene N variantes con tallas que no aplican a la categoría destino. Elimínalas para poder moverlo.». Si todas sus variantes son de talla `'unica'` (o no tiene variantes), el cambio procede normalmente.
- **Aceptación:** test del ciclo completo crear → leer → actualizar parcial → marcar agotado → borrar. Verifica que `PATCH` con `{ "name": "X" }` no pone en null el resto de campos y que `effectiveSoldOut` es `true` cuando todas las variantes están agotadas aunque `isSoldOut` del producto sea `false`. Test de D9: mover un producto de `pantuflas` (variantes 37, 38) a `pijamas` → 409 con las 2 variantes en `details` y **el producto sigue en su categoría original**; borrar esas variantes y reintentar → 200; mover un producto de talla `U` entre ambas categorías → 200 siempre.

### BE-13 — CRUD de variantes (admin)
**Archivos:** `apps/api/src/modules/admin/variants/*.ts`.
- Endpoints según contrato, incluido `PATCH /:variantId/sold-out`.
- Combinación `(product_id, size_id, color_id)` duplicada → `409 CONFLICT` con mensaje «Ya existe una variante con esa talla y color» (traducir el error `23505`).
- **Validación D9 en crear y actualizar:** cargar el `size_group` de la talla y el de la categoría del producto y aplicar `isSizeAllowedForCategory()`. Si no pasa → `409 INCOMPATIBLE_SIZE_GROUP` con mensaje «La talla “37” no aplica a productos de la categoría “Pijamas”.» (interpolando talla y categoría reales).
- **Aceptación:** test que crea dos variantes distintas (ok), intenta duplicar una (409), la marca agotada y comprueba que el producto en el catálogo público sigue apareciendo mientras quede otra variante disponible. Test de D9: crear variante con talla `37` en un producto de `pijamas` → 409 `INCOMPATIBLE_SIZE_GROUP`; con talla `M` → 201; con talla `U` → 201; en un producto de `pantuflas`, talla `38` → 201 y talla `M` → 409.

### BE-14 — CRUD de colores y tallas (admin)
**Archivos:** `apps/api/src/modules/admin/colors/*.ts`, `apps/api/src/modules/admin/sizes/*.ts`.
- Endpoints según contrato. Borrado en uso → `409 CONFLICT` («Hay productos usando este color/talla»).
- Validación de `hex` con la misma regex del `CHECK` de la BD.
- **Tallas con grupo (D9):** `UpsertSizeInput.sizeGroup` obligatorio al crear, validado contra `'ropa' | 'calzado' | 'unica'`. `GET /admin/sizes` acepta los filtros `group` y `forCategory` descritos en el contrato; `forCategory` resuelve el grupo de la categoría y devuelve `WHERE size_group IN (<grupo>, 'unica')` ordenado por `size_group, position, code`. Cambiar el `sizeGroup` de una talla ya usada por variantes → `409 INCOMPATIBLE_SIZE_GROUP` si dejaría alguna variante inconsistente.
- **Aceptación:** test de creación con hex inválido → 400 `VALIDATION_ERROR`; borrado de color usado por una variante → 409; `GET /admin/sizes?forCategory=<id de pantuflas>` devuelve las 6 de calzado + `U` y **ninguna** de ropa; `GET /admin/sizes?forCategory=<id de pijamas>` devuelve las 4 de ropa + `U`; crear talla sin `sizeGroup` → 400.

### BE-15 — Subida y gestión de imágenes
**Archivos:** `apps/api/src/modules/admin/images/*.ts`, `apps/api/src/lib/image-processor.ts`.
- `multer` con `memoryStorage`, límite `MAX_UPLOAD_MB` y máximo 8 archivos; filtro de mimetype real (validar la firma del archivo, no solo el header declarado).
- `image-processor.ts` con `sharp`: original → WebP, lado mayor máx. 2000 px, `q82`; thumb → WebP 600 px, `q80`. Devuelve `{ storageKey, thumbKey, width, height }`. Escribe en `UPLOAD_DIR/products/<productId>/`.
- `position` de las imágenes nuevas = `max(position) + 1` del producto.
- `PUT .../images/order` valida que el array contenga **exactamente** los ids de las imágenes del producto (mismo conjunto, sin faltantes ni extras); si no, `400`.
- `DELETE` borra fila y ambos archivos.
- Errores: archivo > límite → `413 PAYLOAD_TOO_LARGE`; mimetype no permitido → `415 UNSUPPORTED_MEDIA_TYPE`.
- **Aceptación:** test que sube un PNG de prueba y verifica que se crean dos `.webp` en disco, que la respuesta trae URLs absolutas accesibles por `GET /uploads/...` con 200, que subir un `.txt` renombrado a `.png` da 415, y que reordenar con un id ajeno da 400.

### BE-16 — Infraestructura de pruebas de la API
**Archivos:** `apps/api/vitest.config.ts`, `apps/api/test/setup.ts`, `apps/api/test/factories.ts`, `apps/api/test/helpers/auth.ts`.
- vitest + supertest contra una base de datos real (`ritualee_test`, definida por `DATABASE_URL_TEST`). El setup migra una vez y **trunca todas las tablas entre tests** (`TRUNCATE ... RESTART IDENTITY CASCADE`), reinsertando el seed base.
- Factories tipadas: `makeCategory` (con `sizeGroup`, default `'ropa'`), `makeColor`, `makeSize` (con `sizeGroup`), `makeProduct`, `makeVariant`, `loginAsAdmin` (devuelve el agente de supertest con cookie). Helper `makeShoeCategory()` que devuelve una categoría `calzado` lista para los tests de D9.
- **Aceptación:** `npm test -w @ritualee/api` corre en verde con la BD de Docker arriba; los tests no dependen del orden de ejecución.

### BE-17 — Documentación de arranque
**Archivos:** `README.md` (sección Backend).
- Pasos exactos: copiar `.env.example` a `.env`, `docker compose up -d`, `npm run db:migrate`, `npm run db:seed`, `npm run dev`. Tabla de variables de entorno. Cómo cambiar el número de WhatsApp (Q1).
- **Aceptación:** una persona sin contexto levanta el backend siguiendo solo el README.

### BE-18 — PROPUESTA, NO APROBADA — Cuarto constraint trigger sobre `sizes` (hallazgo D9 de la revisión 3)

> **No ejecutar sin aprobación explícita del usuario.** Esta tarea no forma parte del alcance aprobado; se registra aquí para que el usuario decida si la quiere en esta entrega o acepta el límite conocido descrito en D9.

**Contexto:** los tres constraint triggers de D9 (`trg_variant_size_group`, `trg_product_category_size_group`, `trg_category_size_group`) no cubren `UPDATE sizes SET size_group = ...`. Hoy esa invariante solo se protege en la capa de servicio (`findConflictsIfSizeGroupChanges`, BE-14); una escritura SQL directa a `sizes` puede dejar variantes inconsistentes sin que la base de datos lo impida.

**Archivos (si se aprueba):** nueva migración `apps/api/db/migrations/002_size_group_sizes_trigger.sql`.

- Ampliar `assert_variant_size_group()` con una rama adicional en el `WHERE ... OR (...)` para `TG_TABLE_NAME = 'sizes'`, uniendo por `s.id = NEW.id` (en vez de por variante, producto o categoría):
  ```sql
  (TG_TABLE_NAME = 'sizes' AND s.id = NEW.id)
  ```
- Añadir el trigger:
  ```sql
  CREATE CONSTRAINT TRIGGER trg_size_group_change
    AFTER UPDATE OF size_group ON sizes
    DEFERRABLE INITIALLY IMMEDIATE
    FOR EACH ROW EXECUTE FUNCTION assert_variant_size_group();
  ```
- **Aceptación (si se aprueba):** test de integración que ejecuta `UPDATE sizes SET size_group = 'calzado' WHERE code = 'M'` **por SQL directo, saltándose el servicio**, cuando existe una variante de una categoría `ropa` (p. ej. Pijamas) con esa talla, y verifica que Postgres lo rechaza con `SQLSTATE 23514` → `409 INCOMPATIBLE_SIZE_GROUP` en el error handler. Test complementario: el mismo `UPDATE` sin variantes afectadas por el cambio debe seguir funcionando sin error.

---

## Tareas — Frontend

> Ejecuta **frontend-coder**. No tocar `apps/api/**`, `docker-compose.yml` ni migraciones. Requiere BE-2 construido (`npm run build -w @ritualee/shared`).

### FE-1 — Andamiaje de la app Vue
**Archivos:** `apps/web/package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/App.vue`, `src/router/index.ts`, `.env.example` de web.
- Vue 3.5 + **Vite 5** (`^5.4.21`; no Vite 6 — deuda técnica reversible, ver «Cambios de la revisión 3») + TypeScript, Vue Router 4, Pinia 2. Dependencia `@ritualee/shared` por `workspace:*`.
- `vite.config.ts`: alias `@` → `src`, proxy de `/api` y `/uploads` a `http://localhost:3000` en dev (así no hay CORS ni URLs absolutas en desarrollo).
- Variables: `VITE_API_BASE_URL` (default `/api/v1`), `VITE_WHATSAPP_PHONE` (fallback de Q1).
- Rutas registradas (lazy con `import()`): `/`, `/catalogo`, `/producto/:slug`, `/carrito`, `/admin/login`, `/admin` (redirige a `/admin/productos`), `/admin/productos`, `/admin/productos/nuevo`, `/admin/productos/:id`, `/admin/categorias`, `/admin/colores-y-tallas`, `/:pathMatch(.*)*` → `NotFoundView`.
- `scrollBehavior` que vuelve arriba al navegar.
- **Aceptación:** `npm run dev -w @ritualee/web` sirve en 5173; `npm run build` y `npm run typecheck` (vue-tsc) salen en 0; navegar a cada ruta no lanza errores en consola.

### FE-2 — Sistema de diseño de marca
**Archivos:** `src/assets/styles/tokens.css`, `base.css`, `typography.css`, `apps/web/public/fonts/*.woff2`, `src/components/layout/{AppHeader,AppFooter,AppContainer}.vue`.
- Tokens CSS **exactamente** con los hex de `docs/brand/identidad-ritualee.md`: `--rt-rose-100 #efd3e0`, `--rt-rose-200 #dfb1be`, `--rt-rose-400 #d18498`, `--rt-wine-600 #a25066`, `--rt-white #ffffff`, `--rt-black #000000`, `--rt-gold #c9a227`. Tokens semánticos derivados: `--rt-color-text` (#1a1a1a), `--rt-color-text-muted`, `--rt-color-primary` (wine), `--rt-color-primary-hover` (oscurecido, `#8a4256`), `--rt-surface-soft` (rose-100), `--rt-border` (rose-200).
- Escala de espaciado generosa (`--rt-space-1..10`, base 4 px, secciones con 64–96 px), radios (`--rt-radius-sm/md/pill`), sombras muy suaves.
- Fuentes **self-hosted** en `public/fonts/`: **Bodoni Moda** (display, pesos 400/500) y **Questrial** (400), formato `woff2`, `@font-face` con `font-display: swap` y `unicode-range` latin + latin-ext (la marca es «Ritualeé», la `é` es obligatoria). Ambas con licencia SIL OFL. **Cero llamadas a Google Fonts u otro CDN.**
- Reglas de uso codificadas: `--rt-font-display` solo en `h1..h3`, nombres de producto y el wordmark; `--rt-font-body` en todo lo demás, **incluidos los precios**.
- Comentario obligatorio en `tokens.css`: `/* --rt-rose-400 NO se usa para texto ni iconos informativos: 2.8:1 sobre blanco, no cumple WCAG AA */`.
- Header: wordmark, navegación por categorías, icono de carrito con contador. Footer sobrio con «MADE IN COLOMBIA».
- **Aceptación:** ningún archivo `.vue` o `.css` usa `#d18498` (ni su token) como `color` de texto — verificable con `grep`. Las fuentes cargan desde el propio origen (pestaña Network sin peticiones a dominios externos). El header es responsive (menú compacto < 768 px).

### FE-3 — Capa de servicios de API
**Archivos:** `src/services/http.ts`, `catalog.service.ts`, `cart.service.ts`, `config.service.ts`, `admin.service.ts`.
- `http.ts`: wrapper sobre `fetch` con `credentials: 'include'`, base `VITE_API_BASE_URL`, parseo del envelope de error a una clase `ApiClientError { code, message, status, details }`, y timeout de 15 s con `AbortController`.
- Un método por endpoint del contrato, tipado con los tipos de `@ritualee/shared`. **Nada de `any`**, nada de redeclarar tipos.
- Hook global: un `401` en cualquier llamada bajo `/admin` limpia el store de auth y redirige a `/admin/login`.
- **Aceptación:** `vue-tsc --noEmit` en verde; no existe ningún `fetch(` fuera de `src/services/`; test unitario del mapeo de error con respuesta mockeada.

### FE-4 — Home
**Archivos:** `src/views/storefront/HomeView.vue`, `src/components/storefront/{HeroSection,CategoryGrid,FeaturedProducts}.vue`.
- Hero con espacio en blanco generoso, titular en serif, CTA a `/catalogo`. Fondo blanco o `--rt-surface-soft`; el patrón de isotipo solo como textura de baja opacidad y nunca detrás de párrafos.
- Grid de categorías desde `GET /categories` y una fila de productos destacados (`GET /products?sort=destacados&pageSize=8`).
- Estados de carga (skeletons), error (con botón de reintento) y vacío.
- **Aceptación:** con la API caída, la vista muestra el estado de error y un botón que reintenta; no queda pantalla en blanco ni error en consola.

### FE-5 — Catálogo
**Archivos:** `src/views/storefront/CatalogView.vue`, `src/components/storefront/{ProductCard,CategoryFilter,SortSelect,PaginationNav,ProductGridSkeleton}.vue`.
- Filtros por categoría y orden sincronizados con la query string (`?categoria=&sort=&page=`), de modo que la URL sea compartible y el botón «atrás» funcione.
- `ProductCard`: imagen 4:5 (`aspect-ratio`, `object-fit: cover`, `loading="lazy"`, `alt` desde `alt_text`), nombre en serif, precio en sans con `formatCop`, swatches de colores disponibles, badge **AGOTADO** cuando `isSoldOut` (fondo `--rt-rose-100`, texto `--rt-wine-600` — nunca rose-400).
- Estados: cargando, error, vacío («No encontramos productos en esta categoría»).
- **Aceptación:** cambiar de categoría actualiza la URL y los resultados; recargar la página con la URL filtrada reproduce el mismo estado; los productos agotados se muestran con badge y sin botón de compra.

### FE-6 — Detalle de producto
**Archivos:** `src/views/storefront/ProductView.vue`, `src/components/storefront/{ProductGallery,VariantSelector,ColorSwatch,SizePicker,QtyStepper}.vue`.
- Galería con miniaturas; al elegir un color, si existen imágenes con ese `colorId` la galería se filtra a ellas, si no, muestra todas.
- `VariantSelector`: selecciona color y talla. Las combinaciones inexistentes se deshabilitan; las variantes con `isSoldOut` se muestran deshabilitadas con estilo tachado y `aria-disabled`. Si el producto está agotado (efectivo), todo el bloque se deshabilita y el CTA se sustituye por «Agotado».
- Botón «Añadir al carrito» habilitado solo con una variante válida seleccionada; al añadir muestra confirmación (toast o mini-drawer) con enlace al carrito.
- Bloque de composición y cuidados. `404` → vista de no encontrado con enlace al catálogo.
- Accesibilidad: los selectores son `<button>` con `aria-pressed`, o `<fieldset>` + `<input type="radio">` con labels; foco visible siempre.
- **Aceptación:** con un producto de 2 colores × 3 tallas donde una combinación está agotada, esa combinación no se puede añadir al carrito y el resto sí; navegar con teclado permite seleccionar talla y color.

### FE-7 — Store del carrito
**Archivos:** `src/stores/cart.ts`, `src/composables/useCart.ts`, `src/types/cart.ts`, `src/stores/__tests__/cart.spec.ts`.
- Pinia store con persistencia en `localStorage`, clave `ritualee.cart.v1`, formato `{ version: 1, items: CartItem[], updatedAt: string }`. Al leer, si `version` no coincide o el JSON está corrupto, se descarta el carrito silenciosamente (sin romper la app).
- `CartItem` (snapshot, D3): `productId`, `variantId`, `productSlug`, `productName`, `sizeLabel`, `colorName`, `unitPriceCop`, `qty`, `imageUrl`.
- Acciones: `add(item)` (si ya existe el `variantId`, suma cantidades con tope 99), `remove(variantId)`, `setQty(variantId, qty)`, `clear()`, `applyValidation(response)` (actualiza precios, marca no disponibles). Getters: `itemCount`, `totalCop`, `hasUnavailable`.
- **Aceptación:** tests unitarios que cubren añadir duplicado, tope de 99, recalculo del total, persistencia y recuperación tras recarga simulada, y JSON corrupto sin excepción.

### FE-8 — Builder del mensaje de WhatsApp (en `packages/shared`)
**Archivos:** `packages/shared/src/money.ts`, `packages/shared/src/whatsapp.ts`, `packages/shared/src/__tests__/{money,whatsapp}.spec.ts`, `packages/shared/vitest.config.ts`.
- Implementar **exactamente** la sección «Especificación del constructor del mensaje de WhatsApp»: `formatCop`, `buildWhatsAppMessage`, `normalizeWhatsAppPhone`, `buildWhatsAppUrl`, `buildWhatsAppCheckoutUrl`, y las constantes exportadas.
- Funciones puras: sin `window`, sin `document`, sin `Intl`.
- Tests obligatorios: los 5 casos de `formatCop`; el mensaje canónico completo carácter por carácter; ítem sin talla; ítem sin color; ítem sin talla ni color; cálculo del total; carrito vacío lanza; normalización `'+57 300 123 4567'` → `'573001234567'` y números inválidos que lanzan; que la URL contiene `%0A` y `%20` y **no** contiene `+` como separador de palabras; los tres modos (`full`, `compact`, `truncated`) con sus umbrales de longitud.
- **Aceptación:** `npm test -w @ritualee/shared` en verde con ≥ 95 % de cobertura de `whatsapp.ts`; el snapshot del mensaje canónico coincide con el ejemplo de este plan. *(Cumplido: 100 % statements / 96.49 % branches / 100 % funcs / 100 % lines — ver «Cambios de la revisión 3». El umbral está activo por defecto en `packages/shared/vitest.config.ts` vía `coverage.enabled: true`.)*

### FE-9 — Vista de carrito y CTA de WhatsApp
**Archivos:** `src/views/storefront/CartView.vue`, `src/components/storefront/{CartLineItem,CartSummary,WhatsAppCheckoutButton,CopyMessageFallback}.vue`, `src/composables/useWhatsAppCheckout.ts`.
- Al montar, llama `POST /cart/validate` y aplica el resultado al store. Si la llamada falla, muestra un aviso no bloqueante («No pudimos confirmar precios; verifícalos con nosotros por WhatsApp») y continúa con el snapshot.
- Si cambió algún precio, banner informativo con el detalle del cambio. Si hay ítems no disponibles, se marcan en rojo con botón «Quitar» y el CTA queda deshabilitado.
- `useWhatsAppCheckout(items, phone)` devuelve `{ url, message, truncated, disabled, reason }` como `computed`, usando `buildWhatsAppCheckoutUrl`. El teléfono sale de `GET /config`, con fallback a `VITE_WHATSAPP_PHONE`.
- `WhatsAppCheckoutButton`: renderiza un `<a :href="url" target="_blank" rel="noopener noreferrer">` cuando está habilitado y un `<button disabled>` con el motivo cuando no. **Nunca** `window.open` tras un `await`.
- `CopyMessageFallback`: bloque «¿No se abrió WhatsApp?» con vista previa del mensaje en `<pre>`, botón «Copiar mensaje» (`navigator.clipboard` con fallback a `<textarea>` + `execCommand`) y el número en formato legible.
- Vacío: ilustración/tipografía sobria + enlace al catálogo.
- **Aceptación:** con 2 ítems en el carrito, el `href` del CTA es exactamente `https://wa.me/<phone>?text=<encodeURIComponent(mensaje)>`; verificable en un test de componente que monta con datos fijos y compara el atributo `href` contra el valor esperado. Con un ítem no disponible, se renderiza `<button disabled>` y no hay ancla.

### FE-10 — Autenticación del panel
**Archivos:** `src/stores/auth.ts`, `src/views/admin/LoginView.vue`, `src/router/guards.ts`.
- Store con `user: AdminUserDto | null`, acciones `login`, `logout`, `fetchMe`. En el arranque de una ruta `/admin/*` intenta `fetchMe` una sola vez.
- Guard `requireAuth`: sin sesión redirige a `/admin/login?redirect=<ruta>`; tras login exitoso vuelve a esa ruta. Un usuario autenticado en `/admin/login` es redirigido a `/admin/productos`.
- Formulario con labels asociados, `autocomplete="email"` / `"current-password"`, estado de carga y mensaje de error del servidor (sin revelar si el email existe).
- **Aceptación:** acceder a `/admin/productos` sin sesión redirige a login; tras autenticarse aterriza en `/admin/productos`; `logout` limpia el store y devuelve al login; recargar la página con sesión válida mantiene el acceso.

### FE-11 — Layout admin y listado de productos
**Archivos:** `src/views/admin/{AdminLayout,ProductsListView}.vue`, `src/components/admin/{AdminSidebar,AdminTopbar,DataTable,StatusPill,ConfirmDialog,EmptyState}.vue`.
- Layout con sidebar (Productos, Categorías, Colores y tallas) y topbar con el nombre de la administradora y «Cerrar sesión». Estética admin: sobria, densa, legible — **no** aplicar la estética aireada del storefront aquí; sí la paleta.
- Tabla con miniatura, nombre, categoría, precio, nº de variantes, `StatusPill` (Publicado / Borrador / Agotado), fecha de actualización y acciones. Búsqueda, filtro `estado` y paginación contra `GET /admin/products`.
- `ConfirmDialog` reutilizable para borrados (con foco atrapado y cierre con `Esc`).
- **Aceptación:** la tabla pagina y filtra contra la API; borrar pide confirmación y refresca la lista; con 0 productos se ve el `EmptyState` con CTA «Crear producto».

### FE-12 — Formulario de producto y editor de variantes
**Archivos:** `src/views/admin/ProductFormView.vue`, `src/components/admin/{ProductFields,VariantsEditor,VariantRow,SoldOutSwitch,PriceInput,CategoryChangeDialog}.vue`.
- Una sola vista para crear (`/admin/productos/nuevo`) y editar (`/admin/productos/:id`). En creación, las variantes e imágenes se habilitan **después** de guardar el producto (necesitan `productId`); mostrar ese estado con claridad.
- `PriceInput`: entrada en pesos con separador de miles al escribir, emite un entero. Rechaza decimales y negativos.
- `SoldOutSwitch`: componente reutilizado en el producto y en cada fila de variante, con `role="switch"` y `aria-checked`. Guarda al instante contra `PATCH .../sold-out` (optimista, con reversión si falla) y muestra un microcopy que explica la diferencia: en el producto, «Oculta la disponibilidad de todo el producto»; en la variante, «Solo esta talla y color».
- `VariantsEditor`: tabla de variantes con selects de talla y color, SKU opcional, switch de agotado, borrar y añadir. Duplicados → mostrar el mensaje 409 del servidor sobre la fila.
- **Filtrado de tallas por grupo (D9).** El select de talla **solo** ofrece tallas válidas para la categoría seleccionada en el formulario: se piden con `GET /admin/sizes?forCategory=<categoryId>` y se refrescan cuando la administradora cambia la categoría. Se agrupan visualmente con `<optgroup label="Ropa | Calzado | Talla única">`. Nunca debe aparecer «37» al editar una pijama ni «XL» al editar unas pantuflas. Como red de seguridad en cliente se filtra además con `isSizeAllowedForCategory()` de `@ritualee/shared` — **no** se reimplementa la condición.
- Si aún no hay categoría seleccionada (producto nuevo), el editor de variantes está deshabilitado con el texto «Elige una categoría para ver las tallas disponibles».
- **`CategoryChangeDialog` (caso borde de D9).** Si `PATCH /admin/products/:id` responde `409 INCOMPATIBLE_SIZE_GROUP`, se abre un diálogo que: (a) explica que la categoría destino usa otro tipo de tallaje, (b) lista las variantes conflictivas leyendo `details: IncompatibleVariantDetail[]` (talla + color de cada una), (c) ofrece **«Cancelar»** (deja todo como estaba, incluida la categoría en el formulario) y **«Eliminar esas variantes y mover el producto»**, que ejecuta un `DELETE` por variante y reintenta el `PATCH`. Nada se borra sin ese clic explícito.
- Validación cliente que refleja las reglas del servidor (longitudes, precio ≥ 0), sin sustituirla: los errores del backend siempre se muestran.
- **Aceptación:** crear un producto, añadirle 4 variantes (2 colores × 2 tallas), marcar una agotada y verlo reflejado en el storefront tras recargar. Intentar crear una variante duplicada muestra el error en la fila sin perder el formulario. En un producto de categoría «Pijamas» el select de talla ofrece exactamente `S, M, L, XL, Única` y en uno de «Pantuflas» exactamente `35..40, Única`. Mover un producto de pantuflas con tallas 37 y 38 a «Pijamas» abre el diálogo listando esas dos variantes; «Cancelar» no cambia nada; confirmar borra las variantes y completa el movimiento.

### FE-13 — Gestor de imágenes
**Archivos:** `src/components/admin/{ImageUploader,ImageGrid,ImageCard}.vue`.
- Subida por selección o arrastrar-y-soltar, múltiple (máx. 8), con vista previa optimista y barra de progreso. Validación de tipo y tamaño en cliente antes de enviar (mensaje claro), sabiendo que el servidor revalida.
- Reordenar por arrastre (o botones ↑/↓ como alternativa accesible por teclado — **obligatoria**), persistiendo con `PUT /admin/products/:id/images/order`. La primera imagen se marca visiblemente como «Principal».
- Editar `alt` (con nota de que es importante para accesibilidad y SEO) y asignar color opcional; borrar con confirmación.
- **Aceptación:** subir 3 imágenes las muestra en la galería; reordenar con los botones persiste tras recargar; borrar la principal promueve la siguiente; un archivo de 20 MB se rechaza en cliente con mensaje legible.

### FE-14 — Administración de categorías, colores y tallas
**Archivos:** `src/views/admin/{CategoriesView,ColorsAndSizesView}.vue`, `src/components/admin/{CategoryForm,ColorForm,SizeForm,ColorDot}.vue`.
- CRUD inline con formularios en modal. `ColorForm` con selector de color nativo (`<input type="color">`) + campo hex manual y vista previa del swatch.
- **`CategoryForm` incluye el selector de `sizeGroup`** (D9) con dos opciones y microcopy explicativo: «Ropa (S, M, L, XL)» y «Calzado (35 a 40)». Nota bajo el campo: «La talla Única está siempre disponible, sin importar el tipo de tallaje». Es obligatorio al crear.
- **`SizeForm` incluye el selector de `sizeGroup`** con tres opciones (Ropa / Calzado / Talla única). El listado de tallas se muestra **agrupado por grupo**, no como lista plana, ordenado por `position`.
- Cambiar el `sizeGroup` de una categoría o de una talla puede devolver `409 INCOMPATIBLE_SIZE_GROUP`: se muestra el mensaje del servidor junto con la lista de variantes conflictivas de `details`, y la acción sugerida («Ajusta o elimina esas variantes primero»). Aquí **no** se ofrece borrado masivo: el radio de impacto es toda una categoría, así que la administradora debe ir producto por producto.
- Borrar categoría en uso muestra el mensaje de `CATEGORY_NOT_EMPTY` de forma comprensible («Esta categoría tiene N productos. Muévelos o elimínalos primero.»).
- **Aceptación:** las tres entidades se crean, editan y borran desde el panel; los conflictos 409 se muestran como mensaje entendible, nunca como error genérico. La pantalla de tallas muestra tres bloques (Ropa, Calzado, Talla única) y crear una talla exige elegir grupo. Intentar cambiar el tallaje de «Pantuflas» a Ropa con productos que usan la talla 38 muestra el detalle de las variantes en conflicto y no aplica el cambio.

### FE-15 — Pulido: accesibilidad, responsive, 404 y tests
**Archivos:** `src/views/NotFoundView.vue`, `src/components/common/{BaseButton,BaseInput,BaseSpinner,ToastHost}.vue`, `apps/web/vitest.config.ts`, `src/**/__tests__/*.spec.ts`.
- Componentes base con foco visible (`:focus-visible` con outline en `--rt-wine-600`), `prefers-reduced-motion` respetado, `<html lang="es">`, títulos de página por ruta.
- Revisión de contraste con las reglas del manual: texto solo en `--rt-wine-600`, `--rt-color-text` o blanco sobre vino. Ningún texto en rose-400 ni en dorado.
- Responsive verificado en 360 px, 768 px y 1440 px.
- Tests de componente (vitest + `@vue/test-utils`) para `ProductCard`, `VariantSelector`, `CartLineItem` y `WhatsAppCheckoutButton`.
- **Aceptación:** `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` en verde en `apps/web`; navegación completa del storefront solo con teclado; sin `console.log` en el código entregado.

### FE-16 — Assets de marca (placeholder documentado)
**Archivos:** `apps/web/src/assets/brand/{wordmark.svg,isotype.svg,pattern.svg}`, `apps/web/public/favicon.svg`.
- Mientras no existan los vectores oficiales exportados del PDF (Q8), crear: wordmark tipográfico `RITUALEÉ` en Bodoni Moda con tracking amplio, un isotipo floral simplificado de 4 pétalos con trazo (sin relleno) y un patrón de repetición a baja opacidad.
- Cada SVG lleva un comentario `<!-- PLACEHOLDER: reemplazar con el vector oficial exportado del manual de identidad (pág. 5, 6 y 8) -->`.
- **Aceptación:** el header muestra el wordmark en `--rt-wine-600` y en blanco sobre fondos vino; el favicon se ve correctamente; los tres archivos contienen el comentario de placeholder.

---

## Orden de ejecución y dependencias

```
BE-1 ──► BE-2 ──┬──► BE-3 ──► BE-4 ──► BE-5 ──► BE-6 ──┬──► BE-7 ──► BE-8 ──► BE-9
                │                                       └──► BE-10 ──┬──► BE-11
                │                                                    ├──► BE-12 ──► BE-13
                │                                                    ├──► BE-14
                │                                                    └──► BE-15
                └──► FE-1 ──► FE-2 ──► FE-3 ──┬──► FE-4/FE-5/FE-6
                                              ├──► FE-7 ──► FE-9
                                              ├──► FE-8 ──► FE-9
                                              └──► FE-10 ──► FE-11 ──► FE-12 ──► FE-13
                                                                  └──► FE-14
BE-16 en paralelo desde BE-6.   FE-15 y FE-16 al final.
```

**Ruta crítica y bloqueos duros:**

1. **BE-1 y BE-2 son bloqueantes para todo.** `frontend-coder` no puede empezar hasta que `@ritualee/shared` compile y exporte los tipos: FE-1 depende de poder importar `@ritualee/shared`.
2. Tras BE-2, **backend y frontend avanzan en paralelo**. El frontend puede desarrollar contra datos mock tipados hasta que BE-8 esté listo.
3. FE-8 (builder del mensaje) **no depende de nada del backend** salvo BE-2 y puede hacerse muy temprano; es la pieza de mayor riesgo funcional, conviene adelantarla.
4. FE-9 requiere FE-7, FE-8 y BE-9.
5. FE-12/FE-13 requieren BE-12/BE-13/BE-15 para probarse de verdad.
6. BE-5 (seed) desbloquea el desarrollo visual del frontend con datos realistas: ejecutarlo con `--demo`.

**Paralelizable sin conflicto:** las tareas BE-11 a BE-15 entre sí (módulos independientes); FE-4, FE-5 y FE-6 entre sí.

---

## Estrategia de pruebas

| Nivel | Herramienta | Qué cubre | Dueño |
|---|---|---|---|
| Unitario (dominio puro) | vitest en `packages/shared` | `formatCop`, `buildWhatsAppMessage` (mensaje canónico carácter por carácter, casos sin talla/color, total, vacío), `normalizeWhatsAppPhone`, `buildWhatsAppUrl` (`%0A`/`%20`, ausencia de `+`), los 3 modos de longitud. **Cobertura mínima 95 % en `whatsapp.ts`.** | frontend-coder |
| Unitario (dominio compartido) | vitest en `packages/shared` | `isSizeAllowedForCategory` (D9): tabla de verdad completa de 6 casos (`ropa`/`calzado`/`unica` × `ropa`/`calzado`). | backend-coder |
| Unitario (backend) | vitest | `slugify`, `computeEffectiveSoldOut` (tabla de verdad completa de D1), mapeadores, traducción de errores de Postgres (`23505`, `23503`, `23514` → `INCOMPATIBLE_SIZE_GROUP`) a `ApiErrorCode`. | backend-coder |
| Integración (API + BD real) | vitest + supertest + Postgres de Docker (`ritualee_test`) | Todos los endpoints del contrato: códigos de estado, forma exacta del cuerpo, autorización (cada ruta admin sin cookie → 401), validación (400 con `details`), conflictos (409), paginación y filtros. Test específico que confirma que `/cart/validate` **no escribe** en ninguna tabla. **Suite dedicada a D9**: variante con talla de otro grupo, talla `unica` siempre válida, cambio de categoría bloqueado, cambio de `sizeGroup` de categoría bloqueado, filtro `forCategory`, y una prueba que salta el servicio e inserta por SQL directo para verificar que **el trigger** también rechaza. | backend-coder |
| Componente | vitest + `@vue/test-utils` | `ProductCard` (badge agotado, precio formateado), `VariantSelector` (combinaciones deshabilitadas), `CartLineItem` (cambio de cantidad), `WhatsAppCheckoutButton` (**el `href` exacto**; `<button disabled>` cuando hay no disponibles), `VariantsEditor` (el select de talla no ofrece tallas de otro grupo y sí ofrece `Única`). | frontend-coder |
| Store | vitest + pinia testing | Carrito: duplicados, tope 99, total, persistencia, JSON corrupto, `applyValidation`. | frontend-coder |
| Manual (checklist en el PR) | — | Flujo completo: admin crea producto con variantes e imágenes → aparece en el catálogo → se añade al carrito → el mensaje de WhatsApp abre con el texto correcto en móvil y escritorio. Navegación por teclado del storefront. | ambos |

Fuera de alcance: e2e con navegador. El flujo crítico (texto y URL del mensaje) queda cubierto de forma determinista por tests unitarios y de componente, que es donde vive el riesgo real.

---

## Riesgos

| # | Riesgo | Impacto | Mitigación |
|---|---|---|---|
| R1 | **Número de WhatsApp con placeholder (Q1).** El usuario lo configurará en `.env`; si se olvida, los pedidos van a un número inexistente. | Crítico | El valor es una variable de entorno, no código. Aviso destacado en el README dentro del checklist previo a producción y, **confirmado por el usuario en la rev. 2**, la API **falla al arrancar** si `NODE_ENV=production` y `WHATSAPP_PHONE` sigue siendo `573001234567`. |
| R2 | **Precio obsoleto en el mensaje.** El carrito vive en `localStorage` y puede tener semanas. | Alto (compromiso comercial) | `POST /cart/validate` al abrir el carrito (D2) + banner de cambio de precio + el texto del mensaje siempre se genera desde los datos ya revalidados. |
| R3 | **URL de WhatsApp demasiado larga** en carritos grandes; algunos clientes Android truncan la query. | Medio | Modos `compact` y `truncated` con umbral de 1900 caracteres y tests dedicados. |
| R4 | **`URLSearchParams` codifica el espacio como `+`** y aparece literal en el chat. Es el error clásico de esta integración. | Medio | Prohibido explícitamente en el plan; hay un test que falla si la URL contiene `+` como separador de palabras. |
| R5 | **Bloqueo de popups / pérdida de gesto de usuario** si el CTA usa `window.open` tras un `await`. | Medio | El CTA es un `<a href>` precomputado. Además, bloque de fallback con «Copiar mensaje». |
| R6 | **Assets vectoriales del logo no exportados (Q8).** | Medio (imagen de marca) | Placeholders marcados con comentario en el SVG y tarea FE-16 explícita. Reemplazo trivial cuando lleguen. |
| R7 | **Imágenes en disco local:** sin backup, se pierden si se recrea el contenedor/servidor; no escala a varias instancias. | Medio | `UPLOAD_DIR` configurable y aislado del código; el modelo guarda `storage_key` (no una URL absoluta), de modo que migrar a S3/Cloudinary en la entrega 2 solo cambia el constructor de URLs y el `image-processor`. |
| R8 | **Sin inventario real:** dos clientes pueden pedir por chat la última pieza. | Aceptado por diseño | El cierre es manual por WhatsApp; la administradora confirma disponibilidad al responder. Documentado como decisión de negocio, no como defecto. |
| R9 | **Contraste accidental con `#d18498`** al maquetar, rompiendo WCAG AA. | Medio | Comentario obligatorio en `tokens.css`, criterio de aceptación verificable por `grep` en FE-2 y revisión en FE-15. |
| R10 | **Deriva entre backend y frontend** si alguien redefine tipos localmente. | Alto | `@ritualee/shared` es la única fuente de tipos; los agentes tienen prohibido redeclararlos; el `typecheck` de ambos apps rompe si el contrato cambia. La matriz de ownership evita ediciones cruzadas. |
| R11 | **Fricción del workspace `shared`:** si no está compilado, `apps/web` y `apps/api` no arrancan. | Bajo pero molesto | Scripts `predev` y `prebuild` en ambos apps que ejecutan `npm run build -w @ritualee/shared`. Documentado en el README. |
| R12 | ~~Categorías asumidas (Q2)~~ **Resuelto en rev. 2:** las 4 categorías están confirmadas. | — | Siguen siendo datos de seed editables desde el panel. |
| R13 | **Inconsistencia de tallas por grupo (D9):** una pijama con talla «37» en el catálogo público. | Alto (credibilidad) | Tres capas: filtrado en el select del admin (FE-12), validación en el servicio con 409 útil (BE-12/BE-13/BE-14), y trigger en la base de datos como red final (BE-4). La suite de integración prueba las tres. |
| R14 | **Fricción al mover un producto entre categorías de distinto tallaje:** el bloqueo con 409 puede sentirse como un muro. | Bajo | El diálogo de FE-12 da la salida en dos clics (borrar variantes conflictivas y mover). Se prefiere fricción explícita a pérdida silenciosa de datos. |
| R15 | **Tallas de pantuflas por rango vs individuales (Q10).** | Bajo | La lista de tallas es CRUD desde el panel; pasar a `35-36 / 37-38 / 39-40` no toca código. |
| R16 | **Cuarto camino de escritura sin trigger (D9, hallazgo de la revisión 3).** `UPDATE sizes SET size_group = ...` por SQL directo puede dejar variantes inconsistentes; a diferencia de los otros tres caminos, este no tiene red de seguridad en la base de datos, solo en el servicio (BE-14). | Medio (integridad de datos si se escribe `sizes` fuera de la API) | Hoy la invariante se sostiene por la API (`findConflictsIfSizeGroupChanges`, 409 `INCOMPATIBLE_SIZE_GROUP`). Propuesta **no aprobada**: tarea BE-18, cuarto constraint trigger sobre `sizes`. Ver D9. |

---

## Cambios de la revisión 2

Nada se ha implementado todavía, así que **no hay migración de datos ni renumeración de tareas**: los IDs `BE-*` y `FE-*` y el grafo de dependencias se mantienen intactos. **No se añaden ni se eliminan tareas**; se modifican 11 existentes.

### Por respuestas del usuario

| Cambio | Dónde |
|---|---|
| Q1–Q5 marcadas como resueltas, conservando el registro de la decisión | Tabla «Preguntas abiertas» |
| Validación que impide arrancar en producción con el teléfono placeholder, ahora explícita en la tarea | BE-3, R1 |
| Categoría «accesorios» **eliminada**; quedan 4 categorías con su `size_group` | BE-5, D9 |
| Corregida la justificación de la talla `U` (ya no dice «para accesorios»): existe por los productos de tallaje único, como los sets de descanso, y por la restricción `UNIQUE` de Postgres | D6 |
| Confirmado precio único a nivel de producto y mensaje sin links ni envío: **sin cambios técnicos**, solo se registró la confirmación | Q3, Q4, Q5 |

### Por el cambio de diseño de grupos de talla (D9)

| Cambio | Dónde |
|---|---|
| Nueva decisión D9 con la regla, las alternativas descartadas para el caso borde y la estrategia de defensa en profundidad | «Supuestos y decisiones» |
| `categories.size_group` (`ropa`\|`calzado`) y `sizes.size_group` (`ropa`\|`calzado`\|`unica`); nuevos índices `idx_sizes_group`, `idx_variants_size`, `idx_variants_color`; tabla de semilla de tallas ampliada a 11 filas | Modelo de datos |
| Función `assert_variant_size_group()` y sus 3 constraint triggers (variante, categoría del producto, grupo de la categoría) | Modelo de datos, BE-4 |
| Tipos `SizeGroup`, `CategorySizeGroup`, helper `isSizeAllowedForCategory()`, `ValidationDetail`, `IncompatibleVariantDetail`; `sizeGroup` añadido a `CategoryDto`, `SizeDto`, `UpsertCategoryInput` y `UpsertSizeInput`; nuevo código de error `INCOMPATIBLE_SIZE_GROUP` | Contrato de API, BE-2 |
| `GET /admin/sizes` acepta `?group=` y `?forCategory=` | Contrato de API, BE-14 |
| Tareas backend modificadas: **BE-2, BE-3, BE-4, BE-5, BE-6, BE-11, BE-12, BE-13, BE-14, BE-16** | Tareas — Backend |
| Tareas frontend modificadas: **FE-12** (filtrado de tallas por categoría + `CategoryChangeDialog`, componente nuevo dentro de la misma tarea) y **FE-14** (selectores de grupo y listado agrupado) | Tareas — Frontend |
| Nuevos casos en la estrategia de pruebas (unitario compartido, suite D9 de integración, test de componente del editor de variantes) y riesgos R13–R15 | Estrategia de pruebas, Riesgos |

### Lo que **no** cambió

El modelo del carrito, el builder del mensaje de WhatsApp y toda la especificación de checkout (`packages/shared/src/whatsapp.ts`, FE-7, FE-8, FE-9, BE-9) están **intactos**: los grupos de talla no tocan el flujo de pedido, porque el mensaje usa `sizeLabel` como texto plano. El orden de ejecución y las dependencias entre tareas tampoco cambian.

---

## Cambios de la revisión 3

A diferencia de las revisiones 1 y 2, esta revisión **no responde a decisiones nuevas ni a preguntas del usuario**: la implementación ya está hecha y el plan se había quedado desactualizado en tres puntos concretos. Se registran como enmiendas de sincronización. Además se documenta un hueco de diseño detectado al auditar D9, que **queda como propuesta sin aprobar** — no se ejecuta nada por esta revisión. No se renumeran tareas existentes ni se elimina ninguna; se añade una única tarea nueva (BE-18) marcada explícitamente como no aprobada, y un riesgo nuevo (R16).

### Enmiendas de sincronización con la implementación

| Cambio | Dónde |
|---|---|
| `CategoryDto` ganó el campo `isActive: boolean` (ya implementado en `packages/shared/src/catalog.ts` y `apps/api/src/modules/catalog/catalog.mapper.ts`). Existe para que el panel admin distinga categorías activas de ocultas; **no relaja el filtrado público** — `GET /api/v1/categories` sigue devolviendo solo `is_active = true` vía `listCategories(pool, true)` → `findCategories(db, { onlyActive: true })` → `WHERE c.is_active`. Expuesto en el admin como checkbox en `CategoryForm` y columna Activa/Oculta en `CategoriesView` | Contrato de API (`CategoryDto`), endpoint `GET /api/v1/categories` |
| El proyecto quedó en **Vite 5** (`^5.4.21`, copia única deduped en la raíz), no Vite 6 como decía FE-1. Motivo: `vitest@2.1.9` vive en la raíz del monorepo y arrastra `vite@5`; con `apps/web` pidiendo `vite@6` convivían dos copias y `@vitejs/plugin-vue` resolvía sus tipos `Plugin`/`UserConfig` contra la copia equivocada, rompiendo `vue-tsc --noEmit`. La alternativa —subir `vitest` a 3 en la raíz— cae fuera del ownership de `frontend-coder`. Se registra como **deuda técnica reversible**: se puede volver a Vite 6 el día que se suba `vitest` en la raíz | FE-1 |
| Cobertura real de `packages/shared/src/whatsapp.ts`: **100 % statements / 96.49 % branches / 100 % funcs / 100 % lines**, por encima del umbral de 95 % que exige el plan (FE-8, Estrategia de pruebas). La cobertura está activada por defecto en `packages/shared/vitest.config.ts` (`coverage.enabled: true`) porque el script `test` de `packages/shared` es, en la práctica, territorio compartido: la tabla de ownership del plan no asigna explícitamente ese archivo de configuración, y quien terminó fijando el umbral fue `backend-coder` | FE-8, Estrategia de pruebas |

### Hueco de diseño detectado en D9 — propuesta, no aprobada

| Cambio | Dónde |
|---|---|
| Documentado un **cuarto camino de escritura** que los tres constraint triggers de D9 no cubren: `UPDATE sizes SET size_group = ...` (cambiar el grupo de una talla, no de una categoría) no tiene trigger sobre la tabla `sizes`. Hoy la invariante se sostiene **solo por la API**, vía `findConflictsIfSizeGroupChanges` (BE-14) — no hay red de seguridad en base de datos para este camino como sí la hay para los otros tres | D9, Modelo de datos |
| Nueva tarea **BE-18 — PROPUESTA, NO APROBADA**: cuarto constraint trigger sobre `sizes`, reutilizando `assert_variant_size_group()` con una rama para `TG_TABLE_NAME = 'sizes'`. No ejecutar sin luz verde explícita del usuario | Tareas — Backend |
| Nuevo riesgo **R16** | Riesgos |

### Lo que **no** cambió

Ningún endpoint, tipo, criterio de aceptación ni tarea aprobada cambia de forma. `BE-18` es la única incorporación y es explícitamente opcional: existe para que el usuario decida, no para ejecutarse por defecto. El resto de la implementación descrita en el plan (modelo de datos, contrato de API, D1–D8) sigue reflejando fielmente lo construido, según lo verificado en esta revisión.
