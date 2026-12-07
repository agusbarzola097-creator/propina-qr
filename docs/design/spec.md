# Diseño de pantallas

Qué muestra cada pantalla de tip-web, backoffice-web y mock-pay, en qué estados, con qué textos y cómo se adapta a 390, 768 y 1280 px. Los valores salen de `tokens.md`; los dibujos, de `artboards.html` (cada artboard tiene un código, como **T1**, que se cita acá). Los datos de cada pantalla son exactamente los de `contracts/bff-public.md`. Las decisiones de `plan.md` (Decisiones de pantalla) se dibujan tal cual.

## Resumen

- **tip-web** es una sola pantalla antes del checkout: quién recibe la propina arriba, el monto como un número grande que se escribe (arranca en $0, nada elegido) con tres sugeridos debajo que lo llenan, mensaje y nombre opcionales, y un botón "Pagar propina · $2.000" fijo al pie de la ventana. Con el checkout de mock-pay son dos pantallas, lo que pide el desafío. La pantalla de resultado tiene un estado por cada `status` y uno para "sigue procesando" a los 90 s.
- **backoffice-web** tiene cuatro destinos, **Resumen**, **Propinas**, **Personal** y **Locales**: barra inferior en el celular y en la tablet, barra lateral desde 1024 px. Cada persona tiene una ficha (`/personal/{id}`) con su QR y la descarga; editar y desactivar salen de ahí.
- **mock-pay** se ve como otra empresa (índigo, "MockPay", aviso de entorno de prueba) para que el salto al checkout se entienda como "ahora pago en otro lado".
- **Lo menos seguro**: el resumen muestra las filas en $0 atenuadas en vez de ocultarlas tras un interruptor (la recomendación del arquitecto); y "Intentar de nuevo" en el resultado necesita el `publicCode`, que el contrato hoy no devuelve (ver Abierto).

## Dónde vive cada cosa

| Qué | Dónde | Por qué ahí | Alternativa descartada |
| --- | --- | --- | --- |
| Monto, mensaje y nombre | En `/t/{codigo}`, la misma pantalla que muestra a la persona | El desafío pide a lo sumo dos pantallas hasta el checkout; separar "elegir monto" de "mensaje" agregaría una tercera. | Un paso para el monto y otro para el mensaje. |
| Mensaje y nombre | Visibles, debajo del monto | Son dos campos; ocultarlos tras "Agregar mensaje" ahorra poco y esconde algo que el mozo/a valora. El botón fijo al pie mantiene la acción al alcance aunque la página sea larga. | Detrás de un enlace "Agregar un mensaje". |
| Inicio del backoffice | `/` redirige a `/resumen` | La pregunta diaria del admin es "¿cuánto se cobró?"; el alta de locales y personal es ocasional. | `/propinas` como inicio. |
| QR de una persona | En su ficha `/personal/{id}` | El admin busca "el QR de Ana" desde Ana: la ficha responde "todo sobre esta persona" (datos, QR, estado). | Una página `/personal/{id}/qr` aparte, o un botón QR en cada fila de la lista. |
| Editar persona y local | Página propia (`/personal/{id}/editar`, `/locales/{id}/editar`), el mismo formulario que el alta | Funciona igual en el celular que en escritorio, se puede volver con "atrás" y no necesita un modal. | Edición dentro de un diálogo. |
| Desactivar / reactivar | Al pie de la ficha | Es una acción sobre la persona, poco frecuente: no merece un botón en cada fila. | Interruptor en la lista. |

### Rutas del backoffice

| Ruta | Pantalla | Navegación activa |
| --- | --- | --- |
| `/login?motivo=sesion-vencida&volver=/propinas` | Ingreso (sin barra) | — |
| `/` | Redirige a `/resumen` | — |
| `/resumen?desde=AAAA-MM-DD&hasta=AAAA-MM-DD` | Resumen del período | Resumen |
| `/propinas?local=&persona=&estado=&desde=&hasta=&pagina=` | Listado de propinas | Propinas |
| `/personal?local=&estado=activos\|inactivos\|todos` | Listado de personal | Personal |
| `/personal/nuevo`, `/personal/{id}`, `/personal/{id}/editar` | Alta, ficha con QR, edición | Personal |
| `/locales`, `/locales/nuevo`, `/locales/{id}/editar` | Listado, alta, edición | Locales |

Los filtros viven en la URL (se comparten, "atrás" funciona). Cambiar un filtro vuelve a la página 1. `estado` de propinas: `aprobada|pendiente|rechazada|vencida`, mapeado al `status` del contrato.

## Primitivas

Cada frontend las tiene en `src/shared/ui/` con este mismo comportamiento; las features las componen y no escriben variantes propias.

| Primitiva | Dónde | Especificación |
| --- | --- | --- |
| `Button` | ambos | Variantes: `primary` `bg-ink text-white hover:bg-ink-hover active:bg-ink`; `secondary` `bg-surface text-ink border border-control hover:bg-sunken`; `ghost` `text-ink underline-offset-4 hover:underline hover:bg-sunken`; `danger` `bg-danger text-white hover:bg-danger-hover`. Tamaños: `md` `h-control px-5 text-base`, `lg` `h-control-lg px-6 text-lg`, `sm` `h-10 px-4 text-sm` (solo acciones de tabla en escritorio). Todas `rounded-control font-semibold`. `disabled` / `aria-disabled`: `bg-disabled text-disabled-ink border-transparent cursor-not-allowed`. `pending`: conserva el color de su variante, muestra `Spinner` + `pendingLabel`, `aria-busy="true"` e ignora clics. `fullWidth`. Puede renderizarse como enlace. |
| `Spinner` | ambos | 20px (botón) o 40px (pantalla), trazo 2,5px, `currentColor` al 25% más un arco al 100%, gira 0,8 s. Con `prefers-reduced-motion` late en opacidad en vez de girar. |
| `TextField`, `TextArea`, `Select`, `DateField` | ambos | Label arriba `text-sm font-medium text-ink` + `mb-2`. Control `h-control rounded-control border border-control bg-surface px-4 text-base`; `hover:border-ink`; `focus-visible:outline-2 outline-ink outline-offset-2`. Ayuda debajo `text-sm text-ink-subtle mt-2`. Error: `border-danger`, el texto de ayuda se reemplaza por el error en `text-danger-ink` con un ícono de alerta 16px, `aria-invalid` y `aria-describedby`. Opcionales: `prefix` ("$"), `counter` (`text-sm text-ink-subtle`, alineado a la derecha, `aria-live="polite"` solo al pasar 120). `Select` y `DateField` son nativos. |
| `Avatar` | ambos | Tamaños 40, 56, 72, 96. Imagen `rounded-full object-cover`; sin URL, o si la imagen falla al cargar, iniciales (`initials` del contrato) en `bg-brand-tint text-brand-ink font-semibold`, a 40% del diámetro. `alt=""` (el nombre siempre está al lado). |
| `Alert` | ambos | Tonos `danger` (`bg-danger-tint text-danger-ink`, ícono de alerta) y `neutral` (`bg-sunken text-ink`, ícono de info). `rounded-control p-4 text-sm`, acción opcional a la derecha. `role="alert"` en `danger`, `role="status"` en `neutral`. |
| `StateMessage` | ambos | Pantalla o bloque centrado: ícono en círculo de 64px, título `text-xl font-semibold` (2xl en pantalla completa), texto `text-base text-ink-muted max-w-xs`, acción opcional. Para vacíos, "no disponible" y errores de carga. Tonos del círculo: `neutral` `bg-sunken text-ink-muted`, `success` `bg-success-tint text-success`, `danger` `bg-danger-tint text-danger`. |
| `BrandMark` | ambos | Cuadrado de 24px `rounded-badge bg-brand` con un glifo QR en `ink`, más "Propina QR" `text-sm font-semibold`. |
| `AmountInput` | tip-web | El monto es un `<input type="text" inputmode="numeric" autocomplete="off">` con label visible: el título de la sección es su `<label for>` (dentro de un `h2`, así sirve de título y de nombre accesible). `aria-describedby` apunta a la ayuda o al error. Clases: `h-amount-h w-full supports-[field-sizing:content]:w-auto field-sizing-content min-w-amount-w max-w-full px-4 bg-transparent border-0 border-b-2 border-control text-center text-amount-lg tabular-nums text-ink placeholder:text-control`; `hover:border-ink`; foco `focus-visible:border-ink focus-visible:outline-none` (el subrayado en tinta más el cursor son el indicador: 4,6:1 contra el subrayado sin foco); error `border-danger` + `aria-invalid="true"`. Vacío muestra el placeholder "$0". Crece con lo escrito desde 220px (`field-sizing: content`); donde el navegador no lo soporta ocupa el ancho de la columna. El valor se ve siempre formateado (`$3.500`): se descartan los no dígitos, se agrupa con puntos y el cursor queda al final; acepta tantos dígitos como el máximo más uno, para que el error del máximo se pueda ver. Al enfocarlo con un valor puesto se selecciona todo, así escribir reemplaza en vez de sumar dígitos. `readOnly` al enviar. |
| `AmountPill` + grupo | tip-web | `<div role="group" aria-label="Montos sugeridos">` en `grid grid-cols-[repeat(auto-fit,minmax(5rem,1fr))] gap-2 w-full mt-2`: tres en una fila a 390, y con texto grande pasan a dos filas en vez de recortarse. Cada pill es un `<button type="button" aria-pressed>`, no un radio: es un atajo que llena el número, y con un monto escrito ninguna está elegida. `h-control rounded-full border border-control bg-surface px-3 text-base font-semibold tabular-nums text-ink`; `hover:border-ink`; `focus-visible:outline-2 outline-offset-2 outline-ink`; marcada `bg-brand-tint border-ink ring-1 ring-inset ring-ink` + `aria-pressed="true"`. Al enviar: `aria-disabled="true"`, ignora toques, sin hover (el formulario entero queda al 70%). Una pill está marcada cuando el valor del número es igual al suyo: se calcula, no se guarda aparte. |
| `ActionBar` | tip-web | Pie fijo en el celular: `sticky bottom-0 bg-surface shadow-bar px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]`. Desde `md` sigue fijo al pie de la ventana, dentro de la tarjeta (`-mx-6 -mb-6 px-6 pb-5 rounded-b-card`): en 1280 × 800 el formulario completo no entra y el botón tiene que verse sin desplazar. |
| `AppShell` | backoffice | `TopBar` (56px, `BrandMark` + "Salir") y `TabBar` (`h-tabbar`, 4 destinos) por debajo de `lg`; `Sidebar` (`w-sidebar`) desde `lg`. Ver Backoffice, Navegación. |
| `PageHeader` | backoffice | `h1` + acción principal a la derecha; en el celular la acción queda a la derecha con texto corto ("Agregar"). |
| `Badge` | backoffice | `rounded-badge px-2 py-0.5 text-xs font-semibold`. Tonos: `success` (Aprobada), `danger` (Rechazada), `neutral` `bg-sunken text-ink-muted` (Pendiente, Vencida, Inactivo). |
| `Table`, `ListRow` | backoffice | Tabla en `bg-surface rounded-card border border-line`, encabezado `bg-sunken text-xs font-semibold uppercase tracking-wide text-ink-muted`, celdas `px-4 py-3`, filas `border-t border-line hover:bg-sunken/60`. `ListRow` es la versión del celular: `min-h-16 px-4 py-3`, toda la fila es enlace, chevron a la derecha. |
| `Pagination` | backoffice | "1–20 de 134" `text-sm text-ink-muted` + `Button secondary sm` "Anterior" y "Siguiente", deshabilitados en los extremos. En el celular, los dos botones `md` a lo ancho. |
| `Sheet`, `Dialog` | backoffice | `<dialog>` nativo con foco atrapado y Esc. `Sheet` sube desde abajo, `rounded-t-sheet shadow-sheet`, alto máximo 90%. `Dialog` centrado, `max-w-sm rounded-card`. |
| `SegmentedControl` | backoffice | `role="radiogroup"`, `h-10 rounded-control bg-sunken p-1`; opción elegida `bg-surface shadow-card font-semibold`. |

### Montos y fechas

- Montos: `formatArs(cents)` da `$2.000` (agrupado `es-AR`, sin espacio, sin decimales si son cero; `$2.000,50` si los hay). Siempre `tabular-nums`.
- Fechas del backoffice: `07/12/2026 12:04` en `America/Argentina/Buenos_Aires`.

## tip-web

Fondo `bg-surface` en el celular; desde `md`, `bg-canvas` con el contenido en una tarjeta `max-w-form mx-auto bg-surface rounded-card shadow-card p-6` centrada, con `BrandMark` arriba. 768 y 1280 son la misma composición: la tarjeta centrada (en 1280 con más aire, `py-16`). En el celular, `BrandMark` va centrado en una fila de 48px.

### `/t/{codigo}` (T1 a T11)

El selector de monto se eligió entre tres opciones dibujadas (monto a la vista, barra de tres sugeridos, ajustar con − / +): quedó "monto a la vista", que arranca en $0 sin nada elegido.

Orden: `BrandMark` → `Avatar` 72 (96 desde `md`) centrado → nombre `text-2xl font-semibold` → "en {restaurant.name}" `text-base text-ink-muted` → sección del monto, centrada en el eje del encabezado (`flex flex-col items-center gap-2`: título `mb-1`, número, ayuda, pills) → mensaje → nombre → `ActionBar`. Mensaje y nombre siguen alineados a la izquierda. Nombre y local hacen corte de línea normal (sin truncar) y se centran; un nombre de 80 caracteres ocupa hasta tres líneas (T3).

| Elemento | Texto exacto | Comportamiento |
| --- | --- | --- |
| Título de sección | ¿Cuánto querés dejar? | `text-lg font-semibold text-center`; es el `<label>` del número, dentro de un `h2`. |
| Monto | Placeholder "$0", ayuda "Entre $100 y $100.000" | `AmountInput`. Arranca vacío (se ve "$0" atenuado) y sin sugerencia elegida. Tocarlo abre el teclado numérico, que tapa el botón hasta cerrarlo, igual que mensaje y nombre. Ayuda centrada debajo (`text-sm text-ink-subtle`). Límites desde `amount.minCents`/`maxCents`. |
| Sugeridos | $1.000 · $2.000 · $5.000 | `AmountPill`, uno por valor de `amount.suggestedCents` (si viene vacío, la fila no se muestra). Tocar una pill reemplaza el número por su valor, borra el error y deja el foco en la pill. Tocar la pill ya marcada no cambia nada. |
| Pill marcada | — | Regla (T11): está marcada la pill cuyo valor es igual al del número, también si se escribió a mano; escribir otro valor la desmarca (T10). |
| Error de monto | "El máximo es $100.000." / "El mínimo es $100." | Reemplaza la ayuda, con ícono de alerta 16px en `text-danger-ink`. Por encima del máximo, al instante; por debajo del mínimo, al salir del número o al tocar Pagar (para que "5" camino a "500" no marque error). Se borra al corregir el valor o al tocar una pill. |
| Mensaje | Label "Mensaje (opcional)", contador "0/140" | `TextArea` de 3 filas, `maxLength=140`. |
| Nombre | Label "Tu nombre (opcional)" | `maxLength=60`, `autocomplete="given-name"`. |
| Botón | Pagar propina · $2.000 | `Button primary lg fullWidth`. Sin monto válido: "Pagar propina", `aria-disabled`; tocarlo lleva el foco al número (si está bajo el mínimo, primero muestra ese error; vacío, sin error). |
| Nota bajo el botón | Vas a pagar en MockPay. | `text-sm text-ink-subtle text-center mt-2`. Anticipa el cambio de marca. |

**A 390, 768 y 1280.** 390 es la base: la sección del monto ocupa la columna de 350px; el número mide 72px de alto y al menos 220px de ancho y crece con lo escrito ("$100.000" mide unos 250px), y las tres pills de 48px reparten el ancho. 768 y 1280 son la misma columna dentro de la tarjeta de 440px (392px útiles), sin otros cambios; el hover de las pills solo existe con puntero. Con texto grande (200%) las pills pasan a dos filas por su `minmax(5rem, …)`, y si el número no entra en el ancho, el input desplaza su contenido como cualquier campo; el monto completo se sigue leyendo en el botón.

**Estados**

| Estado | Artboard | Qué se ve |
| --- | --- | --- |
| Cargando | T4 | Skeleton `bg-sunken animate-pulse`: círculo de 72, dos barras (60% y 40%); centrados, la barra del título, un bloque de 220 × 72 y tres pills `rounded-full` de 48px; después la etiqueta y el área del mensaje. Sin texto. |
| Cargada, con foto | T1 (390) | El número en "$0" atenuado, ninguna pill marcada, botón deshabilitado. |
| Sugerencia elegida, en escritorio | T1 (1280) | La misma columna en la tarjeta: "$2.000" marcada, hover sobre "$5.000" (`border-ink`). |
| Monto elegido, sin foto | T2 | Avatar con iniciales; pill "$2.000" marcada y "$2.000" en el número; mensaje y nombre completos; botón activo. |
| Otro monto escrito | T10 | Número con foco (subrayado `ink` + cursor) en "$3.500"; ninguna pill marcada; botón "Pagar propina · $3.500". |
| Regla: escrito igual a un sugerido | T11 | Escribió 5000: el número dice "$5.000" y la pill "$5.000" se marca sola. |
| Sobre el máximo, nombre largo | T3 | Número en "$150.000" con subrayado `danger` y "El máximo es $100.000." en lugar de la ayuda; ninguna pill marcada; botón deshabilitado. |
| Enviando | T5 | Botón `pending`: spinner + "Preparando el pago…"; número, pills y campos de solo lectura, todo el formulario al 70%. Se queda así hasta que el navegador sale al checkout. |
| Error al pagar | T6 | `Alert danger` dentro del `ActionBar`, sobre el botón (ver tabla de errores). Botón activo otra vez. |
| No disponible | T7 (390 y 1280) | `StateMessage neutral` con ícono QR: **"Este QR no está disponible"** / "Pedí ayuda al personal del local." Sin botón, sin formulario. Para 404 `STAFF_NOT_FOUND` (código inexistente, inválido o persona inactiva) al cargar o al pagar. |
| Error de carga | T8 | `StateMessage neutral` con ícono sin conexión: **"No pudimos cargar la página"** / "Revisá tu conexión y probá de nuevo." + `Button primary` "Reintentar". |
| Foto que no carga | T9 | La URL existe pero la imagen falla: se ven las iniciales, sin aviso. |

**Errores al tocar Pagar**

| Respuesta | Texto | Además |
| --- | --- | --- |
| Red caída, 502 `PAYMENT_PROVIDER_UNAVAILABLE` o `UPSTREAM_UNAVAILABLE`, 500 | No pudimos conectar con el medio de pago. Probá de nuevo en un momento. | Se reintenta con la misma `Idempotency-Key` (los valores no cambiaron). |
| 429 `RATE_LIMITED` | Hiciste muchos intentos seguidos. Esperá un minuto y probá de nuevo. | — |
| 422 `AMOUNT_OUT_OF_RANGE` | (bajo el número, en lugar de la ayuda) El monto tiene que estar entre $100 y $100.000. | También si el monto vino de una pill: es el mismo campo. El foco va al número. |
| 409 `TIP_NOT_PAYABLE`, 422 `IDEMPOTENCY_KEY_REUSED`, 400 | No pudimos iniciar el pago. Probá de nuevo. | Se genera una clave nueva. |
| 404 `STAFF_NOT_FOUND` | — | Cambia a "No disponible" (T7). |

### `/resultado/{tipId}` (R1 a R8)

Columna centrada: `BrandMark`, `StateMessage` a pantalla completa (círculo 64), monto `text-amount` y "Para {staff.displayName} en {restaurant.name}" `text-ink-muted`. Contenedor `aria-live="polite"`. Nunca lee `payment_id` de la URL.

| Estado | Artboard | Título | Texto | Acción |
| --- | --- | --- | --- | --- |
| `approved` | R1 (390 y 1280) | ¡Gracias por tu propina! | Monto + "Para Ana Pérez en Bar Central" + "Pagada el 07/12/2026 a las 12:04" (`paidAt`) | Ninguna. Círculo `success` con tilde. |
| `pending`, primeros 90 s | R2 | Confirmando tu pago… | Esto suele tardar unos segundos. | Ninguna. `Spinner` 40 en el círculo. Consulta cada 2 s. |
| `pending` a los 90 s | R3 | Tu pago se está procesando | Puede tardar unos minutos. No hace falta que pagues de nuevo. | `Button primary` "Consultar de nuevo": una consulta (botón `pending` "Consultando…"); si sigue `pending`, debajo aparece "Sigue en proceso. Última consulta: 12:06." `text-sm text-ink-subtle`. Círculo `neutral` con reloj. |
| `rejected` | R4 | El pago no se completó | No se te cobró nada. Podés intentarlo de nuevo. | `Button primary` "Intentar de nuevo" → `/t/{publicCode}`. Círculo `danger` con cruz. |
| `rejected` sin código conocido | R5 | El pago no se completó | No se te cobró nada. Para intentarlo de nuevo, escaneá otra vez el QR. | Ninguna (ver Abierto). |
| `expired` | R6 | El pago venció | Pasó el tiempo para completarlo y no se te cobró nada. | "Intentar de nuevo", igual que R4. Círculo `neutral` con reloj. |
| 404 `TIP_NOT_FOUND` | R7 | No encontramos este pago | Revisá el link o escaneá de nuevo el QR. | Ninguna. Sin monto. |
| Primera consulta falla | R8 | No pudimos consultar tu pago | Revisá tu conexión y probá de nuevo. | "Reintentar". Un error en medio del sondeo se ignora y se sigue consultando dentro de los 90 s. |

Antes de la primera respuesta se muestra R2 sin monto (sin skeleton aparte). Monto y destinatario aparecen en todos los estados con datos.

## backoffice-web

### Navegación (B5, B7, B10)

| Ancho | Composición |
| --- | --- |
| 390 | `TopBar` 56px `bg-surface border-b border-line`: `BrandMark` a la izquierda, `Button ghost sm` "Salir" a la derecha. Contenido `px-5 py-6 pb-[calc(var(--spacing-tabbar)+24px)]`. `TabBar` fija abajo, `h-tabbar` + safe area, cuatro destinos iguales: ícono 24 + etiqueta `text-xs font-medium`; activo `text-ink font-semibold` con barra de 2px `bg-ink` arriba; inactivo `text-ink-subtle`. |
| 768 | Igual que 390 con `px-6`; las listas de propinas siguen como tarjetas (la tabla necesita 1024). |
| 1280 (desde `lg`) | `Sidebar` fija `w-sidebar bg-surface border-r border-line p-4`: `BrandMark`, luego los cuatro destinos (`h-11 rounded-control px-3`, ícono 20 + texto `font-medium`; activo `bg-sunken font-semibold`, hover `bg-sunken/60`), y al pie el email del admin `text-sm text-ink-muted truncate` + "Salir". Contenido `max-w-content px-8 py-8` sobre `bg-canvas`. Sin `TopBar` ni `TabBar`. |

Orden de destinos: Resumen, Propinas, Personal, Locales. El login y las páginas de error de sesión no llevan shell. Un 401 en cualquier pantalla lleva a `/login?motivo=sesion-vencida&volver=<ruta>`.

### Login (B1 a B4)

Tarjeta `max-w-form` centrada sobre `bg-canvas` (en 390 sin tarjeta, sobre `bg-surface`). `BrandMark`, título "Ingresar" `text-2xl font-semibold`, subtítulo "Panel de administración" `text-ink-muted`. Campos "Email" (`type=email`, `autocomplete=username`) y "Contraseña" (`autocomplete=current-password`, botón "Mostrar"/"Ocultar" dentro del campo). `Button primary lg fullWidth` "Ingresar"; `pending` "Ingresando…".

| Estado | Artboard | Qué se ve |
| --- | --- | --- |
| Campos vacíos al enviar | — | Error en el campo: "Ingresá tu email." / "Ingresá tu contraseña." |
| 401 `INVALID_CREDENTIALS` | B2 | `Alert danger` sobre el botón: "El email o la contraseña no son correctos." Se conserva el email, se vacía la contraseña. |
| 429 | B3 | `Alert danger`: "Hiciste muchos intentos. Probá de nuevo en {n} segundos." con `Retry-After`; el botón queda deshabilitado hasta entonces y el número baja cada segundo. |
| Sesión vencida | B4 | `Alert neutral` arriba del formulario: "Tu sesión venció. Ingresá de nuevo." Tras ingresar vuelve a `volver`. |

### Resumen (B5, B6)

- **Período**: `Select` "Período" con Este mes (por defecto), Mes pasado, Últimos 7 días, Hoy, Elegir fechas. "Elegir fechas" muestra dos `DateField` "Desde" y "Hasta" (Hasta con `min` = Desde). Debajo, el rango en palabras: "1 al 31 de diciembre de 2026" `text-sm text-ink-muted`. "Este mes" pide del 1 al último día del mes.
- **Totales**: dos tarjetas lado a lado en todos los anchos: "Total cobrado" `text-amount` y "Propinas aprobadas" `text-3xl font-bold`.
- **Por local** y **Por persona**: en 1280, dos tablas una debajo de otra (Local · Propinas · Total; Persona · Local · Propinas · Total). En 390 y 768, `ListRow` sin chevron: nombre y "Bar Central · 2 propinas" a la izquierda, total a la derecha. Orden del contrato (total desc, nombre).
- **Filas en $0**: se muestran, en `text-ink-subtle`, al final por el orden del contrato. Persona inactiva con propinas: `Badge neutral` "Inactivo" junto al nombre.
- **Período sin propinas aprobadas** (`totalCents == 0`, B6): tarjetas en $0 y 0, y en lugar de las dos listas un `StateMessage neutral` "No hubo propinas aprobadas en este período." Sin acción.
- Las filas no enlazan al listado: el resumen cuenta por `paidAt` y el listado filtra por `createdAt`, y un enlace mostraría números distintos.

### Propinas (B7 a B9)

- **Filtros**: Local (`Select`, "Todos los locales"), Persona (`Select`, "Todas las personas"; con un local elegido, solo su personal; los inactivos con "(inactivo)"), Estado (Todos, Aprobada, Pendiente, Rechazada, Vencida), Desde, Hasta.
  - 1280: en una fila sobre la tabla, se aplican al cambiar; "Limpiar filtros" `ghost` aparece si hay alguno.
  - 390 y 768: `Button secondary` "Filtros" con la cantidad activa ("Filtros · 2") que abre un `Sheet` con los cinco campos, `Button primary fullWidth` "Ver resultados" y `ghost` "Limpiar".
- **1280, tabla**: Fecha · Persona · Local · Monto (derecha) · Estado · Mensaje. El mensaje en una línea con `truncate` y `title` completo; `payerName` debajo, "de Juan", `text-ink-subtle`. `providerPaymentId` no se muestra.
- **390/768, tarjetas** (`ListRow` sin chevron): monto `font-semibold` + `Badge` a la derecha; "Ana Pérez · Bar Central"; fecha `text-sm text-ink-subtle`; mensaje entre comillas en `line-clamp-2` con "— Juan".
- Estados: cargando (5 filas skeleton); sin propinas nunca (`StateMessage` "Todavía no hay propinas" / "Cuando alguien deje una propina con un QR, aparece acá."); sin resultados con filtros (B9: "No hay propinas con estos filtros" + `Button secondary` "Limpiar filtros"); 422 `INVALID_DATE_RANGE` (error en Hasta: "Tiene que ser igual o posterior a Desde."); `Pagination` al pie.

### Personal (B10 a B16)

- **Listado**: `PageHeader` "Personal" + "Agregar persona" (390: "Agregar"). Filtros: `Select` Local y `SegmentedControl` Activos (por defecto) · Inactivos · Todos. 1280: tabla Persona (`Avatar` 40 + nombre) · Local · Estado ("Activo" en `text-ink-muted`, `Badge neutral` "Inactivo") · chevron; toda la fila lleva a la ficha. 390/768: `ListRow` con `Avatar` 40.
- **Vacíos**: sin locales (B11): "Primero creá un local" / "Cada persona pertenece a un local." + "Crear local". Con locales y sin personas: "Todavía no hay personal" + "Agregar persona". Con filtros: "No hay personas con estos filtros" + `ghost` "Ver todo el personal".
- **Formulario** (alta y edición, B12; link inválido B13; imagen que no carga B13b): `max-w-form`. Campos: "Nombre" (1..80), "Local" (`Select`), "Foto (link, opcional)" con ayuda "Pegá un link a una imagen que empiece con https://. Si lo dejás vacío, se ven las iniciales.". A la izquierda del formulario en 1280 (arriba en 390), una vista previa: `Avatar` 96 + nombre, que se actualiza al escribir. Errores: "Ingresá el nombre.", "Elegí un local.", "El link tiene que empezar con https://.". Si la URL es válida pero la imagen no carga, la vista previa muestra iniciales y debajo, en `text-ink-subtle`: "No pudimos mostrar esa imagen." (no bloquea guardar). Botones: `primary` "Guardar" (alta: "Crear persona") y `ghost` "Cancelar". Guardar lleva a la ficha. 422 `RESTAURANT_NOT_FOUND`: error en Local "Ese local ya no existe. Elegí otro."
- **Ficha** `/personal/{id}` (B14, B15): cabecera con `Avatar` 72, nombre `text-2xl`, local y `Badge` si está inactiva. Tarjeta **QR**: imagen SVG 240px (200 en 390) con borde `line`, el link `tipUrl` `text-sm text-ink-muted break-all` con `ghost sm` "Copiar link" (al copiar: "Copiado" por 2 s), `Button primary` "Descargar PNG" y `secondary` "Descargar SVG" (enlaces con `download=true`). Tarjeta **Datos**: filas resumen Nombre · Local · Foto ("Con foto" / "Iniciales") con un solo `ghost` "Editar" en el título de la tarjeta. Al pie, `Button secondary` "Desactivar".
  - 1280: QR a la izquierda (columna de 360px, las dos descargas una debajo de otra) y a la derecha Datos y una tarjeta **Estado** ("Activo. Su QR acepta propinas." + "Desactivar"). 390/768: QR primero (descargas lado a lado), después Datos, después "Desactivar" a lo ancho.
  - **Inactiva** (B15): `Alert neutral` arriba: "Su QR está desactivado y no acepta propinas." La acción principal pasa a ser `Button primary` "Reactivar" (sin confirmación); las descargas siguen disponibles como `secondary`.
- **Desactivar** (B16): `Dialog` "¿Desactivar a Ana Pérez?" / "Su QR deja de aceptar propinas. Las propinas anteriores se conservan y podés volver a activar su QR cuando quieras." → `danger` "Desactivar" y `secondary` "Cancelar". El texto evita el género (no sabemos el de cada persona).

### Locales (B17 a B19)

- Listado: `PageHeader` "Locales" + "Agregar local". 1280: tabla Nombre · Dirección · Creado · "Editar" (`ghost sm`). 390/768: `ListRow` nombre + dirección `text-sm text-ink-muted`, con "Editar" visible a la derecha en vez de chevron.
- Formulario: "Nombre" (1..120) y "Dirección" (1..200); errores "Ingresá el nombre." / "Ingresá la dirección."; "Crear local" / "Guardar" y "Cancelar". Guardar vuelve al listado.
- Vacío: "Todavía no hay locales" / "Empezá por el primero; después vas a poder sumar a su personal." + "Agregar local".

### Errores comunes del backoffice

- Falla al cargar una lista o ficha: `StateMessage neutral` "No pudimos cargar los datos." / "Probá de nuevo en un momento." + "Reintentar" (B20).
- Falla al guardar (500, 502): `Alert danger` arriba del formulario, "No pudimos guardar los cambios. Probá de nuevo."; `VALIDATION_ERROR` se mapea a cada campo por `details[].path`.
- 404 de una ficha: "No encontramos a esta persona" / "No encontramos este local" + "Volver al listado".

## mock-pay

Sin los tokens de Propina QR: CSS propio dentro de la página, índigo `#4338CA` (blanco encima 7,9:1), radios de 6px, fondo `#F3F4F6`, misma familia del sistema. Es server-side HTML; los botones son un `<form>` que hace `POST /checkout/{id}/confirm`.

### Checkout (C1 a C3, 390; en escritorio, la misma tarjeta de 420px centrada)

- Barra superior índigo con "MockPay" y una pastilla "Entorno de prueba".
- Tarjeta: "Pagás" `text-sm`, monto "$ 2.000,00" grande con "ARS" (formato de pasarela, distinto a propósito), la `description` ("Propina para Ana Pérez en Bar Central"), y "Vence a las 12:15".
- Tres botones a lo ancho, 52px: **Aprobar** (relleno índigo), **Rechazar** (borde gris, texto rojo `#B91C1C`), **Dejar pendiente** (solo texto). Al enviar se deshabilitan los tres y el elegido dice "Procesando…" (un `onsubmit` de una línea; sin JS funciona igual).
- Pie: "Pago simulado. No se mueve dinero real."
- Pago en estado final o vencido (C3): "Este pago ya fue aprobado" / "rechazado" / "venció" + botón "Volver al comercio" (`return_url?payment_id=`). Id inexistente: "No encontramos este pago." sin botón.

### Panel `/panel` (C4, escritorio)

Título "MockPay · Panel", los modos activos como pastillas ("Webhook duplicado: no", "Demora: 0 s"), y dos tablas densas (`13px`, filas de 36px) con las columnas del contrato: **Pagos** y **Webhooks enviados**. Estado de entrega con color de texto (verde `succeeded`, gris `pending`, rojo `failed`). En el celular las tablas se desplazan en horizontal; es una herramienta de desarrollo.

## Accesibilidad

- Áreas táctiles: botones 48–56px, número del monto 72px de alto, pills de monto 48px, filas 64px, pestañas 64px; ningún objetivo por debajo de 40px (los `sm` solo en escritorio).
- Foco visible en todo con `outline-ink` de 2px y 2px de separación; en el botón primario la separación blanca lo despega del fondo tinta. La excepción es el número del monto: su foco es el subrayado de 2px que pasa de `control` a `ink`, más el cursor.
- Orden de foco en `/t`: número del monto → $1.000 → $2.000 → $5.000 → mensaje → nombre → Pagar (el `ActionBar` va al final del DOM). Las pills son botones sueltos con Tab, no un grupo de flechas. En el resultado, el foco va al título cuando cambia el estado.
- Lector de pantalla en `/t`: el número se anuncia como "¿Cuánto querés dejar?, editar texto" con la ayuda o el error como descripción; cada pill, como "$2.000, botón de alternancia, presionado / no presionado" dentro de "Montos sugeridos".
- Estados que cambian solos (sondeo, contador de 429) se anuncian con `aria-live="polite"`; los errores con `role="alert"`.
- Semántica: un `h1` por pantalla (nombre de la persona en `/t`, título del estado en el resultado, título de página en el backoffice); navegación en `<nav aria-label="Principal">` con `aria-current="page"`; tablas con `<th scope="col">`.
- Contrastes en `tokens.md`. El fondo ámbar claro no lleva información solo: la pill marcada también pasa a borde de 2px en tinta y tiene `aria-pressed="true"`. El "$0" vacío del número va en `control` (3,7:1), válido para texto grande.
- `prefers-reduced-motion`: sin giro ni pulso; los skeleton quedan quietos.

## Resuelto

- `GET /tip/tips/{tipId}` devuelve `staff.publicCode` (`contracts/bff-public.md`), así "Intentar de nuevo" (R4, R6) vuelve a `/t/{publicCode}`. Si la respuesta es 404, se ve R5.
- Los tokens viven en `packages/design-tokens/theme.css` (`architecture.md`, Monorepo y paquetes compartidos).
