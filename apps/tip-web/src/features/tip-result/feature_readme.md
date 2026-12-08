# tip-result

La pantalla `/resultado/{tipId}` (R1 a R8). Lee el estado real por `tipId`; nunca usa la query de la URL de retorno (`payment_id`, `status`).

## Interfaz expuesta

- `tip-result-page.tsx`: `TipResultPage({ tipId })`, lo renderiza `app/(tip)/resultado/[id]/page.tsx`.

## Flujo de datos

- `hooks/use-tip-result.ts` consulta `GET /api/tip/tips/{tipId}` (`lib/fetch-tip-result.ts`, validado con `tipResultSchema`) cada 2 s durante 90 s mientras el estado sea `pending` (`lib/polling.ts`). Un fallo antes de la primera respuesta muestra R8; uno a mitad del sondeo se ignora. A los 90 s muestra R3 con "Consultar de nuevo" (una consulta suelta).
- "Intentar de nuevo" (R4, R6) enlaza a `tipFormHref(staff.publicCode)`, expuesto por `tip-form`.
- Fechas en `America/Argentina/Buenos_Aires` (`lib/format-date.ts`).
