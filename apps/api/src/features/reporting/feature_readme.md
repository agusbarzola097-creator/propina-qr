# reporting

Listado de propinas y resumen del backoffice. Solo lectura: no escribe ninguna tabla. Lee `tips` (de la feature `tips`) y une `staff` y `restaurants` solo para mostrar nombres.

## Interfaz expuesta

- `createReporting({ db })`: plugin con `GET /v1/admin/tips` y `GET /v1/admin/summary` (reglas en `docs/contracts/bff-public.md`).

## Flujo

Ruta (query validada con Zod) -> `ReportingController` -> `ListTipsUseCase` / `GetSummaryUseCase` -> `TipListingRepository` / `SummaryRepository` (`PgTipListingRepository`, `PgSummaryRepository`).

- Fechas `from` / `to`: días `YYYY-MM-DD` de `America/Argentina/Buenos_Aires`, ambos incluidos. Las fronteras las calcula Postgres (`data/buenos-aires-days.mapper.ts`: `>= día::date AT TIME ZONE tz` y `< (día + 1) AT TIME ZONE tz`), nunca un `Date` local. `from` posterior a `to` es 422 `INVALID_DATE_RANGE` (`DayRange`).
- Listado: filtra `createdAt`, orden `createdAt DESC, id DESC`, página `{ items, page, pageSize, total }`.
- Resumen: solo propinas `approved` con `paidAt` en el período. El repositorio devuelve los agregados y `buildSummary` (dominio) arma totales, filas en cero del personal activo y el orden.

El listado (página y total) y el resumen (tres consultas) corren cada uno dentro de una transacción `REPEATABLE READ` de solo lectura (`core/database/read-snapshot.ts`), para que los totales coincidan. El orden por nombre se aplica en código con `shared/text/by-name-then-id.ts`, no con `ORDER BY`, porque el collation de la base cambia entre PGlite y producción.
