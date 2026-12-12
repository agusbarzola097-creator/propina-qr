# e2e

Prueba de punta a punta con Playwright del pago aprobado: abre `/t/{codigo}` de una persona del seed, elige un monto, escribe un mensaje, paga, aprueba en el checkout de mock-pay y espera que tip-web muestre "¡Gracias por tu propina!". Corre en dos proyectos: `mobile` (390 px, con la aserción de que el formulario no hace scroll horizontal) y `desktop` (1280 px).

El código de la persona sale del seed de la api (`SEED_STAFF`) y los textos, del diccionario de tip-web; nada está inventado en el test.

Es un paquete aparte, **fuera de los workspaces** del monorepo, con su propio `package-lock.json`: así `npm ci` y los Dockerfiles de los servicios no descargan Playwright, y `npm test` no lo corre.

## Correrlo

Desde la raíz del repo:

```sh
npm ci
npm ci --prefix e2e
npx --prefix e2e playwright install chromium   # una vez; en Linux, con --with-deps
npm run env:local                              # genera .env con secretos de prueba (ignorado por git)
docker compose up --build -d                   # levanta el stack; esperar a que quede healthy
npm run test:e2e
docker compose down                            # sin -v, para conservar la base
```

Variables opcionales: `TIP_WEB_URL` (por defecto `http://localhost:3000`) y `MOCK_PAY_URL` (por defecto `http://localhost:8082`). El reporte HTML queda en `e2e/playwright-report/` y las trazas de los fallos en `e2e/test-results/`.

## CI

El job `e2e` de `.github/workflows/ci.yml` corre solo en el tier completo: tag `v*`, la corrida semanal y `workflow_dispatch`; nunca en un PR ni en un push a `main`. Genera el `.env` con `npm run env:local`, levanta compose, corre el e2e, sube el reporte si falla y baja el stack.
