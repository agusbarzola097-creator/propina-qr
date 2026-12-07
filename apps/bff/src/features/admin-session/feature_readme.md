# admin-session

`POST /admin/login` (5 por minuto), `POST /admin/logout` y `GET /admin/me`. Sesión: `docs/adr/0005-sesion-del-backoffice.md`.

- Interfaz expuesta: `createAdminSession(upstream, config, guard)`. La verificación de la cookie para el resto de `/admin/*` es `requireAdmin`, de `core/auth`, que cada feature recibe como `guard`.
- Flujo: `LoginUseCase` verifica las credenciales con la api (`AdminCredentialsRepository`) y devuelve el admin y la sesión `{ sub, email, role, exp }` (`exp` = ahora + `SESSION_TTL_SECONDS`); el controlador solo la firma como cookie `pq_session` (HttpOnly, SameSite=Lax, `Secure` según `COOKIE_SECURE`). `me` lee la cookie sin llamar a la api. Logout borra la cookie; no hay revocación del lado del servidor.
