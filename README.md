# Propina QR

Propinas por QR para restaurantes. El cliente escanea el QR de un mozo o una moza, elige un monto, paga en un checkout simulado y ve el resultado; el restaurante administra locales y personal y ve las propinas en un backoffice. Son cinco servicios en un monorepo, pensados para desplegarse en Railway desde GitHub.

Es la resolución del desafío técnico de [`docs/challenge.md`](docs/challenge.md). El alcance y los hitos están en [`docs/plan.md`](docs/plan.md).

## Entregables

| Entregable del desafío | Dónde está |
| --- | --- |
| Link al repo | Este repositorio. |
| URL de tip-web | _Pendiente del despliegue ([#9](https://github.com/agusbarzola097-creator/propina-qr/issues/9))_: `https://<tip-web>.up.railway.app` |
| URL de backoffice-web | _Pendiente de #9_: `https://<backoffice-web>.up.railway.app` |
| URL de mock-pay | _Pendiente de #9_: `https://<mock-pay>.up.railway.app` (panel en `/panel`) |
| QR de ejemplo | La URL que codifica es `<URL de tip-web>/t/<código>` con un código fijo del seed (abajo). La imagen se agrega después del despliegue; en local, el backoffice descarga el QR de cada persona. |
| Credenciales de prueba | Ver [Credenciales](#credenciales). |
| README | Este archivo. |
| Video (3 a 5 min) | _Pendiente_: link al video. |
| Contrato de la API | [`docs/contracts/`](docs/contracts/) (Markdown). |

**Códigos fijos del seed** (el seed los crea siempre iguales, así los QR de ejemplo valen entre despliegues):

| Persona | Local | Código | URL local |
| --- | --- | --- | --- |
| Ana Pérez | Central | `7KQ2M9XH4P` | <http://localhost:3000/t/7KQ2M9XH4P> |
| Bruno Gómez | Central | `MZ3H8V1D6R` | <http://localhost:3000/t/MZ3H8V1D6R> |
| Carla Díaz | Sur | `P5W9E2KT7A` | <http://localhost:3000/t/P5W9E2KT7A> |
| Diego Romero | Sur | `G8C4X6NB0F` | <http://localhost:3000/t/G8C4X6NB0F> |

La raíz `/` de tip-web todavía no muestra nada ([#29](https://github.com/agusbarzola097-creator/propina-qr/issues/29)): la pantalla de propina se abre siempre con `/t/<código>`.

### Credenciales

El repo es público, así que **ninguna contraseña está en él**; se entregan junto con la entrega, fuera del repo.

| Qué | Usuario | Contraseña |
| --- | --- | --- |
| backoffice-web (despliegue) | `admin@example.com` | Se entrega aparte. |
| Panel de mock-pay (despliegue, HTTP Basic) | `admin` | Se entrega aparte. |
| backoffice-web (local) | `admin@example.com` | La que generó `npm run env:local` (ver [Cómo correr en local](#cómo-correr-en-local)). |
| Panel de mock-pay (local) | Abierto, sin credenciales | |

## Arquitectura

```mermaid
flowchart LR
  nav["Navegador"]
  subgraph railway["Proyecto de Railway"]
    tw["tip-web"]
    bo["backoffice-web"]
    bff["bff"]
    api["api (sin dominio público)"]
    mp["mock-pay"]
    pg[("Postgres")]
    pgm[("Postgres-MockPay")]
  end
  nav -->|"HTTPS"| tw
  nav -->|"HTTPS"| bo
  nav -->|"HTTPS: checkout"| mp
  tw -->|"/api/* por red privada"| bff
  bo -->|"/api/* por red privada, con cookie"| bff
  bff -->|"red privada + X-Internal-Token"| api
  api --> pg
  api -->|"HTTPS /v1/payments, Bearer API key"| mp
  mp --> pgm
  mp -->|"HTTPS POST /webhooks/mock-pay (firmado)"| bff
```

| Servicio | Qué hace |
| --- | --- |
| `tip-web` | Next.js. La pantalla del QR (`/t/<código>`) y el resultado del pago. |
| `backoffice-web` | Next.js. Login, resumen, propinas, locales y personal. |
| `bff` | Fastify. Única puerta de los dos frontends: sesión, QR, rate limit y reenvío del webhook. Sin lógica de negocio ni base. |
| `api` | Fastify. Reglas de negocio y Postgres. Sin dominio público: solo la alcanza el bff por la red privada. |
| `mock-pay` | Fastify. Proveedor de pagos simulado, tratado como un tercero: API con key, checkout, webhooks firmados con reintentos y panel. Base propia. |

El flujo de pago, los estados de una propina, la idempotencia y las tareas periódicas están en [`docs/architecture.md`](docs/architecture.md). Ahí también está el diagrama de secuencia.

## Decisiones

Cada una, con sus alternativas descartadas, está en [`docs/adr/`](docs/adr/).

| ADR | Decisión | Alternativa principal descartada |
| --- | --- | --- |
| [0001](docs/adr/0001-stack-y-monorepo.md) | Monorepo con npm workspaces; TypeScript, Next.js, Fastify, Zod, PostgreSQL con Drizzle. | Un repo por servicio; pnpm o Turborepo; Prisma. |
| [0002](docs/adr/0002-un-bff-compartido.md) | Un solo bff para los dos frontends, con rutas `/tip/*` y `/admin/*`. | Un BFF por frontend (un servicio más con todo duplicado). |
| [0003](docs/adr/0003-webhook-por-el-bff.md) | El webhook entra por el bff, que reenvía los bytes intactos a la api; la api verifica el HMAC. | Dominio público para la api con todo cerrado salvo el webhook. |
| [0004](docs/adr/0004-almacenamiento-de-mock-pay.md) | mock-pay con su propio Postgres. | Otro esquema en la base de la api; SQLite; memoria. |
| [0005](docs/adr/0005-sesion-del-backoffice.md) | Cookie firmada sin estado y proxy `/api/*` en cada frontend (cookie de primera parte). | Sesiones guardadas; JWT en `localStorage`; cookie de terceros. |
| [0006](docs/adr/0006-tests-con-pglite.md) | Tests de repositorios y rutas sobre PGlite, sin Docker. | Testcontainers; servicio Postgres solo en CI. |

## Cómo correr en local

**Requisitos**: Node 24 o superior y Docker con Compose. Nada más.

```bash
git clone https://github.com/agusbarzola097-creator/propina-qr.git
cd propina-qr
npm run env:local          # crea .env con secretos aleatorios
docker compose up --build  # Postgres, api, mock-pay, bff y los dos frontends
```

`.env` está ignorado por git. `npm run env:local` solo completa lo que falta, así que correrlo de nuevo no cambia nada. La primera construcción tarda unos minutos.

| Servicio | URL |
| --- | --- |
| tip-web | <http://localhost:3000> (la pantalla útil es `/t/<código>`) |
| backoffice-web | <http://localhost:3001> |
| bff | <http://localhost:8080> |
| api | <http://localhost:8081> |
| mock-pay | <http://localhost:8082> (panel en <http://localhost:8082/panel>) |
| Postgres | `localhost:5432` |

### Entrar al backoffice

Email `admin@example.com`; contraseña, el valor de `SEED_ADMIN_PASSWORD` en `.env`. Para verlo sin abrir el archivo en un editor:

```powershell
Select-String SEED_ADMIN_PASSWORD .env   # PowerShell
```

```bash
grep SEED_ADMIN_PASSWORD .env            # bash
```

El seed crea ese admin, dos locales y cuatro personas **solo si la base de admins está vacía**, y el volumen de Postgres persiste. Si cambiás `SEED_ADMIN_PASSWORD` después del primer arranque, no pasa nada hasta que reinicies los datos (abajo).

### Pagar una propina

1. Abrí <http://localhost:3000/t/7KQ2M9XH4P> (o el QR de una persona desde el backoffice, en Personal).
2. Elegí un monto y tocá "Pagar propina". Te lleva al checkout de mock-pay.
3. Elegí **Aprobar**, **Rechazar** o **Dejar pendiente**. mock-pay no usa tarjetas de prueba: el resultado se elige con esos tres botones (ver [`docs/contracts/mock-pay.md`](docs/contracts/mock-pay.md#checkout)).
4. Volvés a tip-web, que consulta el estado hasta que llega el webhook. En el backoffice, "Propinas" y "Resumen" muestran el resultado.

### Modos de prueba de mock-pay

Se prenden con variables, sin editar el compose. Cada una vale por defecto `false` y `0`:

| Variable | Efecto |
| --- | --- |
| `MOCKPAY_WEBHOOK_DUPLICATE=true` | Cada evento se envía dos veces: prueba la idempotencia. |
| `MOCKPAY_WEBHOOK_DELAY_SECONDS=30` | El primer envío del webhook se demora 30 s: la pantalla de resultado queda en "pendiente". |

```bash
MOCKPAY_WEBHOOK_DUPLICATE=true docker compose up
```

```powershell
$env:MOCKPAY_WEBHOOK_DUPLICATE = 'true'; docker compose up
```

También podés escribirlas en `.env` (agregá la línea a mano; no están en `.env.example` porque `npm run env:local` rellena con bytes aleatorios cada clave vacía de ese archivo). El panel de mock-pay muestra los modos activos y las entregas con sus reintentos.

### Reiniciar los datos

```bash
docker compose down -v   # borra el volumen: base vacía, el seed vuelve a correr
```

### Trabajar sin Docker

`npm run dev` no alcanza por sí solo: ningún servicio lee `.env`, así que los backends no arrancan sin sus variables. Para tocar solo tip-web existe un bff falso, `npm run dev:fake-bff -w @propina/tip-web`. Detalle en [Desarrollo local](docs/architecture.md#desarrollo-local).

## Variables por servicio

Cada servicio valida su configuración al arrancar y no sube si falta una obligatoria. Resumen (la tabla completa, con ejemplos y los valores de Railway, está en [`docs/configuration.md`](docs/configuration.md)):

| Servicio | Variables |
| --- | --- |
| api | `DATABASE_URL`, `INTERNAL_API_TOKEN`, `MOCKPAY_API_URL`, `MOCKPAY_API_KEY`, `MOCKPAY_WEBHOOK_SECRET`, `WEBHOOK_NOTIFICATION_URL`, `TIP_WEB_PUBLIC_URL`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` |
| bff | `API_INTERNAL_URL`, `INTERNAL_API_TOKEN`, `SESSION_SECRET`, `SESSION_TTL_SECONDS`, `CORS_ORIGINS`, `TIP_WEB_PUBLIC_URL`, `TRUST_PROXY_HOPS`, `COOKIE_SECURE` |
| tip-web, backoffice-web | `BFF_INTERNAL_URL` |
| mock-pay | `DATABASE_URL`, `MOCKPAY_API_KEY`, `MOCKPAY_WEBHOOK_SECRET`, `MOCKPAY_PUBLIC_URL`, `MOCKPAY_PAYMENT_TTL_SECONDS`, `MOCKPAY_WEBHOOK_DUPLICATE`, `MOCKPAY_WEBHOOK_DELAY_SECONDS`, `MOCKPAY_PANEL_PASSWORD` |

Todos: `PORT`, `NODE_ENV`, `LOG_LEVEL`. Los intervalos de conciliación (`RECONCILE_*` en `configuration.md`) todavía no se leen en el código ([#30](https://github.com/agusbarzola097-creator/propina-qr/issues/30)). Los secretos nunca van a git: `.env.example` solo lista las claves.

## Tests

```bash
npm ci
npm test            # sin Docker: la api prueba sobre PGlite (ADR 0006)
npm run lint
npm run format:check
npm run typecheck
```

`npm test` corre **782 tests** (api 216, backoffice-web 187, bff 157, mock-pay 125, tip-web 92, bff-contract 5). Los e2e con Playwright contra el stack de Docker se corren con `npm run test:e2e`; las instrucciones van en [`e2e/README.md`](e2e/README.md) (llega con [#8](https://github.com/agusbarzola097-creator/propina-qr/issues/8)).

**CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) corre en cada PR y en cada push a `main`: `npm ci`, lint, `format:check`, typecheck, `npm test` y build. Una vez por semana corre además `npm audit` de las dependencias de producción.

Qué prueba cada requisito, con tests representativos:

| Requisito | Tests |
| --- | --- |
| Totales y resumen | [`get-summary.use-case.test.ts`](apps/api/src/features/reporting/domain/use-cases/get-summary.use-case.test.ts), [`pg-summary.repository.test.ts`](apps/api/src/features/reporting/data/repositories/pg-summary.repository.test.ts), [`routes.test.ts`](apps/api/src/features/reporting/api/routes.test.ts) |
| Transiciones de estado | [`tip.entity.test.ts`](apps/api/src/features/tips/domain/tip.entity.test.ts), [`payment.entity.test.ts`](apps/mock-pay/src/features/payments/domain/entities/payment.entity.test.ts) |
| Validación de montos | [`tip-amount.rule.test.ts`](apps/api/src/features/tips/checkout/domain/tip-amount.rule.test.ts), [`amount.test.ts`](apps/tip-web/src/features/tip-form/lib/amount.test.ts) |
| Integración del webhook (firma, idempotencia, orden) | [`routes.test.ts`](apps/api/src/features/tips/settlement/api/routes.test.ts), [`webhook-signature.test.ts`](apps/api/src/features/tips/settlement/api/webhook-signature.test.ts), [`receive-payment-webhook.use-case.test.ts`](apps/api/src/features/tips/settlement/domain/use-cases/receive-payment-webhook.use-case.test.ts), [`routes.test.ts` del bff](apps/bff/src/features/mock-pay-webhook/api/routes.test.ts) |
| Envío y reintentos del webhook (mock-pay) | [`webhooks.integration.test.ts`](apps/mock-pay/src/features/webhooks/webhooks.integration.test.ts), [`dispatch-webhooks.use-case.test.ts`](apps/mock-pay/src/features/webhooks/domain/dispatch-webhooks.use-case.test.ts), [`delivery-retry.entity.test.ts`](apps/mock-pay/src/features/webhooks/domain/delivery-retry.entity.test.ts) |
| Conciliación | [`reconciliation.test.ts`](apps/api/src/features/tips/settlement/reconciliation.test.ts), [`reconcile-pending-tips.use-case.test.ts`](apps/api/src/features/tips/settlement/domain/use-cases/reconcile-pending-tips.use-case.test.ts) |

## Despliegue

Los cinco servicios y las dos bases salen del mismo repo en Railway; cada servicio se construye con su `apps/<servicio>/railway.json`. La guía paso a paso está en [`docs/deploy-railway.md`](docs/deploy-railway.md), y la topología y el porqué en [`docs/architecture.md`](docs/architecture.md#railway).

## Contratos

Markdown, en [`docs/contracts/`](docs/contracts/). Cambiar uno es un cambio con su propio issue y con los dos lados a la vez.

| Contrato | Entre |
| --- | --- |
| [`bff-public.md`](docs/contracts/bff-public.md) | Frontends y bff (rutas, errores, rate limits, sesión). |
| [`bff-api.md`](docs/contracts/bff-api.md) | bff y api (incluye el webhook). |
| [`mock-pay.md`](docs/contracts/mock-pay.md) | api y mock-pay (pagos, checkout, webhooks, panel). |
| [`data-model.md`](docs/contracts/data-model.md) | Tablas de la api y de mock-pay. |

## Qué quedó afuera

- **Los bonus del desafío**: acceso del mozo o la moza, tiempo real en el backoffice, reembolsos, webhook en cola (BullMQ y Redis), entornos de PR en Railway, exportar CSV, monitoreo y propina como porcentaje de la cuenta. El plan priorizó el mínimo obligatorio ([`docs/plan.md`](docs/plan.md)).
- **Tarjetas de prueba**: el checkout de mock-pay elige el resultado con tres botones (Aprobar, Rechazar, Dejar pendiente).
- **Revocación de sesiones**: la sesión es una cookie firmada sin estado; el logout la borra del navegador, pero una copia robada sirve hasta que vence a las 8 h (ADR 0005). Rotar `SESSION_SECRET` las cierra todas.
- **Rate limit en memoria**: vale con una réplica, que es lo que se fija en Railway; con más, cada una contaría por separado.
- **Foto del personal**: solo por URL (`avatarUrl`); no hay subida de archivos.
- **Pendiente del primer deploy**: comprobar que `TRUST_PROXY_HOPS=1` da la IP real del cliente en los tres caminos (proxy del frontend, Server Component y llamada directa al bff); el chequeo está descrito en [`docs/architecture.md`](docs/architecture.md#llamadas-desde-el-navegador-y-sesión).
- **Issues abiertos**: [#20](https://github.com/agusbarzola097-creator/propina-qr/issues/20) reintento de pago con datos que cambiaron, [#21](https://github.com/agusbarzola097-creator/propina-qr/issues/21) concurrencia de la conciliación sobre Postgres real, [#22](https://github.com/agusbarzola097-creator/propina-qr/issues/22) log del motivo de una llamada HTTP fallida, [#23](https://github.com/agusbarzola097-creator/propina-qr/issues/23) fecha mínima en los filtros, [#29](https://github.com/agusbarzola097-creator/propina-qr/issues/29) raíz de tip-web, [#30](https://github.com/agusbarzola097-creator/propina-qr/issues/30) intervalos de conciliación por variable.

## Estructura del repo

```
apps/
  tip-web/  backoffice-web/  bff/  api/  mock-pay/   un Dockerfile y un railway.json cada uno
packages/
  config/          tsconfig, ESLint y Prettier compartidos
  bff-contract/    esquemas Zod del contrato público y el proxy forward()
  design-tokens/   tokens de diseño (CSS)
docker/            init de Postgres para local
docker-compose.yml stack local
scripts/           env-local.mjs y hooks de git
docs/              desafío, plan, arquitectura, ADR, contratos, configuración, despliegue, diseño
```

Las reglas de qué paquete puede importar a cuál están en [`docs/architecture.md`](docs/architecture.md#monorepo-y-paquetes-compartidos).
