# tips

Listado de propinas con filtros en la URL y paginación.

## Interfaz expuesta

- `tips-page.tsx`: `TipsPage` (`/propinas?local=&persona=&estado=&desde=&hasta=&pagina=`).
- `lib/routes.ts`: `tipsHref`.

## Flujo

`lib/tips-filters.ts` convierte la query de la URL (`estado` en español) en filtros, y los filtros en la query del bff (`estado` → `status` del contrato) y en el href; un valor inválido se descarta. Cambiar un filtro vuelve a `pagina=1` (`withFilterChange`). `TipsPage` pide locales y personal (de `restaurants` y `staff`, por sus lecturas expuestas) para los selectores y la página de propinas al bff. Desde `lg` los filtros se aplican al cambiar; abajo, el `Sheet` los junta y se aplican con "Ver resultados". Si `hasta` es anterior a `desde` no se llama al bff y el error se muestra en "Hasta".
