# tips

Dueña de las tablas `tips` y `payment_events` de la api. Por ahora solo trae el esquema (`data/models/`), para que `drizzle-kit` genere todas las tablas de la api en una migración; crear propinas, pagos, webhook y conciliación llegan con el issue #4.

## Interfaz expuesta

- `tipsTable`, `paymentEventsTable`: las tablas, para los joins de solo lectura de `reporting`.
