# tips

Dueña de las tablas `tips` y `payment_events` de la api. Se divide en dos subfeatures, cada una con sus capas y su readme; esta carpeta tiene lo que comparten.

- [`checkout/`](checkout/feature_readme.md): crear la propina y pagarla (`POST /v1/tips`) y consultar su estado (`GET /v1/tips/{tipId}`).
- [`settlement/`](settlement/feature_readme.md): cerrar el pago (`POST /webhooks/mock-pay`) y la conciliación periódica.

## Interfaz expuesta

- `createTips({ db, config, tuning? })` (`create-tips.ts`): plugin que registra las dos subfeatures. `tuning` fija el timeout de mock-pay y el intervalo, el umbral y el lease de la conciliación; sin él, `DEFAULT_TIPS_TUNING` (5 s, 60 s, 15 min, 60 s).
- `tipsTable`, `paymentEventsTable` (`data/models/`): las tablas, para los joins de solo lectura de `reporting`.

## Lo que comparten

- `Tip` y la regla de estados (`domain/tip.entity.ts`): `decideTransition` devuelve la transición solo si la propina está `pending`; un estado final no cambia nunca. Es la única definición de esa regla; el webhook y la conciliación la usan igual (`docs/architecture.md`, Estados de una propina).
- `TipNotFoundError` (404 `TIP_NOT_FOUND`), `toTip` (fila → entidad) y el esquema de la respuesta de mock-pay (`data/models/mock-pay-payment.model.ts`).
- Los límites de monto viven en `shared/tips/` porque también los devuelve `staff`.

## Pruebas

`testing/` tiene un mock-pay HTTP falso (`fake-mock-pay.test-support.ts`, que sigue `docs/contracts/mock-pay.md`: clave de idempotencia, `GET`, modos caído y colgado), las firmas del webhook y filas de `tips` ya hechas. Los repositorios y las rutas corren contra PGlite (ADR 0006).
