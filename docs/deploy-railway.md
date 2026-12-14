# Desplegar en Railway

Guía paso a paso para dejar los cinco servicios andando en Railway, con las dos bases en Neon. No hace falta saber Railway de antes: cada paso dice qué tocar y por qué. El porqué de esta topología está en [`architecture.md`](architecture.md#railway) y en el [ADR 0007](adr/0007-bases-en-neon-y-railway-sin-config-as-code.md); el detalle de cada variable, en [`configuration.md`](configuration.md).

**Qué vas a armar**: un proyecto de Railway con un entorno `production` y cinco servicios (tip-web, backoffice-web, bff, api, mock-pay), todos salidos del mismo repo de GitHub, más un proyecto de Neon con dos bases (`propina` y `mockpay`).

**Por qué las bases van en Neon**: el plan gratis de Railway admite cinco recursos, y los cinco servicios ya los ocupan. Con el plan Hobby de Railway se pueden usar sus propios Postgres; cómo volver a eso está en el ADR 0007.

**Idea clave**: una _variable de referencia_ como `${{bff.RAILWAY_PUBLIC_DOMAIN}}` es un atajo: Railway la reemplaza por el valor real de otro servicio. Así no copiás direcciones a mano, y si algo cambia se actualiza solo.

## Antes de empezar

- Una cuenta de Railway con el repo de GitHub conectado (Railway pide permiso al crear el proyecto).
- Una cuenta de Neon (se puede entrar con GitHub).
- Una terminal para generar secretos (paso 5).
- Los nombres de los servicios importan, porque las referencias los usan tal cual: `tip-web`, `backoffice-web`, `bff`, `api`, `mock-pay`, en minúsculas y con guion.

## 1. Crear el proyecto y los servicios

1. En Railway: **New Project** > **Deploy from GitHub repo** > elegí `propina-qr`. Railway detecta el monorepo y propone un servicio por app (`@propina/api`, `@propina/bff`, etc.). Aceptalos.
2. Los primeros deploys van a fallar porque falta configuración. Es normal.
3. Renombrá cada servicio (tocá la tarjeta > **Settings** > nombre de arriba) a `tip-web`, `backoffice-web`, `bff`, `api` y `mock-pay`. Fijate bien cuál tarjeta abrís: el nombre propuesto dice qué app es.
4. El entorno se llama `production`. Dejalo así.

Si en lugar de eso creás los servicios uno por uno: **Create** > **GitHub Repo** > `propina-qr`, una vez por servicio, y los nombrás igual.

## 2. Configuración de cada servicio

Railway ya no lee los `railway.json` en servicios nuevos (Config as Code está deprecado), así que todo se carga a mano. En cada servicio, **Settings**:

| Campo | Valor |
| --- | --- |
| Root Directory | vacío (la raíz del repo; **no** `apps/<servicio>`, porque el build necesita el `package-lock.json` y `packages/`) |
| Branch | `main` |
| Custom Build Command | **vacío** |
| Custom Start Command | **vacío** |
| Healthcheck Path | `/health` |
| Restart Policy | On Failure |
| Watch Paths | los de la tabla de abajo (opcional) |

**Los comandos de build y de arranque tienen que quedar vacíos.** Cuando Railway detecta el monorepo, a veces completa `npm run build --workspace=...` y `npm run start --workspace=...` por su cuenta. Esos comandos pisan los del Dockerfile y el servicio se cae al arrancar con `Could not read package.json: ... open '/repo/package.json'`. Si aparecen, borralos.

El Dockerfile de cada servicio se elige con una variable (`RAILWAY_DOCKERFILE_PATH`, paso 6). Con esa variable, Settings > Build muestra "Dockerfile" en lugar de "Railpack".

**Watch paths** (qué carpetas, al cambiar, redespliegan el servicio). Sin ellos, cada merge a `main` redespliega los cinco servicios, lo que funciona pero gasta crédito:

| Servicio | Watch paths |
| --- | --- |
| `tip-web` | `/apps/tip-web/**`, `/packages/config/**`, `/packages/bff-contract/**`, `/packages/design-tokens/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` |
| `backoffice-web` | `/apps/backoffice-web/**`, `/packages/config/**`, `/packages/bff-contract/**`, `/packages/design-tokens/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` |
| `bff` | `/apps/bff/**`, `/packages/config/**`, `/packages/bff-contract/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` |
| `api` | `/apps/api/**`, `/packages/config/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` |
| `mock-pay` | `/apps/mock-pay/**`, `/packages/config/**`, `/package.json`, `/package-lock.json`, `/.dockerignore` |

## 3. Dominios públicos

Los dominios tienen que existir **antes** de cargar las variables, porque varias referencias los usan (`RAILWAY_PUBLIC_DOMAIN` está vacío mientras el servicio no tenga dominio).

En **Settings** > **Networking** > **Generate Domain** de estos cuatro servicios; si pregunta el puerto, `8080`:

| Servicio | Dominio público |
| --- | --- |
| `tip-web` | Sí |
| `backoffice-web` | Sí |
| `bff` | Sí |
| `mock-pay` | Sí |
| `api` | **No. Nunca.** Solo se alcanza por la red privada |

## 4. Las dos bases en Neon

1. En [neon.com](https://neon.com): **Sign up** > **Continue with GitHub**.
2. Creá un proyecto `propina-qr` en la región **AWS Europe Central 1 (Frankfurt)**, cerca de los servicios de Railway (EU West). Si ofrece agregar otros servicios (Better Auth u otros), elegí **Just Postgres**. Si ofrece conectar un asistente de IA, salteá ese paso.
3. En el menú **Bases de datos** (Databases) > **Nueva base de datos**: creá `propina` y después `mockpay`, con el dueño que viene. La base `neondb` que trae el proyecto no se usa.
4. Para obtener la dirección de cada base: botón **Conectar** (Connect) > elegí la base > **apagá la agrupación de conexiones** (connection pooling) > copiá la cadena que empieza con `postgresql://`. Esa cadena tiene la contraseña adentro: va directo de Neon a Railway, nunca a un chat ni al repo.

Sin el pooler, la conexión es directa. Así las migraciones del arranque corren sin intermediario.

| Base de Neon | La usa |
| --- | --- |
| `propina` | api |
| `mockpay` | mock-pay |

## 5. Generar los secretos

Se generan en tu máquina y se pegan en Railway. **Nunca** van al repo ni a un chat. Con Node:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

O en PowerShell, los cuatro de una vez:

```powershell
foreach ($n in 'INTERNAL_API_TOKEN','SESSION_SECRET','MOCKPAY_API_KEY','MOCKPAY_WEBHOOK_SECRET') { $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); "$n=" + ([Convert]::ToBase64String($b) -replace '\+','-' -replace '/','_' -replace '=','') }
```

| Secreto | Dónde va |
| --- | --- |
| `INTERNAL_API_TOKEN` | api y bff (el **mismo** valor en los dos) |
| `SESSION_SECRET` | bff |
| `MOCKPAY_API_KEY` | mock-pay (la api lo toma por referencia) |
| `MOCKPAY_WEBHOOK_SECRET` | mock-pay (la api lo toma por referencia) |

Además elegí dos contraseñas que vas a escribir vos: `SEED_ADMIN_PASSWORD` (la del admin del backoffice, la vas a usar para entrar) y `MOCKPAY_PANEL_PASSWORD` (la del panel de mock-pay; si queda vacía, el panel queda abierto). Guardalas en un gestor de contraseñas.

## 6. Variables de cada servicio

En cada servicio: **Variables** > **Raw Editor**, pegá el bloque y reemplazá lo que está entre `<...>` por tu valor, sin los signos `< >`. Lo que tiene `${{...}}` va tal cual: Railway lo resuelve. Después tocá **Update Variables** y, en el aviso "Apply N changes" que aparece abajo, **Deploy**. Hasta que no tocás Deploy, los cambios no se aplican.

`PORT=8080` va fijo en todos para que las referencias `${{api.PORT}}` y `${{bff.PORT}}` sean estables.

### mock-pay

```
PORT=8080
NODE_ENV=production
LOG_LEVEL=info
DATABASE_URL=<cadena de Neon de la base mockpay>
MOCKPAY_API_KEY=<secreto generado>
MOCKPAY_WEBHOOK_SECRET=<secreto generado>
MOCKPAY_PUBLIC_URL=https://${{RAILWAY_PUBLIC_DOMAIN}}
MOCKPAY_PANEL_PASSWORD=<contraseña del panel>
RAILWAY_DOCKERFILE_PATH=apps/mock-pay/Dockerfile
RAILWAY_HEALTHCHECK_TIMEOUT_SEC=300
```

### api

```
PORT=8080
NODE_ENV=production
LOG_LEVEL=info
DATABASE_URL=<cadena de Neon de la base propina>
INTERNAL_API_TOKEN=<secreto generado>
MOCKPAY_API_URL=https://${{mock-pay.RAILWAY_PUBLIC_DOMAIN}}
MOCKPAY_API_KEY=${{mock-pay.MOCKPAY_API_KEY}}
MOCKPAY_WEBHOOK_SECRET=${{mock-pay.MOCKPAY_WEBHOOK_SECRET}}
WEBHOOK_NOTIFICATION_URL=https://${{bff.RAILWAY_PUBLIC_DOMAIN}}/webhooks/mock-pay
TIP_WEB_PUBLIC_URL=https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}}
SEED_ADMIN_PASSWORD=<contraseña del admin>
RAILWAY_DOCKERFILE_PATH=apps/api/Dockerfile
RAILWAY_HEALTHCHECK_TIMEOUT_SEC=300
```

La api llama a mock-pay por su dominio público (HTTPS), como llamaría a un proveedor de pagos real. Los dos secretos de mock-pay se toman por referencia: así hay un solo valor y no pueden desacordarse. Por eso mock-pay tiene que tener sus variables cargadas antes de que arranque la api.

`RAILWAY_HEALTHCHECK_TIMEOUT_SEC=300` le da cinco minutos al primer arranque de la api y de mock-pay, que corren sus migraciones antes de escuchar.

### bff

```
PORT=8080
NODE_ENV=production
LOG_LEVEL=info
API_INTERNAL_URL=http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}
INTERNAL_API_TOKEN=<el mismo secreto que en la api>
SESSION_SECRET=<secreto generado>
CORS_ORIGINS=https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}},https://${{backoffice-web.RAILWAY_PUBLIC_DOMAIN}}
TIP_WEB_PUBLIC_URL=https://${{tip-web.RAILWAY_PUBLIC_DOMAIN}}
TRUST_PROXY_HOPS=1
RAILWAY_DOCKERFILE_PATH=apps/bff/Dockerfile
```

Si querés un solo lugar para `INTERNAL_API_TOKEN`, creala como variable compartida del proyecto (**Project Settings** > **Shared Variables**) y usá `${{shared.INTERNAL_API_TOKEN}}` en la api y en el bff.

### tip-web

```
PORT=8080
NODE_ENV=production
HOSTNAME=0.0.0.0
BFF_INTERNAL_URL=http://${{bff.RAILWAY_PRIVATE_DOMAIN}}:${{bff.PORT}}
RAILWAY_DOCKERFILE_PATH=apps/tip-web/Dockerfile
```

### backoffice-web

```
PORT=8080
NODE_ENV=production
HOSTNAME=0.0.0.0
BFF_INTERNAL_URL=http://${{bff.RAILWAY_PRIVATE_DOMAIN}}:${{bff.PORT}}
RAILWAY_DOCKERFILE_PATH=apps/backoffice-web/Dockerfile
```

`HOSTNAME` hay que ponerlo a mano: Railway lo rellena con el nombre del contenedor y Next lo usaría para elegir en qué interfaz escuchar.

### Cuidado con

- Una URL con `https://` va con `https://`; la red privada es `http://` (no hay HTTPS adentro).
- Los valores de `CORS_ORIGINS` no llevan `/` al final ni ruta.
- Cambiar `SESSION_SECRET` cierra todas las sesiones abiertas.
- Al pegar en el Raw Editor, revisá que haya quedado guardado: la pestaña Variables tiene que listar cada nombre. Si está vacía, el servicio se construye con Railpack y falla.

## 7. Orden de deploy

Las referencias a servicios que todavía no corrieron igual se resuelven, así que no hay un orden estricto. Para que el primer arranque sea limpio:

1. `mock-pay`: corre sus migraciones en la base `mockpay` y queda en verde.
2. `api`: corre sus migraciones y el seed (un admin, dos locales, cuatro personas) en la base `propina` y queda en verde.
3. `bff`.
4. `tip-web` y `backoffice-web`.

Si un servicio quedó con un deploy viejo fallido y no arrancó solo: **Deployments** > los tres puntos (⋮) del primer deploy > **Redeploy**. Desde ahora, cada merge a `main` redespliega los servicios cuyas carpetas cambiaron (o todos, sin watch paths).

Si una migración falla, el servicio no arranca, el healthcheck nunca pasa y Railway deja activo el deploy anterior: mirá los logs del deploy fallido.

## 8. Comprobaciones del primer deploy

**Salud.** Con los dominios de cada servicio, cada uno tiene que responder `200 {"status":"ok"}`:

```bash
curl https://<dominio-de-tip-web>/health
curl https://<dominio-de-backoffice-web>/health
curl https://<dominio-del-bff>/health
curl https://<dominio-de-mock-pay>/health
```

La api no tiene dominio: su salud es que Railway muestre el deploy en verde (Railway le pega a `/health` por dentro), y que el bff pueda usarla. Una prueba rápida de toda la cadena (bff, api y base): `curl https://<dominio-del-bff>/tip/staff/NOEXISTE` tiene que responder `404` con `STAFF_NOT_FOUND`. Confirmá también que **la api no tiene dominio** en Settings > Networking.

**Admin sembrado.** Entrá a `https://<dominio-de-backoffice-web>` con `admin@example.com` (el valor por defecto de `SEED_ADMIN_EMAIL`) y `SEED_ADMIN_PASSWORD`. Tiene que mostrar los dos locales y las cuatro personas.

**Flujo completo.**

1. En el backoffice, abrí una persona y escaneá o descargá su QR.
2. Abrí la URL del QR (tip-web, en el celular o en una ventana angosta).
3. Elegí un monto y pagá: te lleva al checkout de mock-pay (`https://<dominio-de-mock-pay>/...`).
4. Aprobá el pago. Volvés a tip-web en la pantalla de resultado, con el pago aprobado.
5. En el backoffice, en **Propinas**, la propina aparece como aprobada (el webhook llegó al bff y de ahí a la api).

**IP del cliente (rate limit).** La explicación está en [`architecture.md`](architecture.md#llamadas-desde-el-navegador-y-sesión): hay que confirmar que `request.ip` en el bff es la IP real del cliente en tres casos: una petición a través del proxy de un frontend, una lectura de Server Component y una llamada directa al dominio del bff. Cada petición deja en los logs del bff una línea `incoming request` con `remoteAddress`. Hacé una petición de cada tipo y compará ese valor con tu IP pública. Si en algún caso aparece la IP de un proxy en lugar de la tuya, corregí `TRUST_PROXY_HOPS` antes de confiar en el rate limit.

## Si algo falla

| Síntoma | Qué mirar |
| --- | --- |
| El deploy dice "Railpack failed to prepare the build" | Faltan las variables del servicio, o falta `RAILWAY_DOCKERFILE_PATH`: la pestaña Variables tiene que listarlas |
| Se cae al arrancar con `Could not read package.json: ... open '/repo/package.json'` | Railway completó Custom Build Command o Custom Start Command: dejalos vacíos (paso 2) |
| El build falla y no encuentra `package-lock.json` | Root Directory debe ser la raíz del repo, no `apps/<servicio>` |
| Healthcheck falla (_service unavailable_) | Falta una variable obligatoria o la migración falló: logs del deploy. Revisá también `PORT=8080` |
| La api no arranca porque le faltan `MOCKPAY_API_KEY` o `MOCKPAY_WEBHOOK_SECRET` | mock-pay no tiene sus variables: la api las toma por referencia |
| Error de conexión o de TLS con la base | La cadena de Neon está incompleta (tiene que terminar con `?sslmode=require...`), o es la del pooler |
| `ENOTFOUND ...railway.internal` o `ECONNREFUSED` entre servicios | Referencia mal escrita, o el servicio de destino no tiene `PORT=8080`; los servicios tienen que escuchar en `::` (es el valor por defecto) |
| La URL del QR o el `return_url` salen vacías o con `https://` solo | Falta el dominio público de ese servicio (paso 3) antes de cargar las variables |
| CORS bloqueado | `CORS_ORIGINS` con barra final, o sin `https://` |
| "Free plan resource provision limit exceeded" al agregar algo | El plan gratis admite cinco recursos; por eso las bases están en Neon (ADR 0007) |
