# Identidad de marca — Ritualeé

Extraído de `MANUAL DE IDENTIDAD - RITUALEÉ.pdf` (20 páginas). Este documento es la fuente de verdad visual para `frontend-coder`.

## Esencia

> "Una marca que celebra los rituales de descanso y autocuidado de la mujer. Su identidad transmite feminidad, elegancia y delicadeza, reflejando una experiencia de bienestar, comodidad y amor propio a través de una estética sofisticada y atemporal."

**Categoría de producto** (visible en las aplicaciones del manual): pijamas, batas/robes de satín, pantuflas, bolsas de tela, sets de descanso. Etiquetas con talla (S, M, L…) y **"MADE IN COLOMBIA"**.

**Tono de la UI:** premium, aireada, mucho blanco, oro como acento puntual (no como color de fondo), fotografía de producto grande, nada de estridencias ni descuentos agresivos tipo retail masivo.

## Logotipo e isotipo

- **Logotipo:** palabra `RITUALEÉ` en serif alto contraste (estilo Didot) con una `R` de trazo caligráfico enlazado. Tracking amplio.
- **Isotipo:** figura floral de 4 pétalos formada por la unión de dos `R` entrelazadas. Líneas orgánicas, minimalistas, sin relleno.
- **Composiciones válidas** (pág. 8): isotipo arriba + logotipo abajo (vertical), isotipo a la izquierda + logotipo (horizontal), logotipo + isotipo a la derecha.
- **Área de respeto:** definida por una unidad X; ningún elemento debe invadirla. No reducirla.
- **Versiones de color:** el logo funciona en vino sobre fondos claros y en blanco sobre fondos rosa medio/vino. En dorado para aplicaciones físicas (letrero, empaque, hangtag).

> **Resuelto.** La marca exportó los vectores oficiales (`LOGO RITUALEE_{BLANCO,NEGRO,ROSA}.svg`, `ISOTIPO_{BLANCO,COLOR,NEGRO}.svg`), ya integrados en `apps/web/src/assets/brand/{wordmark,isotype,pattern}.svg` (FE-16, Q8 de `docs/plan/01-catalogo-y-pedido-whatsapp.md`). El header usa el lockup horizontal de la página 8 del manual (isotipo a la izquierda + logotipo), medido sobre el propio PDF.

## Paleta cromática

| Token | Hex | Pantone | Uso |
|---|---|---|---|
| `--rt-rose-100` | `#efd3e0` | 705 C | Fondos suaves, secciones alternas, chips |
| `--rt-rose-200` | `#dfb1be` | 699 C | Bordes, superficies, hover suave |
| `--rt-rose-400` | `#d18498` | 700 C | **Decorativo solamente** — ver nota de contraste |
| `--rt-wine-600` | `#a25066` | 7606 C | **Color primario**: botones, links, títulos, isotipo |
| `--rt-white` | `#ffffff` | Pantone White | Fondo base |
| `--rt-black` | `#000000` | Pantone Black C | Texto de máximo contraste |
| `--rt-gold` | *(sin hex en el manual)* | — | Acento metálico. Propuesta: `#c9a227`, o degradado dorado para detalles. **Supuesto a confirmar con la marca.** |

### Contraste (WCAG AA, medido sobre blanco)

- `#a25066` → **5.4:1** ✅ apto para texto normal.
- `#d18498` → **2.8:1** ❌ **no usar para texto ni iconos informativos**; solo fondos, bordes y decoración.
- `#dfb1be` y `#efd3e0` → solo como fondo, con texto en `#a25066` o negro encima.
- El dorado sobre blanco casi nunca pasa AA: úsalo en detalles, no en texto funcional.

## Tipografías

| Rol | Fuente del manual | Notas |
|---|---|---|
| Display / títulos / logo | **Didot** | Serif didona de alto contraste. Licencia comercial de pago; no está en Google Fonts. |
| Texto / UI | **Champagne & Limousines** | Sans geométrica ligera, estilo Century Gothic. Licencia gratuita solo para uso personal. |

**Sustitutos web recomendados** (licencia libre, self-hosted, sin llamadas a CDN externos):

- Didot → **Bodoni Moda** (el más fiel) o *Playfair Display* / *Prata*.
- Champagne & Limousines → **Questrial** o *Jost* / *Didact Gothic*.

Reglas de uso: titulares en serif con tracking amplio y peso ligero; nunca serif para párrafos largos ni para UI densa (formularios, tablas). Números de precio en la sans.

## Fondo patrón

Patrón de repetición del isotipo en `#efd3e0` (o más claro) sobre blanco, escala grande y baja opacidad. Se usa como textura de fondo en secciones vacías, hero secundario, correos y bolsas. En la web: nunca detrás de texto de párrafo, y siempre a opacidad suficientemente baja para no comprometer el contraste.

## Traducción a la UI del ecommerce

- **Base blanca** con secciones en `--rt-rose-100`; el vino se reserva para acción primaria (botón "Pedir por WhatsApp", precios destacados, header del carrito).
- **Botón primario:** fondo `#a25066`, texto blanco. **Hover:** oscurecer, no aclarar a `#d18498` (perdería contraste).
- **Tarjeta de producto:** foto a sangre en proporción 4:5 o 3:4, nombre en serif, precio en sans, sin bordes duros — separación por espacio en blanco.
- **Bordes y radios:** las pastillas de título del manual usan radios muy generosos; usar `border-radius` amplio en chips y badges, moderado en tarjetas.
- **Espaciado generoso.** El manual respira mucho; una UI apretada rompe la marca.
