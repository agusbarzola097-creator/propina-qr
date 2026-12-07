# tips

`GET /admin/tips` (paginado, filtros), con sesión. Contrato: `docs/contracts/bff-public.md`, `GET /admin/tips`.

- Interfaz expuesta: `createTips(upstream, guard)`, el plugin que registra `app.ts`; `guard` es `requireAdmin`, de `core/auth`.
- Flujo: `requireAdmin` (preParsing) → esquema de query (solo la forma; el rango de fechas lo valida la api, 422) → `TipsController` → `TipRepository` (cliente HTTP a `/v1/admin/tips`) → esquema de respuesta.
