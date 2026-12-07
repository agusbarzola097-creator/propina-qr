# restaurants

ABM de locales de la api (`restaurants`, de la que esta feature es la única escritora).

## Interfaz expuesta

- `createRestaurants({ db })`: plugin de Fastify con `GET/POST /v1/admin/restaurants` y `GET/PATCH /v1/admin/restaurants/{id}` (`docs/contracts/bff-api.md`).
- `restaurantsTable` (`data/restaurant.model.ts`): la tabla, para los joins de solo lectura de `staff`, `tips` y `reporting`.
- `SEED_RESTAURANTS` (`domain/seed-restaurants.reference.ts`) y `seedRestaurants(db)`: los dos locales del seed, con ids fijos.

## Flujo

Ruta (esquema Zod de entrada y salida) -> `RestaurantsController` -> un caso de uso -> `RestaurantRepository` -> `PgRestaurantRepository` (Drizzle). Un id inexistente lanza `RestaurantNotFoundError` (404 `RESTAURANT_NOT_FOUND`), que mapea el manejador central.
