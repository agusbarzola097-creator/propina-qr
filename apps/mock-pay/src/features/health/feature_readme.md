# health

`GET /health` de mock-pay: sin autenticación. Responde `200 { "status": "ok" }`, o `503 { "status": "unavailable" }` si `SELECT 1` falla contra su base.

- Interfaz expuesta: `createHealth(db)`, el plugin que registra `app.ts`.
- Flujo: `routes` → `CheckHealthUseCase` → `HealthProbe` (`data/` hace el `SELECT 1`). El caso de uso convierte el fallo en `unavailable`; no lo deja subir.
