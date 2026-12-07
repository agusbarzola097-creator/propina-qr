# admin-auth

`POST /admin/login` (5 por minuto), `POST /admin/logout` y `GET /admin/me`. Sesión: `docs/adr/0005-sesion-del-backoffice.md`.

- Interfaz expuesta: `createAdminAuth(upstream, config)`. La verificación de la cookie para el resto de `/admin/*` es `requireSession`, de `core/auth`.
- Flujo: login verifica las credenciales con la api (`AdminCredentialsRepository`), arma `{ sub, email, role, exp }` y lo firma como cookie `pq_session` (HttpOnly, SameSite=Lax, 8 h). `me` lee la cookie sin llamar a la api. Logout borra la cookie; no hay revocación del lado del servidor.
