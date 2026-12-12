# Desplegar en Railway

Guía paso a paso para dejar los cinco servicios andando en Railway. No hace falta saber Railway de antes: cada paso dice qué tocar y por qué. Lo que se decidió y por qué está en [`architecture.md`](architecture.md#railway); el detalle de cada variable, en [`configuration.md`](configuration.md).

**Qué vas a armar**: un proyecto con un entorno `production`, dos bases Postgres y cinco servicios (tip-web, backoffice-web, bff, api, mock-pay). Todos salen del mismo repo de GitHub. Cada servicio sabe cómo construirse por su archivo `apps/<servicio>/railway.json`, que ya está en el repo.

**Idea clave**: una _variable de referencia_ como `${{Postgres.DATABASE_URL}}` es un atajo: Railway la reemplaza por el valor real de otro servicio. Así no copiás contraseñas ni direcciones a mano, y si algo cambia se actualiza solo.

## Antes de empezar

- Una cuenta de Railway con el repo de GitHub conectado (Railway pide permiso al crear el proyecto).
- Node instalado en tu máquina, solo para generar secretos (paso 4).
- Los nombres de los servicios y de las bases importan: las referencias los usan tal cual. Respetá mayúsculas y guiones: `tip-web`, `backoffice-web`, `bff`, `api`, `mock-pay`, `Postgres`, `Postgres-MockPay`.

## 1. Crear el proyecto

1. En Railway: **New Project** > **Deploy from GitHub repo** > elegí `propina-qr`.
2. Railway crea un servicio con el repo. Va a fallar o va a ser inútil porque no sabe cuál de los cinco es: es normal. Lo vamos a usar como `tip-web` en el paso 3.
3. El entorno se llama `production`. Dejalo así.

## 2. Agregar las dos bases

**Create** (o `+ New`) > **Database** > **Add PostgreSQL**, dos veces. Renombralas (Settings > nombre del servicio):

| Nombre exacto | La usa |
| --- | --- |
| `Postgres` | api |
| `Postgres-MockPay` | mock-pay |

Dos bases separadas porque mock-pay hace de proveedor externo y no debe ver los datos de la api. No les actives TCP proxy ni dominio público: solo se usan por la red privada.

## 3. Crear los cinco servicios

Para cada servicio: **Create** > **GitHub Repo** > `propina-qr` (el primero ya lo tenés del paso 1). Después, en el servicio, **Settings**:

| Campo | Valor |
| --- | --- |
| Nombre del servicio | el de la tabla de abajo |
| Root Directory | vacío o `/` (la raíz del repo; **no** `apps/<servicio>`, porque el build necesita el `package-lock.json` y `packages/`) |
| Config as Code > Railway Config File | la ruta de la tabla |
| Branch | `main` (con _Wait for CI_ activado si querés que espere a las pruebas) |

| Servicio | Railway Config File |
| --- | --- |
| `tip-web` | `/apps/tip-web/railway.json` |
| `backoffice-web` | `/apps/backoffice-web/railway.json` |
| `bff` | `/apps/bff/railway.json` |
| `api` | `/apps/api/railway.json` |
| `mock-pay` | `/apps/mock-pay/railway.json` |

Con eso Railway ya sabe: construir con el Dockerfile del servicio, redeployar solo cuando cambian sus carpetas (watch paths), esperar a `/health`, correr una réplica y reiniciar si se cae.

Los primeros deploys van a fallar porque faltan variables. Seguí con los pasos siguientes y redeployá al final.

## 4. Generar los secretos

Se generan en tu máquina y se pegan en Railway. **Nunca** van al repo ni a un chat. Cada uno con:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Corré el comando una vez por cada secreto de esta lista (cada uno distinto):

| Secreto | Dónde va |
| --- | --- |
| `INTERNAL_API_TOKEN` | variable compartida (paso 5) |
| `SESSION_SECRET` | bff |
| `MOCKPAY_API_KEY` | mock-pay |
| `MOCKPAY_WEBHOOK_SECRET` | mock-pay |

Además elegí dos contraseñas que vas a escribir vos: `SEED_ADMIN_PASSWORD` (la del admin del backoffice, la vas a usar para entrar) y `MOCKPAY_PANEL_PASSWORD` (la del panel de mock-pay; si queda vacía, el panel queda abierto). Guardalas en un gestor de contraseñas.

## 5. Variable compartida

En el proyecto: **Project Settings** > **Shared Variables** (entorno `production`) > agregá `INTERNAL_API_TOKEN` con el valor generado. Después, en `api` y en `bff`, hay que **compartirla**: en cada servicio, **Variables** > **Shared Variables** > _Add_ junto a `INTERNAL_API_TOKEN`. Con eso funciona la referencia `${{shared.INTERNAL_API_TOKEN}}` de abajo.

## 6. Dominios públicos

Los dominios tienen que existir **antes** de cargar las variables, porque varias referencias los usan (`RAILWAY_PUBLIC_DOMAIN` está vacío mientras el servicio no tenga dominio).

En **Settings** > **Networking** > **Generate Domain** de estos cuatro servicios; si pregunta el puerto, `8080`:

| Servicio | Dominio público |
| --- | --- |
| `tip-web` | Sí |
| `backoffice-web` | Sí |
| `bff` | Sí |
| `mock-pay` | Sí |
| `api` | **No. Nunca.** Solo se alcanza por la red privada |

## 7. Variables de cada servicio

En cada servicio: **Variables** > **Raw Editor**, pegá el bloque y reemplazá lo que está entre `<...>` por lo que generaste. Las cosas con `${{...}}` se pegan tal cual: Railway las resuelve.

`PORT=8080` va fijo en todos para que las referencias `${{api.PORT}}` y `${{bff.PORT}}` sean estables.

### mock-pay

```
PORT=8080
NODE_ENV=production
LOG_LEVEL=info
DATABASE_URL=${{Postgres-MockPay.DATABASE_URL}}
MOCKPAY_API_KEY=<secreto generado>
MOCKPAY_WEBHOOK_SECRET=<secreto generado>
MOCKPAY_PUBLIC_URL=https://${{RAILWAY_PUBLIC_DOMAIN}}
MOCKPAY_PANEL_PASSWORD=<contraseña del panel>
```

### api

```
PORT=8080
NODE_ENV=production
LOG_LEVEL=info
DATABASE_URL=${{Postgres.DATABASE_URL}}
INTERNAL_API_TOKEN=${{shared.INTERNAL_API_TOKEN}}
MOCKPAY_API_URL=https://${{mock-pay.RAILWAY_PUBLIC_DOMAIN}}
MOCKPAY_API_KEY=${{mock-pay.MOCKPAY_API_KEY}}
MOCKPAY_WEBHOOK_SECRET=${{mock-pay.MOCKPAY_WEBHOOK_SECRET}}
WEBHOOK_NOTIFICATION_URL=https://${{bff.RAILWAY_PUBLIC_DOMAIN}}/webhooks/mock-pay
TIP_WEB_PUBLIC_URL=https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}}
SEED_ADMIN_PASSWORD=<contraseña del admin>
```

La api llama a mock-pay por su dominio público (HTTPS), como llamaría a un proveedor de pagos real. Los dos secretos de mock-pay se copian por referencia: así hay un solo valor y no pueden desacordarse.

### bff

```
PORT=8080
NODE_ENV=production
LOG_LEVEL=info
API_INTERNAL_URL=http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}
INTERNAL_API_TOKEN=${{shared.INTERNAL_API_TOKEN}}
SESSION_SECRET=<secreto generado>
CORS_ORIGINS=https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}},https://${{backoffice-web.RAILWAY_PUBLIC_DOMAIN}}
TIP_WEB_PUBLIC_URL=https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}}
TRUST_PROXY_HOPS=1
```

### tip-web y backoffice-web

El mismo bloque en los dos:

```
PORT=8080
NODE_ENV=production
HOSTNAME=0.0.0.0
BFF_INTERNAL_URL=http://${{bff.RAILWAY_PRIVATE_DOMAIN}}:${{bff.PORT}}
```

`HOSTNAME` hay que ponerlo a mano: Railway lo rellena con el nombre del contenedor y Next lo usaría para elegir en qué interfaz escuchar.

### Cuidado con

- Una URL con `https://` va con `https://`; la red privada es `http://` (no hay HTTPS adentro).
- Los valores de `CORS_ORIGINS` no llevan `/` al final ni ruta.
- Cambiar `SESSION_SECRET` cierra todas las sesiones abiertas.

## 8. Orden de deploy

Las referencias a servicios que todavía no corrieron igual se resuelven (dominios y puertos ya existen), así que no hay un orden estricto. Para que el primer arranque sea limpio:

1. `Postgres` y `Postgres-MockPay` (en verde).
2. `mock-pay`: corre sus migraciones y queda en verde.
3. `api`: corre sus migraciones y el seed (un admin, dos locales, cuatro personas) y queda en verde.
4. `bff`.
5. `tip-web` y `backoffice-web`.

En cada servicio: **Deployments** > **Redeploy** (o el botón **Deploy** que aparece al cambiar variables). Desde ahora, cada merge a `main` redeploya solo los servicios cuyas carpetas cambiaron.

Si una migración falla, el servicio no arranca, el healthcheck nunca pasa y Railway deja activo el deploy anterior: mirá los logs del deploy fallido.

## 9. Comprobaciones del primer deploy

La salud se puede comprobar apenas los cinco servicios están en verde. El admin sembrado, el flujo completo y la IP del cliente necesitan las pantallas de tip-web (#6) y del backoffice (#7) en `main`: si todavía no están, los frontends muestran una página vacía y eso no es un error del deploy.

**Salud.** Con los dominios de cada servicio, cada uno tiene que responder `200 {"status":"ok"}`:

```bash
curl https://<dominio-de-tip-web>/health
curl https://<dominio-de-backoffice-web>/health
curl https://<dominio-del-bff>/health
curl https://<dominio-de-mock-pay>/health
```

La api no tiene dominio: su salud es que Railway muestre el deploy en verde (Railway le pega a `/health` por dentro), y que el bff pueda usarla en los pasos siguientes. Confirmá también que **la api no tiene dominio** en Settings > Networking.

**Admin sembrado.** Entrá a `https://<dominio-de-backoffice-web>` con `admin@example.com` (el valor por defecto de `SEED_ADMIN_EMAIL`) y `SEED_ADMIN_PASSWORD`. Tiene que mostrar los dos locales y las cuatro personas.

**Flujo completo.**

1. En el backoffice, abrí una persona y descargá su QR.
2. Abrí la URL del QR (tip-web, en el celular o en una ventana angosta).
3. Elegí un monto y pagá: te lleva al checkout de mock-pay (`https://<dominio-de-mock-pay>/...`).
4. Aprobá el pago. Volvés a tip-web en la pantalla de resultado, con el pago aprobado.
5. En el backoffice, la propina aparece como aprobada (el webhook llegó al bff y de ahí a la api).

**IP del cliente (rate limit).** La explicación está en [`architecture.md`](architecture.md#llamadas-desde-el-navegador-y-sesión): hay que confirmar que `request.ip` en el bff es la IP real del cliente en tres casos: una petición a través del proxy de un frontend, una lectura de Server Component y una llamada directa al dominio del bff. No hace falta tocar código: cada petición deja en los logs del bff en Railway una línea `incoming request` con `remoteAddress`, que es `request.ip` ya resuelto con `TRUST_PROXY_HOPS`. Hacé una petición de cada tipo y compará ese valor con tu IP pública. Si en algún caso aparece la IP de un proxy en lugar de la tuya, corregí `TRUST_PROXY_HOPS` antes de confiar en el rate limit.

## Si algo falla

| Síntoma | Qué mirar |
| --- | --- |
| El build falla y no encuentra `package-lock.json` | Root Directory debe ser la raíz del repo, no `apps/<servicio>` |
| `Dockerfile does not exist` | El _Railway Config File_ no apunta a `/apps/<servicio>/railway.json` |
| Healthcheck falla (_service unavailable_) | Falta una variable obligatoria o la migración falló: logs del deploy. Revisá también `PORT=8080` |
| `ENOTFOUND ...railway.internal` o `ECONNREFUSED` entre servicios | Referencia mal escrita, o el servicio de destino no tiene `PORT=8080`; los servicios tienen que escuchar en `::` (es el valor por defecto) |
| La URL del QR o el `return_url` salen vacías o con `https://` solo | Falta el dominio público de ese servicio (paso 6) antes de cargar las variables |
| CORS bloqueado | `CORS_ORIGINS` con barra final, o sin `https://` |
| El deploy se redespliega cuando no tocaste ese servicio | Normal si cambió `package.json` o `package-lock.json` de la raíz, `.dockerignore` o un paquete compartido; ver watch paths en `architecture.md` |
