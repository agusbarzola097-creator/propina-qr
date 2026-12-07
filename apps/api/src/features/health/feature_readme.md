# health

`GET /health` de api: único endpoint sin `X-Internal-Token`. Hace `SELECT 1`: `200 { "status": "ok" }` si la base contesta, `503 { "status": "unavailable" }` si no (`docs/architecture.md`, Salud y logs).

- Interfaz expuesta: `createHealth({ db })`, el plugin que registra `app.ts`.
- Flujo: ruta -> `HealthController` -> `CheckHealthUseCase` -> `DatabaseHealthRepository` (`PgDatabaseHealthRepository`). Que la base esté caída es una respuesta del caso de uso, no un error.
