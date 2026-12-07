# 0001. Stack y monorepo

Estado: aceptada.

## Contexto

El desafío pide cinco servicios desplegables y una base PostgreSQL en Railway, con CI en cada PR, deploy automático y un README que otra persona pueda seguir. Lo construye una sola persona en menos de una semana, así que pesa más el costo de armar y mantener la plomería que la flexibilidad a futuro.

## Decisión

- Un monorepo en GitHub con **npm workspaces**: `apps/tip-web`, `apps/backoffice-web`, `apps/bff`, `apps/api`, `apps/mock-pay`, y en `packages/` solo lo que `architecture.md` permite compartir.
- **TypeScript** estricto en todo.
- **Next.js (App Router) + Tailwind** para los dos frontends.
- **Fastify + Zod** para bff, api y mock-pay.
- **PostgreSQL + Drizzle**, con migraciones SQL generadas por `drizzle-kit` que cada servicio aplica al arrancar.

## Alternativas descartadas

- **Un repo por servicio**: cinco CIs, cinco configuraciones de lint y cambios de contrato repartidos en varios PRs. El enunciado ya pide un monorepo con `apps/*`.
- **pnpm o Turborepo**: instalan y construyen más rápido y aíslan mejor las dependencias, pero son una herramienta más que configurar en CI y en Railway. Con cinco apps y dos paquetes, npm workspaces alcanza. El costo es que npm sube todos los paquetes a `node_modules`, así que la prohibición de importar entre ciertos servicios la tiene que hacer cumplir ESLint.
- **MongoDB**, el default de este equipo: el enunciado pide PostgreSQL como plugin de Railway, y el modelo (propinas por local y mozo/a, totales por período) es relacional.
- **Prisma**: necesita un paso de generación y su motor aparte, lo que suma al build de Docker. Drizzle es TypeScript plano, escribe SQL predecible y sus migraciones son archivos SQL legibles.
- **Kysely o SQL a mano**: no traen migraciones; habría que sumar otra herramienta.
- **Express**: sin validación por esquema ni tipado de rutas incluidos. Fastify los trae, y su `inject` permite testear rutas sin levantar un puerto.
- **JSON Schema o TypeBox en lugar de Zod**: Zod sirve igual en el bff y en los frontends, que comparten los esquemas del contrato público (`packages/bff-contract`).
- **Astro o una SPA con Vite para tip-web**: tip-web necesita leer datos en el servidor y llamar al bff a través de su propio origen, igual que el backoffice. Un solo framework para los dos frontends es una sola forma de trabajar.

## Consecuencias

- Las capas de `fastify-architecture` se mantienen con PostgreSQL en lugar de MongoDB: solo `data/` y `core/database` importan Drizzle (`architecture.md`, Features por servicio).
- Un cambio en el lockfile redespliega los cinco servicios.
- Las migraciones al arrancar dependen de que haya una sola réplica por servicio.
