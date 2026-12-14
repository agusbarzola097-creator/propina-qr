# Arquitectura

Cómo está armado Propina QR. El alcance está en `plan.md`; el porqué de cada decisión, con las alternativas descartadas, en `adr/`; la forma exacta de cada llamada en `contracts/`; las variables de entorno en `configuration.md`.

## Servicios

| Servicio | Qué hace | Datos propios | Dominio público |
| --- | --- | --- | --- |
| tip-web | Next.js. Página del QR (`/t/{codigo}`) y pantalla de resultado (`/resultado/{tipId}`). | Ninguno | Sí |
| backoffice-web | Next.js. Panel de administración. | Ninguno | Sí |
| bff | Fastify. Única puerta de los dos frontends: adapta respuestas, emite y verifica la sesión del backoffice, dibuja el QR y reenvía el webhook. Sin lógica de negocio ni base. | Ninguno: la sesión vive en la cookie | Sí |
| api | Fastify. Reglas de negocio: locales, personal, propinas, estados de pago, conciliación. Crea pagos en mock-pay y procesa sus webhooks. | Base `propina` en Neon (ADR 0007) | **No** |
| mock-pay | Fastify. Proveedor de pagos simulado, tratado como un tercero: API con API key, checkout, webhooks, panel. | Base propia `mockpay` en Neon (ADR 0004, ADR 0007) | Sí |

### Features por servicio

Cada backend sigue `fastify-architecture` (capas `domain/`, `data/`, `api/` por feature) con una adaptación: la base es PostgreSQL con Drizzle, no MongoDB. Las tablas Drizzle son los `data/models/*.model.ts`, los repositorios son `data/repositories/pg-*.repository.ts`, `core/database` tiene el cliente y el migrador, y las migraciones SQL que genera `drizzle-kit` viven en `apps/<servicio>/drizzle/`. **Cada tabla la escribe una sola feature**; un repositorio de lectura puede hacer joins con tablas de otra feature solo para mostrar datos (nombres).

| Servicio | Feature | Responsabilidad | Tablas que escribe |
| --- | --- | --- | --- |
| api | `auth` | Verificar credenciales de admin; seed del admin. | `admin_users` |
| api | `restaurants` | ABM de locales. | `restaurants` |
| api | `staff` | ABM de personal, generación de `publicCode`, consulta pública por código. | `staff` |
| api | `tips` | Crear propina y pago, estado público, aplicar actualizaciones de pago (webhook y conciliación). Se parte en dos sub-features: `checkout/` (crear la propina y el pago; su puerto `PaymentProviderRepository` lo implementa `checkout/data/http-payment-provider.client.ts`; el de personal, `TipStaffRepository`, lo implementa `PgTipStaffRepository`, un join de solo lectura sobre las tablas de `staff` y `restaurants`) y `settlement/` (aplicar el webhook y la conciliación; la conciliación consulta a mock-pay por su propio `PaymentProviderRepository`, implementado por `settlement/data/http-payment-provider.client.ts`). La verificación de firma está en `settlement/api/webhook-signature.ts`; la conciliación se cablea en `settlement/create-settlement.ts` y la dispara el scheduler de `core/scheduler`. | `tips`, `payment_events` |
| api | `reporting` | Listado de propinas y resumen. Solo lectura. | Ninguna |
| bff | `tipping` | Lo que usa tip-web: personal por código, crear propina, estado. | — |
| bff | `admin-session` | Login, logout, `me`. El códec de la cookie y el hook `requireAdmin` están en `core/auth`. | — |
| bff | `restaurants`, `staff`, `tips`, `summary` | Lo que usa el backoffice, una feature por pantalla del cliente. `staff` incluye el QR. | — |
| bff | `mock-pay-webhook` | Reenvío del webhook a la api (ADR 0003). | — |
| mock-pay | `payments` | API `/v1/payments`, páginas de checkout, confirmación, vencimiento. Al cambiar un estado escribe, en la misma transacción, el evento y sus entregas (outbox). | `payments`, `webhook_events`, `webhook_deliveries` (alta) |
| mock-pay | `webhooks` | Despachador: toma entregas vencidas, las envía firmadas y reprograma. | `webhook_deliveries` (intentos) |
| mock-pay | `panel` | Panel HTML de pagos y entregas. Solo lectura. | Ninguna |

El transporte hacia la api (URL privada, `X-Internal-Token`, timeout, `X-Request-Id`) está en `core/http` del bff; cada feature del bff declara en su `domain/repositories` solo las llamadas que hace.

Los frontends siguen `nextjs-architecture`. tip-web tiene las features `tip-form` y `tip-result`; backoffice-web, `auth`, `restaurants`, `staff`, `tips` y `summary` (sus rutas las fija el diseño). En los dos, `src/shared/bff/` es el transporte server-side al BFF y `src/app/api/[...path]/route.ts` el proxy same-origin (ver [Llamadas desde el navegador](#llamadas-desde-el-navegador-y-sesión)). Un solo idioma, `es`, con el patrón de diccionario tipado.

## Diagrama

```mermaid
flowchart LR
  nav["Navegador"]
  subgraph railway["Proyecto de Railway"]
    tw["tip-web"]
    bo["backoffice-web"]
    bff["bff"]
    api["api (sin dominio público)"]
    mp["mock-pay"]
  end
  subgraph neon["Neon (Postgres administrado)"]
    pg[("Base propina")]
    pgm[("Base mockpay")]
  end
  nav -->|"HTTPS"| tw
  nav -->|"HTTPS"| bo
  nav -->|"HTTPS: checkout"| mp
  tw -->|"/api/* por red privada"| bff
  bo -->|"/api/* por red privada, con cookie"| bff
  bff -->|"http://api.railway.internal:8080 + X-Internal-Token"| api
  api -->|"TLS"| pg
  api -->|"HTTPS /v1/payments, Bearer API key"| mp
  mp -->|"TLS"| pgm
  mp -->|"HTTPS POST /webhooks/mock-pay (firmado)"| bff
```

El bff reenvía el webhook a la api por la misma flecha privada que usa para todo lo demás.

## Flujo de pago

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant TW as tip-web
  participant B as bff
  participant A as api
  participant MP as mock-pay
  N->>TW: GET /t/{codigo}
  TW->>B: GET /tip/staff/{codigo}
  B->>A: GET /v1/staff/by-code/{codigo}
  A-->>TW: personal y local (vía bff)
  N->>TW: POST /api/tip/tips (Idempotency-Key del formulario)
  TW->>B: POST /tip/tips
  B->>A: POST /v1/tips
  A->>A: INSERT tip pending
  A->>MP: POST /v1/payments (Bearer, Idempotency-Key: tip-{tipId})
  MP-->>A: 201 { id, checkout_url }
  A->>A: guarda provider_payment_id y checkout_url
  A-->>N: 201 { tipId, checkoutUrl } (vía bff y tip-web)
  N->>MP: GET /checkout/{id}
  N->>MP: POST /checkout/{id}/confirm (aprobar)
  MP->>MP: approved + evento + entrega, en una transacción
  MP-->>N: 303 a return_url?payment_id=...
  N->>TW: GET /resultado/{tipId}
  loop cada 2 s hasta un estado final
    N->>TW: GET /api/tip/tips/{tipId}
    TW->>B: GET /tip/tips/{tipId}
    B->>A: GET /v1/tips/{tipId}
    A-->>N: status (vía bff y tip-web)
  end
  MP->>B: POST /webhooks/mock-pay (X-MockPay-Signature)
  B->>A: POST /webhooks/mock-pay (cuerpo intacto + X-Internal-Token)
  A->>A: verifica HMAC, luego en una transacción: payment_event + tip approved
  A-->>MP: 204 (vía bff)
```

- El webhook es la fuente de verdad. La pantalla de resultado nunca lee `payment_id` de la URL: consulta el estado por `tipId`. `approved` solo llega por webhook válido o por conciliación (`GET /v1/payments/{id}`).
- El webhook puede llegar antes o después de que el navegador vuelva; la pantalla muestra `pending` mientras tanto.
- La api no mantiene una transacción abierta durante la llamada a mock-pay: inserta la propina, llama, y actualiza. Si mock-pay falla, responde 502 y la propina queda `pending` sin pago; reintentar con la misma `Idempotency-Key` del formulario retoma esa propina.

## Estados de una propina

```mermaid
stateDiagram-v2
  [*] --> pending: POST /v1/tips
  pending --> approved: webhook o conciliación con approved
  pending --> rejected: webhook o conciliación con rejected
  pending --> expired: webhook o conciliación con expired, o sin pago a los 15 min
  approved --> [*]
  rejected --> [*]
  expired --> [*]
```

- La regla vive en la entidad `Tip` de `tips/domain`: solo `pending` cambia, y solo a un estado final. Un estado final no cambia nunca más; un evento que llega después se guarda en `payment_events` y no toca la propina.
- `paid_at` se completa solo en `approved`, con el momento en que la api registra la aprobación.
- La escritura es condicional (`UPDATE ... WHERE id = $1 AND status = 'pending'`), así un webhook y la conciliación que corren a la vez no se pisan.

## Idempotencia

| Riesgo | Defensa |
| --- | --- |
| Doble clic en "Pagar propina" | tip-web manda un `Idempotency-Key` (UUID generado al cargar el formulario y regenerado si cambian los valores). La api lo guarda único en `tips.idempotency_key`: misma clave y mismo cuerpo devuelven la misma propina y el mismo `checkoutUrl`; misma clave con otro cuerpo, 422. |
| La api reintenta crear el pago (timeout, reintento del cliente) | La api manda `Idempotency-Key: tip-{tipId}` a mock-pay: una propina tiene a lo sumo un pago. |
| Webhook repetido (reintento o modo duplicado) | `payment_events.provider_event_id` es único; la inserción usa `ON CONFLICT DO NOTHING` y, si no insertó, la api responde 204 sin tocar nada. |
| Webhook tardío sobre un estado final | Estados finales inmutables (ver arriba). |
| Doble envío del formulario de checkout | mock-pay solo transiciona un pago `pending`; una segunda confirmación redirige sin cambiar nada ni emitir otro evento. |

Formas y códigos: `contracts/bff-public.md` (`POST /tip/tips`), `contracts/mock-pay.md` (semántica de `Idempotency-Key`), `contracts/data-model.md` (restricciones únicas).

## Tareas periódicas sin Redis

No hay Redis en el alcance mínimo, así que las tareas periódicas corren dentro del proceso con un intervalo (`core/scheduler`: un `setInterval` que no solapa ejecuciones, arranca en `onReady` y se detiene en `onClose`) y guardan todo su estado en la base. Cada tarea **reclama** sus filas con un lease atómico antes de trabajar:

```sql
UPDATE ... SET <lease> = now() + interval '...'
WHERE id IN (SELECT id ... WHERE <vencida> FOR UPDATE SKIP LOCKED LIMIT n)
RETURNING ...
```

y hace la llamada HTTP fuera de la transacción. Con una réplica alcanza; con dos tampoco se duplicaría trabajo, pero las réplicas se fijan en 1 (ver Railway).

| Servicio | Tarea | Cada | Qué hace |
| --- | --- | --- | --- |
| api | Conciliación | 60 s (`RECONCILE_INTERVAL_SECONDS`) | Reclama propinas `pending` con `created_at` de más de 15 min (`RECONCILE_PENDING_AFTER_SECONDS`) y `next_reconcile_at` vencido (lease de 500 s: el doble del peor lote, 50 propinas × 5 s de timeout, así otra réplica no la reclama a mitad de una corrida). Sin pago: pasa a `expired`. Con pago: `GET /v1/payments/{id}`; si el estado es final, lo aplica igual que el webhook y guarda un `payment_event` de tipo `reconciliation` con `provider_event_id = reconcile:{paymentId}:{status}`; si sigue `pending`, espera al próximo lease. Un error se loguea y se reintenta con el lease. |
| mock-pay | Despacho de webhooks | 2 s | Reclama entregas `pending` con `next_attempt_at` vencido (lease de 30 s), envía, y registra código, intentos y próximo intento según el calendario de `contracts/mock-pay.md`. |
| mock-pay | Vencimiento | 30 s | Pasa a `expired` los pagos `pending` con `expires_at` vencido y escribe su evento y entregas en la misma transacción. |

## Llamadas desde el navegador y sesión

Decisión y alternativas: ADR 0005. Cómo funciona:

- **El navegador nunca llama al bff directamente.** Cada frontend expone `/api/*` en su propio origen con un Route Handler (`app/api/[...path]/route.ts`) que reenvía al bff por la red privada (`BFF_INTERNAL_URL`), con la función `forward` de `packages/bff-contract`. Reenvía método, cuerpo, `Content-Type`, `Cookie`, `Idempotency-Key`, `X-Forwarded-For` y `X-Request-Id`, y devuelve estado, cuerpo, `Content-Type`, `Content-Disposition`, `Retry-After`, `Cache-Control` y `Set-Cookie`. Se usa un Route Handler y no `rewrites()` de `next.config` porque esos destinos se fijan al compilar, y la URL del bff se lee en tiempo de ejecución.
- Las lecturas de Server Components llaman al bff directo desde `shared/bff`, reenviando la cookie entrante.
- **Sesión**: cookie `pq_session` firmada con HMAC-SHA256 (`@fastify/cookie`, `SESSION_SECRET`), sin estado en el servidor, emitida por el bff. Como pasa por el proxy, el navegador la guarda como cookie de primera parte del dominio del backoffice: `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800`, sin `Domain`. Verificarla no hace ninguna llamada de red. Contenido y comportamiento: `contracts/bff-public.md`.
- **CSRF**: `SameSite=Lax` impide que otro sitio mande la cookie en un POST, y el bff exige `Content-Type: application/json` en toda mutación con cuerpo de `/admin/*`.
- **Guard del backoffice**: `proxy.ts` redirige a login si no hay cookie; la autoridad es el 401 del bff, que también redirige a login.
- **IP del cliente para el rate limit**: el borde de Railway agrega la IP real a `X-Forwarded-For`, el proxy del frontend la reenvía sin tocar, y el bff usa `trustProxy` con `TRUST_PROXY_HOPS` saltos (1 en Railway; 0 en compose, donde nada va delante del puerto publicado y `X-Forwarded-For` lo manda cualquiera). Las llamadas directas al dominio público del bff atraviesan el mismo borde, así que el cálculo debería ser igual. **Comprobación del primer deploy**: loguear `request.ip` en tres casos (una petición a través del proxy del frontend, una lectura de Server Component y una llamada directa al dominio del bff) y confirmar que en los tres es la IP real del cliente y no la del proxy ni la del borde, es decir, que el borde agrega la IP real al final de `X-Forwarded-For`. Si no, corregir `TRUST_PROXY_HOPS` antes de confiar en el rate limit.
- **CORS** en el bff: solo los orígenes de los dos frontends, sin credenciales. Con el proxy ningún navegador lo necesita, pero limita a cualquier otro origen que intente llamar al dominio público.

## QR

Lo dibuja el **bff**, en `GET /admin/staff/{id}/qr`: pide el personal a la api, arma la URL `${TIP_WEB_PUBLIC_URL}/t/{publicCode}` y la renderiza con la librería `qrcode` en PNG o SVG. Es presentación y conocimiento de rutas del frontend, no regla de negocio, así que la api no necesita saber la URL pública de tip-web para esto. Formato exacto: `contracts/bff-public.md`.

## Monorepo y paquetes compartidos

```
apps/
  tip-web/  backoffice-web/  bff/  api/  mock-pay/
    Dockerfile  package.json  src/
packages/
  config/          tsconfig base, configuración de ESLint (flat) y Prettier
  bff-contract/    esquemas Zod y tipos de contracts/bff-public.md, y forward() del proxy
  design-tokens/   theme.css con el bloque @theme de Tailwind (design/tokens.md), solo CSS
docker/postgres-init.sql
docker-compose.yml
scripts/
docs/
```

- `packages/config` lo importan todos.
- `packages/design-tokens` lo importan solo los dos frontends: es CSS, sin código, así los dos usan los mismos colores, tamaños y radios. Los componentes (`Button`, `Field`...) viven en el `src/shared/ui/` de cada frontend.
- `packages/bff-contract` lo importan el bff (para definir sus rutas con los mismos esquemas) y los dos frontends (para validar respuestas). `forward()` usa `Request` y `Response` estándar, sin importar Next.
- **Prohibido**: que la api o mock-pay importen `bff-contract`; cualquier paquete compartido entre la api y mock-pay salvo `config`; un paquete con código de dominio; un `packages/shared` o `utils`. El contrato bff ↔ api no es un paquete: cada lado escribe sus esquemas desde `contracts/bff-api.md`, como con un servicio de otro equipo. Como npm workspaces sube todos los paquetes a `node_modules`, la prohibición la hace cumplir ESLint (`no-restricted-imports` en api y mock-pay), no el `package.json`.

## Desarrollo local

- **Todo**: `npm run env:local` (genera `.env` en la raíz con secretos aleatorios; `.env.example` lista las claves vacías) y `docker compose up --build`. Levanta un Postgres con dos bases (`propina` y `mockpay`, cada una con su usuario, creadas por `docker/postgres-init.sql`) y los cinco servicios, cada uno con su `Dockerfile` y contexto en la raíz. La configuración no secreta (URLs, puertos) está en `docker-compose.yml`; los secretos vienen de `.env`.
- **Recarga por servicio**: `npm run dev` levanta los cinco servicios en paralelo, pero ningún servicio lee `.env` y los backends exigen sus variables, así que solo arranca con las variables exportadas a mano y un Postgres propio. Para trabajar solo en tip-web sin backend, usá el bff falso, que escucha en el puerto 4010 (`FAKE_BFF_PORT`) y simula las rutas `/tip/*` (`apps/tip-web/dev/fake-bff.ts`). No uses `npm run dev` de la raíz: usa `concurrently -k`, así que se cae todo apenas un servicio falla por su configuración. Después de `npm ci` y `npm run build:contract` (esos comandos no compilan `@propina/bff-contract` solos), en una terminal `npm run dev:fake-bff -w @propina/tip-web` y, en otra, tip-web solo con `BFF_INTERNAL_URL=http://localhost:4010` (bash: `BFF_INTERNAL_URL=http://localhost:4010 npm run dev -w @propina/tip-web`; PowerShell: `$env:BFF_INTERNAL_URL='http://localhost:4010'; npm run dev -w @propina/tip-web`). El camino soportado es el de compose.
- Puertos en el host: tip-web 3000, backoffice-web 3001, bff 8080, api 8081, mock-pay 8082, Postgres 5432. Dentro de la red de compose cada servicio escucha en su `PORT`.
- Que mock-pay tenga su propia base en el mismo contenedor es solo local; desplegado, es otra base en Neon (ADR 0004, ADR 0007).
- Las migraciones corren al arrancar cada servicio con base (ver abajo), así que levantar el stack ya deja el esquema al día. El seed del admin, dos locales y cuatro personas corre al arrancar la api si no hay ningún admin.
- Los tests de repositorios y de rutas de la api corren sobre PGlite (Postgres en WASM, sin Docker) con las mismas migraciones; ver `docs/adr/0006-tests-con-pglite.md`.

## Railway

Un proyecto, un entorno `production`, deploy automático al mergear a `main`. Paso a paso para montarlo: [`deploy-railway.md`](deploy-railway.md).

| Servicio | Dockerfile (`RAILWAY_DOCKERFILE_PATH`) | Watch paths | Dominio público | Healthcheck |
| --- | --- | --- | --- | --- |
| tip-web | `apps/tip-web/Dockerfile` | `/apps/tip-web/**`, `/packages/config/**`, `/packages/bff-contract/**`, `/packages/design-tokens/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` | Sí | `/health` |
| backoffice-web | `apps/backoffice-web/Dockerfile` | `/apps/backoffice-web/**`, `/packages/config/**`, `/packages/bff-contract/**`, `/packages/design-tokens/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` | Sí | `/health` |
| bff | `apps/bff/Dockerfile` | `/apps/bff/**`, `/packages/config/**`, `/packages/bff-contract/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` | Sí | `/health` |
| api | `apps/api/Dockerfile` | `/apps/api/**`, `/packages/config/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` | **No** | `/health` |
| mock-pay | `apps/mock-pay/Dockerfile` | `/apps/mock-pay/**`, `/packages/config/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` | Sí | `/health` |
| Base `propina` (api) | Neon, `eu-central-1` | — | Fuera de Railway, por TLS | — |
| Base `mockpay` (mock-pay) | Neon, `eu-central-1` | — | Fuera de Railway, por TLS | — |

Las bases están en Neon y no en Railway porque el plan gratis de Railway admite cinco recursos; la configuración de cada servicio se carga a mano porque Railway ya no lee `railway.json` en servicios nuevos (ADR 0007).

- **Root directory**: la raíz del repo en los cinco servicios. Con npm workspaces el build necesita el `package-lock.json` raíz y `packages/`, que un root directory `apps/<servicio>` dejaría afuera. Lo que aísla cada servicio es su Dockerfile (elegido con `RAILWAY_DOCKERFILE_PATH`) y sus watch paths, cargados a mano en Settings; los comandos de build y de arranque de Railway quedan vacíos para que mande el Dockerfile. Un cambio en el `package.json` o el lockfile de la raíz, o en `.dockerignore`, redespliega todo, y está bien.
- **Red privada**: todos los Fastify escuchan en `::` (IPv4 e IPv6) y en `PORT=8080`. El bff llama a la api por `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}`; los frontends al bff por `http://${{bff.RAILWAY_PRIVATE_DOMAIN}}:${{bff.PORT}}`. La red privada no existe durante el build, así que nada la usa al compilar.
- **Variables de referencia**: las URLs públicas con `${{<servicio>.RAILWAY_PUBLIC_DOMAIN}}`; los secretos de mock-pay que usa la api con `${{mock-pay.MOCKPAY_API_KEY}}` y `${{mock-pay.MOCKPAY_WEBHOOK_SECRET}}`. Las `DATABASE_URL` son las cadenas de conexión directas de Neon (sin pooler), pegadas a mano. Tabla completa: `configuration.md`.
- **La api llama a mock-pay por su dominio público** (HTTPS), como llamaría a un proveedor real. Es más lento que la red privada, pero mantiene la premisa de tercero.
- **Migraciones**: cada servicio con base corre el migrador de Drizzle antes de `listen`. Si una migración falla, el proceso termina, el healthcheck nunca pasa y Railway deja activo el deploy anterior. Es el mismo mecanismo en compose y en Railway; con una réplica no hay carrera entre migradores.
- **Réplicas**: 1 por servicio. El rate limit del bff está en memoria y las tareas periódicas corren en proceso; escalar el bff pide un store compartido para el rate limit.

## Salud y logs

- `GET /health` en los cinco servicios, sin autenticación y sin rate limit. Responde `200 { "status": "ok" }`. La api y mock-pay hacen además `SELECT 1` y responden `503 { "status": "unavailable" }` si la base no contesta. El bff no consulta a la api, para que una caída de la api no tumbe su deploy.
- Logs JSON con el logger de Fastify (pino), con `X-Request-Id` generado en el bff (o recibido del proxy) y propagado a la api. Se redactan `authorization`, `cookie`, `set-cookie`, `x-internal-token`, `x-mockpay-signature`, `password` e `idempotency-key`; nunca se loguea un cuerpo de request completo.
