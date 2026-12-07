# auth

Verificación de credenciales del administrador para el bff (`admin_users`, de la que esta feature es la única escritora, vía el seed).

## Interfaz expuesta

- `createAuth({ db })`: plugin con `POST /v1/admin/auth/verify` (`docs/contracts/bff-api.md`): `200 { admin: { id, email, role } }` o `401 INVALID_CREDENTIALS`. La sesión es del bff; la api no emite nada.
- `hasAdminUsers(db)` y `seedAdminUser(db, { email, password })` (`data/seed-admin.seed.ts`): los usa el seed de arranque.

## Flujo

Ruta -> `AuthController` -> `VerifyAdminCredentialsUseCase` -> `AdminUserRepository` y `PasswordHasher` (`Argon2PasswordHasher`, argon2id de `@node-rs/argon2`).

- El email se normaliza (minúsculas, sin espacios) antes de buscar.
- Email inexistente: se verifica igual contra un hash fijo (`DECOY_PASSWORD_HASH`), y la respuesta es idéntica a la de una contraseña incorrecta.
