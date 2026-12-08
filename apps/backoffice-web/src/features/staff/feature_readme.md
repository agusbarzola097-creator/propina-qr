# staff

Personal: listado con filtros, alta, edición, ficha con QR, desactivar y reactivar.

## Interfaz expuesta

- Páginas: `staff-list-page.tsx` (`/personal`), `staff-form-page.tsx` (`/personal/nuevo`, `/personal/{id}/editar`), `staff-detail-page.tsx` (`/personal/{id}`).
- `lib/routes.ts`: `staffListHref`, `newStaffHref`, `staffHref`, `editStaffHref`, `qrHref(id, formato, descarga)`.
- `lib/staff.server.ts`: `listStaff({ restaurantId, active })`, `getStaff(id)`; los usa `tips` (filtro de persona).

## Flujo

Los filtros del listado viven en la URL (`local`, `estado`; `lib/staff-filters.ts`). El QR lo dibuja el bff: la ficha lo muestra con `<img>` y las descargas son enlaces con `download` a `/api/admin/staff/{id}/qr?format=…&download=true`. Desactivar y reactivar son `PATCH { active }` (`use-staff-activation.ts`) y después `router.refresh()`: no borran nada. El formulario (`staff-form.tsx`, `use-staff-form.ts`) valida en el cliente según `lib/staff-form.ts`; un link de foto que no carga muestra iniciales y un aviso, sin bloquear el guardado.
