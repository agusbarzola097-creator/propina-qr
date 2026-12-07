# summary

`GET /admin/summary?from&to`, con sesión. Contrato: `docs/contracts/bff-public.md`, `GET /admin/summary`.

- Interfaz expuesta: `createSummary(upstream, guard)`, el plugin que registra `app.ts`; `guard` es `requireAdmin`, de `core/auth`.
- Flujo: `requireAdmin` (preParsing) → esquema de query (`from` y `to` obligatorios; el rango lo valida la api, 422) → `SummaryController` → `SummaryRepository` (cliente HTTP a `/v1/admin/summary`) → esquema de respuesta. El cálculo es de la api.
