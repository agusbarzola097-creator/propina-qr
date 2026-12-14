# 0007. Bases en Neon y configuración de Railway a mano

Estado: aceptada.

## Contexto

El plan era desplegar todo en Railway: cinco servicios, dos Postgres como plugin de Railway y cada servicio configurado por su `apps/<servicio>/railway.json`. Al desplegar aparecieron dos límites:

- **El plan gratis de Railway admite cinco recursos.** Con los cinco servicios creados, agregar un Postgres falla con "Free plan resource provision limit exceeded". El plan Hobby lo resuelve, pero no acepta tarjetas prepagas, y no había otra a mano.
- **Railway deprecó Config as Code.** Los servicios creados desde el 2026-08-28 no pueden usar un `railway.json`, y los que ya lo usan dejan de leerlo el 2027-01-01. Su reemplazo, Infrastructure as Code (`.railway/railway.ts`), se aplica desde la CLI de Railway y todavía no cubre la política de reinicio.

## Decisión

- **Las dos bases viven en Neon** (Postgres administrado, plan gratis), en un proyecto `propina-qr` de la región AWS `eu-central-1` (Frankfurt), cerca de los servicios de Railway (EU West, Amsterdam). Hay dos bases: `propina` para la api y `mockpay` para mock-pay. Cada servicio recibe la cadena de conexión directa de su base, sin el pooler de Neon, como `DATABASE_URL`.
- **La configuración de cada servicio se carga a mano** en Railway: el Dockerfile por la variable `RAILWAY_DOCKERFILE_PATH`, el timeout del healthcheck por `RAILWAY_HEALTHCHECK_TIMEOUT_SEC`, y el healthcheck, los watch paths y la política de reinicio en Settings. La guía con los valores es [`deploy-railway.md`](../deploy-railway.md). Los `railway.json` se borran del repo, porque Railway ya no los lee y documentarían una configuración que no existe.

## Alternativas descartadas

- **Pagar el plan Hobby** (unos 5 USD por mes) y mantener los plugins de Postgres. Es lo que pide el enunciado y deja todo en un proveedor, pero no había medio de pago aceptado. Si aparece uno, se puede volver: se crean los dos Postgres en Railway y se cambia `DATABASE_URL` por `${{Postgres.DATABASE_URL}}` y `${{Postgres-MockPay.DATABASE_URL}}`. Al arrancar, las migraciones y el seed rearman todo en la base vacía.
- **Una sola base para los dos servicios** (dos esquemas). Ahorra un recurso, pero igual serían seis contra un límite de cinco, y contradice el ADR 0004.
- **Infrastructure as Code** (`.railway/railway.ts`). Deja la configuración versionada, pero se aplica con la CLI de Railway logueada en la máquina de quien despliega, agrega una dependencia, y no cubre la política de reinicio. Para un despliegue único, la guía con capturas de valores alcanza.

## Consecuencias

- El enunciado pide la base "con variable de referencia" de Railway. Acá `DATABASE_URL` es un valor pegado a mano, con la contraseña adentro. Si se rota la clave en Neon, hay que actualizarla en Railway.
- La conexión a Neon sale por internet con TLS (`sslmode=require`), no por la red privada de Railway. Cada consulta suma la latencia Amsterdam-Frankfurt, de pocos milisegundos.
- Neon suspende el cómputo tras un rato sin uso, y la primera consulta después tarda alrededor de un segundo más. La conciliación periódica de la api consulta la base cada minuto, así que en la práctica la de la api casi no se duerme.
- **Aislamiento entre las dos bases.** Hoy las dos bases tienen el mismo dueño (`neondb_owner`), así que la credencial de mock-pay también podría abrir la base de la api. El ADR 0004 quería credenciales separadas. Para recuperarlas: en Neon, crear un rol para mock-pay, darle la base `mockpay` y usar su cadena de conexión en mock-pay.
- Sin `railway.json`, la configuración de cada servicio está solo en Railway. Si se borra un servicio, se rearma con la guía.
- La prueba gratis de Railway dura 25 días o 5 USD. Cuando se termine, los servicios se apagan, salvo que se pase a un plan pago.
