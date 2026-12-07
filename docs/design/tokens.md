# Tokens de diseño

Los tokens de tip-web y backoffice-web: colores, tipografía, espaciado, radios y sombras, en un bloque `@theme` de Tailwind v4. Los dos frontends leen los mismos valores; los componentes usan solo estas utilidades (`bg-surface`, `text-ink-muted`, `rounded-control`), nunca un hex o un px sueltos. mock-pay **no** los usa: es "otra empresa" y tiene su propia hoja mínima (`spec.md`, mock-pay).

Las pantallas que los usan están en `spec.md`; cómo se ven, en `artboards.html`.

## Dónde viven

Propuesta: un paquete solo de CSS, `packages/design-tokens/theme.css`, que cada frontend importa desde su `globals.css`:

```css
@import "tailwindcss";
@import "@propina-qr/design-tokens/theme.css";
```

`architecture.md` hoy solo permite `packages/config` y `packages/bff-contract`; agregar este paquete es un cambio de arquitectura que tiene que aprobarse (ver "Abierto" al final). La alternativa sin paquete nuevo es copiar el bloque en los dos `globals.css` con un test que compare que sean iguales.

## Dirección

Cálida y tranquila, como la luz de un bar a la tarde: fondo hueso, texto casi negro con un tono marrón, botones principales en tinta (al estilo de Airbnb) y un ámbar que aparece solo en la marca y en la selección del monto. El verde y el rojo quedan reservados para aprobado y para errores reales; "pendiente" es neutro.

## `@theme`

```css
@theme {
  /* Se borra la paleta por defecto: ningún componente usa bg-gray-100 ni text-red-600. */
  --color-*: initial;

  --font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;

  /* Superficies */
  --color-canvas: #F7F5F2;       /* fondo de página (backoffice, tip-web desde md) */
  --color-surface: #FFFFFF;      /* tarjetas, inputs, fondo de tip-web en el celular */
  --color-sunken: #EFEBE6;       /* skeleton, encabezado de tabla, hover de filas */
  --color-white: #FFFFFF;

  /* Texto y tinta */
  --color-ink: #1F1B16;          /* texto principal y botón primario */
  --color-ink-hover: #3A342D;    /* hover del botón primario */
  --color-ink-muted: #5C554D;    /* texto secundario */
  --color-ink-subtle: #756C62;   /* metadatos, contadores, filas en $0 */

  /* Bordes */
  --color-line: #E6E1DA;         /* divisores, borde de tarjeta (decorativo) */
  --color-control: #8C8379;      /* borde de input, chip y botón secundario (3,7:1) */

  /* Marca */
  --color-brand: #E8A33D;        /* ámbar: marca y punto de selección; nunca texto */
  --color-brand-tint: #FDF1DE;   /* fondo del chip elegido, iniciales del avatar */
  --color-brand-ink: #7A4B0B;    /* texto sobre brand-tint */

  /* Estados */
  --color-success: #1E7A4C;
  --color-success-ink: #17613C;
  --color-success-tint: #E6F4EC;
  --color-danger: #B4321F;
  --color-danger-hover: #962817;
  --color-danger-ink: #9A2A1A;
  --color-danger-tint: #FCEDEA;
  --color-disabled: #E6E1DA;
  --color-disabled-ink: #8C8379;

  /* Tipografía: la escala por defecto de Tailwind (xs 12/16 · sm 14/20 · base 16/24 · lg 18/28
     · xl 20/28 · 2xl 24/32 · 3xl 30/36) más un tamaño para montos. */
  --text-amount: 2.5rem;
  --text-amount--line-height: 1.1;
  --text-amount--letter-spacing: -0.02em;
  --text-amount--font-weight: 700;

  /* Radios */
  --radius-badge: 0.375rem;      /* 6px: badges de estado */
  --radius-control: 0.75rem;     /* 12px: botones, inputs, chips */
  --radius-card: 1rem;           /* 16px: tarjetas, tablas, diálogos */
  --radius-sheet: 1.5rem;        /* 24px: hoja inferior (filtros en el celular) */

  /* Sombras */
  --shadow-card: 0 1px 2px rgb(31 27 22 / 0.06), 0 4px 16px rgb(31 27 22 / 0.06);
  --shadow-bar: 0 -1px 0 rgb(31 27 22 / 0.08), 0 -8px 24px rgb(31 27 22 / 0.06);
  --shadow-sheet: 0 -8px 32px rgb(31 27 22 / 0.16);

  /* Medidas con nombre (la base --spacing de 4px queda igual) */
  --spacing-control: 3rem;       /* 48px: alto de input y botón md */
  --spacing-control-lg: 3.5rem;  /* 56px: botón lg y chip de monto */
  --spacing-tabbar: 4rem;        /* 64px: barra inferior del backoffice */
  --spacing-sidebar: 15rem;      /* 240px: barra lateral del backoffice */
  --container-form: 27.5rem;     /* 440px: columna de tip-web, login y formularios */
  --container-content: 70rem;    /* 1120px: contenido del backoffice */
}
```

Breakpoints: los de Tailwind sin cambios (`md` 768, `lg` 1024, `xl` 1280). Se escribe mobile-first: la clase sin prefijo es el celular.

## Uso

| Necesidad | Utilidades |
| --- | --- |
| Texto del cuerpo | `text-base text-ink` (16px: ningún input baja de 16px, para que iOS no haga zoom) |
| Texto secundario | `text-sm text-ink-muted` |
| Metadato, contador | `text-sm text-ink-subtle` |
| Título de pantalla | `text-2xl font-semibold text-ink` (celular) / `lg:text-3xl` (backoffice) |
| Monto destacado | `text-amount tabular-nums` |
| Montos en tablas | `font-semibold tabular-nums text-right` |
| Pesos de fuente | 400 cuerpo, 500 labels y navegación, 600 títulos y botones, 700 montos |
| Espaciado | pasos 1, 2, 3, 4, 5, 6, 8, 10, 12, 16 de la escala de 4px; márgenes de página `px-5` (celular), `md:px-6`, `lg:px-8` |
| Foco | `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink` en todo lo interactivo |

## Contraste (WCAG 2.2)

| Par | Ratio | Uso |
| --- | --- | --- |
| `ink` sobre `surface` / `canvas` | 17,1 / 15,7 | texto principal |
| `ink-muted` sobre `surface` / `canvas` | 7,3 / 6,7 | texto secundario |
| `ink-subtle` sobre `surface` / `canvas` | 5,2 / 4,7 | metadatos (AA texto normal) |
| `white` sobre `ink` / `ink-hover` | 17,1 / 12,3 | botón primario |
| `white` sobre `danger` | 6,2 | botón de peligro |
| `control` sobre `surface` | 3,7 | borde de inputs y chips (1.4.11 pide 3:1) |
| `brand-ink` sobre `brand-tint` | 6,6 | iniciales del avatar |
| `success-ink` sobre `success-tint` | 6,6 | badge Aprobada |
| `danger-ink` sobre `danger-tint` | 6,8 | badge Rechazada, alertas |
| `brand` sobre `surface` | 2,2 | **solo decorativo**: nunca texto ni borde único de un control |

## Modo oscuro

Fuera de alcance: no lo pide el desafío y duplicaría la verificación visual. Los tokens semánticos permiten agregarlo después redefiniendo los mismos nombres bajo `prefers-color-scheme: dark`.

## Abierto

- **El paquete `packages/design-tokens`** necesita una línea en `architecture.md` (Monorepo y paquetes compartidos) y en el ADR 0001. Es CSS sin código de dominio. Lo decide quien mantiene la arquitectura; si se rechaza, se copia el bloque con un test de igualdad.
