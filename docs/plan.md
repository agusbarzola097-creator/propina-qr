# Plan

Alcance: el **mínimo obligatorio** del enunciado (`challenge.md`). La entrega es en menos de una semana, así que los bonus quedan afuera salvo que sobre tiempo al final; si sobra, el primero es exportar a CSV.

## Decisiones tomadas

| Decisión | Elección | Dónde está el porqué |
| --- | --- | --- |
| Stack | Monorepo TypeScript con npm workspaces. tip-web y backoffice-web en Next.js + Tailwind; bff, api y mock-pay en Fastify + Zod; PostgreSQL con Drizzle. | `adr/0001-stack-y-monorepo.md` |
| BFF | Uno compartido para los dos frontends. | `adr/0002-un-bff-compartido.md` |
| Entrada del webhook | Por el BFF: `POST /webhooks/mock-pay` reenvía el cuerpo intacto a la API por la red privada, y la API verifica la firma. La API no tiene dominio público. | `adr/0003-webhook-por-el-bff.md` |
| Almacenamiento de mock-pay | Base propia, separada de la de la API: un segundo Postgres en Railway. | `adr/0004-almacenamiento-de-mock-pay.md` |
| Sesión del backoffice | Cookie HttpOnly firmada y sin estado, emitida por el BFF; los frontends reenvían `/api/*` al BFF desde su propio origen. | `adr/0005-sesion-del-backoffice.md` |
| Repo | Público en GitHub, para poder proteger `main` sin pagar GitHub Pro. | Este plan |

## Hitos

Cada hito es un issue en el Project board, enriquecido justo antes de empezarlo.

1. **Andamiaje del monorepo**: workspaces, TypeScript, ESLint + Prettier, `/health` en cada servicio, CI en GitHub Actions, hook pre-push, `docker compose` con Postgres.
2. **mock-pay**: pagos con `Idempotency-Key`, checkout, confirmación, webhook firmado con reintentos y modos duplicado y demorado, vencimiento a los 15 minutos, panel de pagos y webhooks.
3. **api: modelo y administración**: esquema, migraciones automáticas, seed, locales, personal con `publicCode`, usuarios admin, listado de propinas y resumen.
4. **api: pagos**: crear propina y pago en mock-pay, receptor del webhook (firma, idempotencia con `PaymentEvent`, estados finales inmutables), consulta de estado, job de conciliación.
5. **bff**: rutas `/tip/*` y `/admin/*`, sesión con cookie HttpOnly, reenvío del webhook, QR en PNG y SVG, CORS, rate limit.
6. **tip-web**: `/t/{codigo}` con monto y mensaje, y pantalla de resultado que consulta el estado real.
7. **backoffice-web**: login, locales, personal, QR descargable, listado de propinas con filtros y resumen.
8. **e2e**: Playwright del pago aprobado en viewport de celular y en escritorio.
9. **Railway**: los servicios desplegados con watch paths, red privada, healthchecks y variables de referencia.
10. **Entrega**: README completo, contrato de la API, credenciales y QR de ejemplo.

Los hitos 2 a 4 se pueden hacer en paralelo una vez que esté el andamiaje y los contratos (`contracts/`); 6 y 7 necesitan el diseño aprobado.

## Decisiones de pantalla

Elegidas por el usuario; el diseño las dibuja y la implementación no las vuelve a decidir.

- **Foto del mozo/a**: el admin pega un link a una imagen; vacío muestra las iniciales. No hay subida de archivos.
- **Pago que sigue procesando**: la pantalla de resultado consulta cada 2 s durante 90 s; después muestra "Tu pago se está procesando" con un botón "Consultar de nuevo".
- **Panel de mock-pay**: protegido con usuario y contraseña (HTTP Basic); las credenciales van en la entrega.
- **Checkout de mock-pay**: tres botones, Aprobar, Rechazar y Dejar pendiente.
