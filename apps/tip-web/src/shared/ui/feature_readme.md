# shared/ui

Primitivas de `docs/design/spec.md` (Primitivas) que usa tip-web: `Button`, `Spinner`, `TextField`/`TextArea`, `Avatar`, `Alert`, `StateMessage`, `BrandMark`, `AmountInput`, `AmountPill` y su grupo, `ActionBar`. Más `PageShell`, el marco de la página (blanco en el celular, tarjeta centrada desde `md`) y los íconos.

Las features las componen y no escriben variantes propias. Los valores salen de los tokens (`@propina/design-tokens`); ningún componente usa hex ni px sueltos.

Excepciones en `Spinner` (`border-2` y `border-3` en vez de 2,5px) y `Avatar` (tamaño de las iniciales en unidades de `--spacing`).
