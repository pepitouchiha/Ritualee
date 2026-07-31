# Ritualee — Reglas de trabajo con subagentes

Monorepo TypeScript: `apps/api` (Express 5 + PostgreSQL), `apps/web` (Vue 3 + Vite), `packages/shared` (fuente única de tipos). Leer `README.md` y la especificación viva `docs/plan/01-catalogo-y-pedido-whatsapp.md`.

## Subagentes

| Agente       | Modelo                        | Rol                                              |
| ------------ | ----------------------------- | ------------------------------------------------ |
| `planner`    | `opencode-go/mimo-v2.5`       | Dueño de `docs/plan`; descompone en tareas BE-x/FE-x |
| `code-front` | `opencode-go/deepseek-v4-flash` | Implementa tareas FE-x en `apps/web`            |
| `code-back`  | `opencode-go/deepseek-v4-flash` | Implementa tareas BE-x en `apps/api` y `packages/shared` |
| `reviewer`   | `opencode-go/deepseek-v4-pro` | Solo lectura; revisa contra el plan y las convenciones |

## Reglas del flujo

1. **Yo (el agente principal) orquesto.** Soy quien da las órdenes y encadena el flujo. Los subagentes **no delegan ni se invocan entre sí**: cada uno responde directamente con el resultado de su trabajo (los agentes tienen `task: deny`).
2. **Flujo estándar por feature/tarea:**
   1. `planner` planifica y produce las tareas con ID (BE-x / FE-x), archivos y criterios de aceptación.
   2. `code-front` o `code-back` implementa la tarea y reporta su verificación (typecheck/lint/test).
   3. `reviewer` emite veredicto `APROBADO` / `APROBADO CON OBSERVACIONES` / `RECHAZADO`. Un rechazo **siempre** trae razones concretas con `file:line`; sin ellas no puedo ordenar el arreglo.
3. **Máximo 3 rechazos.** Si el reviewer rechaza 3 veces la misma tarea, escalo al usuario: replanificar, cambiar de coder o intervenir directamente.
4. **Commits.** No se hace commit hasta que el reviewer apruebe **y el usuario apruebe manualmente** que todo funciona. Antes de eso, nunca.
5. **Estado de tareas.** Cuando un lote pasa revisión y se aprueba, ordeno al `planner` que marque las tareas completadas en `docs/plan/01-catalogo-y-pedido-whatsapp.md` y actualice el README.
6. **Idioma.** Todo en español.

## Plantilla fija de órdenes

Toda orden que dé a un subagente sigue este formato:

```
## Orden a <subagente> — <ID de tarea>

- Objetivo: <qué se quiere resolver>
- Alcance: <qué SÍ y qué NO tocar>
- Archivos afectados: <rutas>
- Contexto a leer: <docs/plan/..., archivos vecinos>
- Criterios de aceptación: <verificables>
- Verificación requerida: <comandos>
- Formato de respuesta: <resumen + resultado de cada comando>
```

## Verificación

```bash
pnpm -F @ritualee/shared build
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run build
```
