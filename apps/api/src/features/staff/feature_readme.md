# staff

ABM de personal (`staff`, de la que esta feature es la única escritora), generación de `publicCode` y consulta por código.

## Interfaz expuesta

- `createStaff({ db })`: plugin con `GET/POST /v1/admin/staff`, `GET/PATCH /v1/admin/staff/{id}` y `GET /v1/staff/by-code/{publicCode}` (`docs/contracts/bff-api.md`).
- `staffTable` (`data/staff.model.ts`): para los joins de solo lectura de `tips` y `reporting`.
- `seedStaff(db)` y `SEED_STAFF` (`data/seed-staff.seed.ts`): las cuatro personas del seed, con `public_code` fijos.
- `PublicCode` (`domain/public-code.value-object.ts`): 10 caracteres de base32 de Crockford; `tips` lo reutiliza si valida códigos.

## Flujo

Ruta (esquema Zod) -> `StaffController` -> caso de uso -> `StaffRepository` (`PgStaffRepository`, que une `restaurants` solo para mostrar el nombre del local) y `RestaurantLookup` (existencia del local, 422 `RESTAURANT_NOT_FOUND`).

- Alta: genera el código y reintenta si choca (`INSERT ... ON CONFLICT DO NOTHING`, hasta 5 veces). El código no cambia nunca.
- `by-code`: código mal formado, inexistente o de una persona inactiva dan el mismo 404 `STAFF_NOT_FOUND`. Los límites de monto que devuelve viven en `domain/reference/tip-amount-limits.reference.ts`, y `GetStaffByCodeUseCase` los devuelve en su salida; pasan a `shared/` cuando `tips` valide el rango.
