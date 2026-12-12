# auth

Ingreso y salida del panel, y el admin de la sesión.

## Interfaz expuesta

- `login-page.tsx`: `LoginPage` (pantalla `/login`, sin shell). Lee `motivo` y `volver` de la URL.
- `components/logout-button.tsx`: `LogoutButton` (cliente), lo compone el layout del grupo `(app)`.
- `lib/auth.server.ts`: `getAdmin()`, el admin de `GET /admin/me`.
- `lib/routes.ts`: `LOGIN_PATH`, `loginHref`, `safeReturnPath`, `DEFAULT_LANDING_PATH`.

## Flujo

`components/login-form.tsx` con `hooks/use-login-form.ts` valida los campos, llama a `POST /api/admin/login` (proxy del mismo origen, que deja la cookie `pq_session`) y navega a `volver` o a `/resumen`, con `router.refresh()` después. Un 429 deshabilita el botón y cuenta los segundos de `Retry-After` (`hooks/use-countdown.ts`); el aviso con la cuenta es una región `polite`, para que no se vuelva a leer cada segundo. `safeReturnPath` solo acepta rutas del mismo sitio: rechaza `//`, barras invertidas y caracteres de control, tal cual y ya decodificados. `LogoutButton` llama a `POST /api/admin/logout` y vuelve al login. La autoridad de la sesión es el 401 del bff: `shared/bff` redirige a `/login?motivo=sesion-vencida&volver=…`; `proxy.ts` solo mira que exista la cookie.

Los textos están en `src/i18n/`; `lib/login-messages.ts` elige cuál según el error, con su prueba.
