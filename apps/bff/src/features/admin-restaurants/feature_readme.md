# admin-restaurants

`GET/POST /admin/restaurants`, `GET/PATCH /admin/restaurants/{id}`, con sesión. Contrato: `docs/contracts/bff-public.md`, Locales.

- Interfaz expuesta: `createAdminRestaurants(upstream)`.
- Flujo: `requireSession` → esquema de la ruta (solo la forma) → `RestaurantRepository` (cliente HTTP a `/v1/admin/restaurants`) → esquema de respuesta. Sin caso de uso: no hay nada que adaptar. Las reglas de negocio y sus errores son de la api y se relayan.
