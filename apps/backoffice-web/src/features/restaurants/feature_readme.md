# restaurants

Locales: listado, alta y edición (nombre y dirección).

## Interfaz expuesta

- `restaurants-page.tsx`: `RestaurantsPage` (`/locales`). `restaurant-form-page.tsx`: `RestaurantFormPage` (`/locales/nuevo` y `/locales/{id}/editar`).
- `lib/routes.ts`: `restaurantsHref`, `newRestaurantHref`, `editRestaurantHref`.
- `lib/restaurants.server.ts`: `listRestaurants()` y `getRestaurant(id)`; los usan `staff` (selector de local) y `tips` (filtro).

## Flujo

Las lecturas son de Server Component contra `shared/bff`. El formulario (`restaurant-form.tsx` con `use-restaurant-form.ts`) valida en el cliente, muta por `/api/admin/restaurants` y vuelve al listado con `router.push` y después `router.refresh()`. Un `VALIDATION_ERROR` se reparte a cada campo por `details[].path`; 500 y 502 muestran la alerta general (`lib/restaurant-form.ts`).
