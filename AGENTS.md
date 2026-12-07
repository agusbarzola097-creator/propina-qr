# Propina QR

Desafío técnico: propinas por QR con tip-web, backoffice-web, bff, api y mock-pay, desplegado en Railway desde GitHub.

- Requisitos: `docs/challenge.md`. Alcance, hitos y decisiones: `docs/plan.md`.
- Arquitectura: `docs/architecture.md`; decisiones con alternativas: `docs/adr/`; variables: `docs/configuration.md`.
- Contratos entre servicios: `docs/contracts/`. Cambiar uno es un cambio con su propio issue, con los dos lados a la vez.
- Documentación y textos de la interfaz en español.

## Permisos del agente

El dueño concede al agente **push y merge**: se mergea sin preguntar cuando se cumple el skill `merge-gate` (revisión convergida, CI en verde en el último push y los checks re-corridos localmente). Squash merge y borrar la rama.
