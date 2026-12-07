# admin-tips

`GET /admin/tips` (paginado, filtros) y `GET /admin/summary`, con sesión. Contrato: `docs/contracts/bff-public.md`.

- Interfaz expuesta: `createAdminTips(upstream)`.
- Flujo: `requireSession` → esquema de query (solo la forma; el rango de fechas lo valida la api, 422) → `AdminTipRepository` → esquema de respuesta. El cálculo del resumen es de la api.
