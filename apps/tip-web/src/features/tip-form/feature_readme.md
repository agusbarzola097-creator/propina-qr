# tip-form

La pantalla `/t/{codigo}` (T1 a T11): quién recibe la propina, el monto "a la vista" con tres sugeridos, mensaje y nombre opcionales, y el botón Pagar fijo al pie. Diseño: `docs/design/spec.md`, tip-web.

## Interfaz expuesta

- `tip-form-page.tsx`: `TipFormPage({ code })`, Server Component que renderiza `app/(tip)/t/[code]/page.tsx`.
- `components/tip-form-skeleton.tsx`: `TipFormSkeleton`, el estado de carga (T4) para `loading.tsx`.
- `lib/routes.ts`: `tipFormHref(publicCode)`; lo usa `tip-result` para "Intentar de nuevo".

## Flujo de datos

1. `lib/staff.server.ts` (solo servidor, `server-only`; lee `BFF_INTERNAL_URL` en cada llamada y reenvía `x-forwarded-for` y `x-request-id` del pedido original, para que el rate limit del bff cuente por cliente) pide `GET /tip/staff/{codigo}` y valida con `publicStaffSchema`. 404 o código mal formado: "No disponible" (T7); otro fallo: "Error de carga" (T8).
2. `hooks/use-tip-form.ts` compone el estado (`lib/form-state.ts`, un reducer) y la validación para dar feedback (`lib/amount.ts`, `lib/amount-feedback.ts`; la autoridad es el bff). El error de monto mínimo aparece al salir del campo o al tocar Pagar, y se borra al volver a editar. `hooks/use-tip-submission.ts` envía de a un pedido con una `Idempotency-Key` por intento: se reutiliza al reintentar los mismos valores y se renueva al cambiar cualquier valor o tras un rechazo. Si el navegador restaura la página desde el caché de atrás/adelante (`pageshow` con `persisted`), vuelve a edición con la misma clave.
3. `lib/create-tip.ts` llama `POST /api/tip/tips` (proxy del mismo origen) y traduce la respuesta a un resultado (`redirect`, `amount-out-of-range`, `not-available`, `rate-limited`, `network-error`, `refused`). En `redirect`, `window.location.assign(checkoutUrl)`.
