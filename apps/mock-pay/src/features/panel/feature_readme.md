# panel

`GET /panel`: los 100 pagos y las 100 entregas más recientes, con los modos de prueba activos. HTTP Basic con usuario `admin` y `MOCKPAY_PANEL_PASSWORD`; con la variable vacía el panel queda abierto.

- **Interfaz expuesta** (`create-panel.ts`): el plugin con la ruta.
- **Flujo**: `ViewPanelUseCase` → `PanelReadModel` (`data/` hace las dos consultas de solo lectura). La vista está en `api/views/panel-page.view.ts`, sobre `shared/ui`. Las respuestas llevan `Cache-Control: no-store`.
