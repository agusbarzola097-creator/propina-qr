# summary

Total aprobado por persona y por local en un período.

## Interfaz expuesta

- `summary-page.tsx`: `SummaryPage` (`/resumen?desde=AAAA-MM-DD&hasta=AAAA-MM-DD`).
- `lib/routes.ts`: `summaryHref`.

## Flujo

`lib/period.ts` resuelve el período de la URL (por defecto, este mes en `America/Argentina/Buenos_Aires`), arma los atajos (Este mes, Mes pasado, Últimos 7 días, Hoy) y escribe el rango en palabras. `components/period-picker.tsx` (con `use-period-picker.ts`) guarda su propio borrador y navega solo al elegir un atajo o con dos fechas completas y en orden; un Hasta anterior a Desde muestra el error en el campo y "Elegir fechas" sigue abierto mientras se edita. `GET /admin/summary` cuenta por `paidAt`; las filas en $0 se muestran atenuadas y, sin propinas aprobadas, se ve el estado vacío (B6) en lugar de las listas.
