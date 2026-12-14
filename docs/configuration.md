# Configuración

Variables de entorno por servicio. Cada servicio las lee en `core/config` (en los frontends, en `shared/bff`) y no arranca si falta una obligatoria. En Railway se cargan en cada servicio; en local, los secretos vienen de `.env` (generado con `npm run env:local`) y el resto está en `docker-compose.yml`. Ningún valor real va a git: la columna Ejemplo muestra solo la forma.

La columna Railway indica qué poner allí cuando es una variable de referencia; vacía significa un valor cargado a mano. "Secreto" marca lo que nunca se loguea ni se commitea.

Además, cada servicio lleva en Railway `RAILWAY_DOCKERFILE_PATH=apps/<servicio>/Dockerfile`, que elige su Dockerfile, y la api y mock-pay `RAILWAY_HEALTHCHECK_TIMEOUT_SEC=300`. Las lee Railway, no el código ([`deploy-railway.md`](deploy-railway.md)).

## Todos los servicios

| Variable | Para qué | Ejemplo | Railway |
| --- | --- | --- | --- |
| `PORT` | Puerto en el que escucha. | `8080` | `8080` fijo, para que las referencias `${{<servicio>.PORT}}` sean estables |
| `NODE_ENV` | `production` apaga logs de desarrollo. | `production` | |
| `LOG_LEVEL` | Nivel de pino (solo backends). | `info` | |

## api

| Variable | Para qué | Ejemplo | Railway |
| --- | --- | --- | --- |
| `DATABASE_URL` | Secreto. Base de la api. | `postgres://<usuario>:<clave>@<host>:5432/<base>` | Cadena directa de Neon de la base `propina`, pegada a mano (ADR 0007) |
| `INTERNAL_API_TOKEN` | Secreto. Token que el bff manda en `X-Internal-Token`. | `<32+ bytes aleatorios, base64url>` | El mismo valor en api y bff, o `${{shared.INTERNAL_API_TOKEN}}` si se crea como variable compartida |
| `MOCKPAY_API_URL` | Base de la API de mock-pay. | `https://<dominio-de-mock-pay>` | `https://${{mock-pay.RAILWAY_PUBLIC_DOMAIN}}` |
| `MOCKPAY_API_KEY` | Secreto. `Authorization: Bearer` hacia mock-pay. | `<api key de mock-pay>` | `${{mock-pay.MOCKPAY_API_KEY}}` |
| `MOCKPAY_WEBHOOK_SECRET` | Secreto. Verificación HMAC del webhook. | `<secreto de webhook de mock-pay>` | `${{mock-pay.MOCKPAY_WEBHOOK_SECRET}}` |
| `WEBHOOK_NOTIFICATION_URL` | `notification_url` que se manda al crear el pago. | `https://<dominio-del-bff>/webhooks/mock-pay` | `https://${{bff.RAILWAY_PUBLIC_DOMAIN}}/webhooks/mock-pay` |
| `TIP_WEB_PUBLIC_URL` | Base del `return_url` (`/resultado/{tipId}`). | `https://<dominio-de-tip-web>` | `https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}}` |
| `RECONCILE_INTERVAL_SECONDS` | Frecuencia de la conciliación, en segundos (entero, 1 a 3600). Por defecto `60`. | `60` | |
| `RECONCILE_PENDING_AFTER_SECONDS` | Antigüedad desde la que se concilia un `pending`, en segundos (entero, 1 a 86400). Por defecto `900`. | `900` | |
| `SEED_ADMIN_EMAIL` | Email del admin que crea el seed si no hay ninguno. Por defecto `admin@example.com`; en Railway se deja sin definir. | `admin@example.com` | |
| `SEED_ADMIN_PASSWORD` | Secreto. Su contraseña (se guarda solo el hash argon2id). | `<contraseña de prueba>` | |

## bff

| Variable | Para qué | Ejemplo | Railway |
| --- | --- | --- | --- |
| `API_INTERNAL_URL` | Base de la api por la red privada. | `http://<host-privado-de-api>:8080` | `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}` |
| `INTERNAL_API_TOKEN` | Secreto. Se manda en `X-Internal-Token`. | `<32+ bytes aleatorios, base64url>` | El mismo valor en api y bff, o `${{shared.INTERNAL_API_TOKEN}}` si se crea como variable compartida |
| `SESSION_SECRET` | Secreto. Firma de la cookie de sesión. Admite dos valores separados por coma para rotar (firma con el primero). Cambiarlo cierra todas las sesiones. | `<32+ bytes aleatorios, base64url>` | |
| `SESSION_TTL_SECONDS` | Vida de la sesión, entero de 1 a 86400. Una cookie firmada que dure más que esto se rechaza. | `28800` | |
| `CORS_ORIGINS` | Orígenes permitidos, separados por coma. Cada uno es `esquema://host[:puerto]`, sin ruta ni barra final. | `https://<dominio-de-tip-web>,https://<dominio-de-backoffice>` | `https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}},https://${{backoffice-web.RAILWAY_PUBLIC_DOMAIN}}` |
| `TIP_WEB_PUBLIC_URL` | Base de la URL que codifica el QR y de `tipUrl`. | `https://<dominio-de-tip-web>` | `https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}}` |
| `TRUST_PROXY_HOPS` | Saltos de proxy confiables para calcular la IP del cliente (por defecto `1`, el borde de Railway). `0` donde nada va delante del bff, como en compose: así nadie fija su IP con `X-Forwarded-For`. | `1` | |
| `COOKIE_SECURE` | `true` (por defecto) o `false`. Atributo `Secure` de la cookie de sesión. Solo se apaga donde el stack se sirve por `http`, como el compose local; Safari descarta una cookie `Secure` en `http://localhost`. | `true` | |
| `HOST` | Interfaz en la que escucha. | `::` (por defecto: IPv4 e IPv6) | |

## tip-web y backoffice-web

| Variable | Para qué | Ejemplo | Railway |
| --- | --- | --- | --- |
| `BFF_INTERNAL_URL` | Base del bff por la red privada, para el proxy `/api/*` y las lecturas server-side. Se lee en tiempo de ejecución, no al compilar. | `http://<host-privado-del-bff>:8080` | `http://${{bff.RAILWAY_PRIVATE_DOMAIN}}:${{bff.PORT}}` |
| `HOSTNAME` | Interfaz del servidor standalone de Next. | `0.0.0.0` | |

## mock-pay

| Variable | Para qué | Ejemplo | Railway |
| --- | --- | --- | --- |
| `DATABASE_URL` | Secreto. Base propia de mock-pay. | `postgres://<usuario>:<clave>@<host>:5432/<base>` | Cadena directa de Neon de la base `mockpay`, pegada a mano (ADR 0007) |
| `MOCKPAY_API_KEY` | Secreto. API key que acepta `POST/GET /v1/payments`. | `<32+ bytes aleatorios, base64url>` | |
| `MOCKPAY_WEBHOOK_SECRET` | Secreto. Clave del HMAC de los webhooks. | `<32+ bytes aleatorios, base64url>` | |
| `MOCKPAY_PUBLIC_URL` | Base del `checkout_url`. | `https://<dominio-de-mock-pay>` | `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `MOCKPAY_PAYMENT_TTL_SECONDS` | Vencimiento de un pago `pending`. | `900` | |
| `MOCKPAY_WEBHOOK_DUPLICATE` | `true`: cada evento se envía dos veces. | `false` | |
| `MOCKPAY_WEBHOOK_DELAY_SECONDS` | Demora del primer envío de cada evento; `30` es el modo demorado. | `0` | |
| `MOCKPAY_PANEL_PASSWORD` | Secreto. Contraseña del panel (HTTP Basic, usuario `admin`); vacía deja el panel abierto. | `<contraseña del panel>` | |

## Local

En `docker-compose.yml` las URLs apuntan a los nombres de servicio de compose (`http://api:8080`, `http://bff:8080`, `http://mock-pay:8080`), salvo las que abre el navegador: `MOCKPAY_PUBLIC_URL=http://localhost:8082` y `TIP_WEB_PUBLIC_URL=http://localhost:3000`. El bff corre con `NODE_ENV=production` pero sirve por `http://localhost`, así que compose fija `COOKIE_SECURE=false` (la cookie no lleva `Secure` y Safari la acepta) y `TRUST_PROXY_HOPS=0` (nada va delante del puerto 8080 publicado).

**Login del backoffice en local**: el email es `admin@example.com` (el valor por defecto de `SEED_ADMIN_EMAIL`, que compose acepta sobrescribir) y la contraseña es la `SEED_ADMIN_PASSWORD` aleatoria que `npm run env:local` escribió en `.env`. El seed crea el admin solo si `admin_users` está vacía, y el volumen de Postgres persiste: cambiar `.env` después no cambia la contraseña. Para que valga, `docker compose down -v` (borra los datos locales) y volver a levantar.

`MOCKPAY_WEBHOOK_DUPLICATE` y `MOCKPAY_WEBHOOK_DELAY_SECONDS` se pasan a mock-pay con `${VAR:-valor}` en compose (por defecto `false` y `0`); se prenden en el entorno o en `.env`, sin editar el compose. No están en `.env.example` porque `npm run env:local` rellena con bytes aleatorios toda clave vacía de ese archivo.
