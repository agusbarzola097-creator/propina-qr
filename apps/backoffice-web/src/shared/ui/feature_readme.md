# shared/ui

Primitivas del backoffice, con el comportamiento de `docs/design/spec.md` (Primitivas). Las features las componen y no escriben variantes propias.

## Interfaz expuesta

`Button` (`primary`, `secondary`, `ghost`, `danger`; tamaños `md`, `lg`, `sm` y `adaptive`, que es `md` en el celular y `sm` desde `lg`; `pending`, `fullWidth`, enlace o descarga), `Spinner`, `TextField`, `Select`, `DateField` (sobre `field-frame.tsx`), `Avatar`, `Alert` (`politeness="polite"` para cuentas regresivas), `StateMessage`, `LoadError` (B20, pantalla completa con `h1`, para `error.tsx`), `BrandMark`, `AppShell` con `NavLinks`, `PageHeader`, `Badge`, `Card`, `Table`, `ListGroup` y `ListRow`, `Pagination`, `Sheet` y `Dialog` (sobre `<dialog>` nativo, en `modal.tsx`; cierran con un clic fuera de la caja del diálogo, no en su padding), `SegmentedControl`, `Skeleton`, iconos.

## Reglas

Solo tokens de `@propina/design-tokens`: ni hex ni px sueltos. Mobile-first: la clase sin prefijo es el celular. `Card` y el tamaño `adaptive` no están en la tabla del spec; salen de las tarjetas y de los botones que cambian de `md` a `sm` que el spec describe.
