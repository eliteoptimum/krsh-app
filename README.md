# KRSH Rage Room

KRSH es un rage room (cuarto para romper cosas) con 4 salas. Este repositorio tiene todo el proyecto, versión **2.1.0**:

- **La página web** (`web/index.html`): paquetes, membresías, reglamento y crear cuenta.
- **La app** (`web/app.html`): reservar sala, logros, avisos, perfil, amigos, monedas, personaje y temporada.
- **El panel de staff** (`web/admin.html`): reservas, escáner QR, usuarios, membresías y ajustes de la página.
- **La base de datos** (Supabase): archivos SQL y funciones en `supabase/`.

Hoy la página y la app viven en Netlify (se sube la carpeta `web` arrastrándola). Desde la 2.1.0 también es una **app de iPhone** (Capacitor) que se compila **sin Mac** en Codemagic.

**Para publicar en la App Store, siga [`docs/GUIA-APP-STORE.md`](docs/GUIA-APP-STORE.md).** Los cambios de esta versión están en [`docs/CAMBIOS-v2.1.0.md`](docs/CAMBIOS-v2.1.0.md).

El resumen completo del proyecto (marca, colores, precios, logros, lo que pide Apple) está en [`docs/KRSH-resumen-completo.md`](docs/KRSH-resumen-completo.md).

---

## Qué hay en cada carpeta

| Carpeta | Qué es |
|---|---|
| `web/` | Todo el sitio: página, app y panel de staff. HTML, CSS y JavaScript sin frameworks. Es exactamente lo que se sube a Netlify. |
| `supabase/sql/` | Los SQL de la base de datos, numerados en el orden en que se corren. |
| `supabase/functions/` | Las Edge Functions: `enviar-push` (notificaciones), `wallet-pase` (Apple Wallet) y `pagos-membresia` (borrador de Mercado Pago, **no está activo**). |
| `supabase/diagnostico/` | Consultas para revisar que las notificaciones estén bien. |
| `recursos/` | Ícono de la App Store (1024×1024) y el ícono en SVG. |
| `docs/` | El resumen completo del proyecto. |
| `package.json` y `capacitor.config.json` | La configuración para convertir `web/` en app de iPhone con Capacitor. |
| `ios/` | El proyecto de iPhone: plugin propio (Wallet, Calendario, widget, Actividad en Vivo, Siri) y el widget. |
| `codemagic.yaml` | La receta para que Codemagic compile la app y la suba a TestFlight. |
| `scripts/` | Herramientas: `npm run vendor` (empaca Supabase y Capacitor en `web/vendor/`) y `configurar-xcode.rb`. |

---

## Seguridad: qué NO está en este repositorio

- La llave **publicable** de Supabase (`sb_publishable_...`) sí está en el código de la app. Eso es normal: está hecha para ir en la app y la protegen las reglas RLS de la base.
- **No** están (ni deben subirse nunca): la llave secreta `sb_secret_...`, la clave privada VAPID (`VAPID_PRIVADA`), el `KRSH_SECRETO`, la clave de Apple Push (`APNS_KEY`, archivo `.p8`), ni los certificados de Apple Wallet. Esos van solo en Supabase → Edge Functions → Secrets.
- En `supabase/sql/04-notificaciones.sql` el secreto real se cambió por `PEGA_AQUI_TU_KRSH_SECRETO`.

---

## La base de datos (solo si se crea un proyecto de Supabase nuevo)

La base de datos actual de KRSH **ya tiene todo corrido**. No hay que volver a correr nada para publicar la app.

Solo si algún día se crea un proyecto de Supabase nuevo: en Supabase → SQL Editor, corre los archivos de `supabase/sql/` uno por uno, en orden (`01-base.sql`, luego `02-...`, hasta `14-desbloqueo.sql`). Antes de correr el `04`, cambia `PEGA_AQUI_TU_KRSH_SECRETO` por una clave inventada larga, y pon esa misma clave como `KRSH_SECRETO` en Edge Functions → Secrets. Después cambia la URL y la llave publicable en `web/app-krsh.js`, `web/app.js` y `web/admin.js`.

---

## Publicar KRSH en la App Store

La guía completa, sin Mac, está en [`docs/GUIA-APP-STORE.md`](docs/GUIA-APP-STORE.md) (Apple Developer, App Store Connect, Codemagic, Supabase y la ficha de la tienda).

Resumen técnico:

- `web/` es la app tal cual; Capacitor la mete en una app nativa que abre en `app.html`.
- Dentro de la app de iPhone se ocultan solo las cosas de la web: el aviso "Agregar a inicio" de Safari, los pagos "Próximamente", el acceso de staff y "Volver a la página".
- Funciones de Apple: notificaciones nativas (APNs), Apple Wallet (reserva y membresía), Agregar al Calendario, vibración, widget (inicio y pantalla de bloqueo), Actividad en Vivo con Dynamic Island, Siri y Atajos, enlaces universales.
- Si cambia algo en `web/`, Codemagic lo copia solo al compilar (`npx cap sync ios`).
- Si cambia el proyecto de iPhone, corra `ruby scripts/configurar-xcode.rb` (requiere `gem install xcodeproj`).

---

## Subir cambios a la página (Netlify)

La página y la app web se siguen publicando igual: arrastra la carpeta `web/` a Netlify. Cuando cambies la versión, actualiza `web/version.json` para que la app avise "Nueva actualización disponible".
