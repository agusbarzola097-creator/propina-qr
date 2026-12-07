# admin-staff

`GET/POST /admin/staff`, `GET/PATCH /admin/staff/{id}` y `GET /admin/staff/{id}/qr?format=png|svg&download=`, con sesión. Contrato: `docs/contracts/bff-public.md`, Personal; QR en `docs/architecture.md`.

- Interfaz expuesta: `createAdminStaff(upstream, config)`.
- Flujo: `requireSession` → esquema → caso de uso → `StaffRepository` (cliente HTTP a `/v1/admin/staff`). Los casos de uso agregan lo que la api no manda, `initials` y `tipUrl = TIP_WEB_PUBLIC_URL/t/{publicCode}`. El QR pide el personal a la api y dibuja `tipUrl` con `qrcode` (`QrImageRepository`; PNG 1024 px o SVG, negro sobre blanco, corrección M, margen 4). Funciona con personal inactivo.
