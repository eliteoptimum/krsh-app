# KRSH Rage Room

KRSH es un rage room (cuarto para romper cosas) con 4 salas. Este repositorio tiene todo el proyecto, versión **2.0.28**:

- **La página web** (`web/index.html`): paquetes, membresías, reglamento y crear cuenta.
- **La app** (`web/app.html`): reservar sala, logros, avisos, perfil, amigos, monedas, personaje y temporada.
- **El panel de staff** (`web/admin.html`): reservas, escáner QR, usuarios, membresías y ajustes de la página.
- **La base de datos** (Supabase): archivos SQL y funciones en `supabase/`.

Hoy la página y la app viven en Netlify (se sube la carpeta `web` arrastrándola). Este README explica cómo convertir la app en una **app de iPhone** y publicarla en la **App Store**.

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

---

## Seguridad: qué NO está en este repositorio

- La llave **publicable** de Supabase (`sb_publishable_...`) sí está en el código de la app. Eso es normal: está hecha para ir en la app y la protegen las reglas RLS de la base.
- **No** están (ni deben subirse nunca): la llave secreta `sb_secret_...`, la clave privada VAPID (`VAPID_PRIVADA`), el `KRSH_SECRETO`, ni los certificados de Apple Wallet. Esos van solo en Supabase → Edge Functions → Secrets.
- En `supabase/sql/04-notificaciones.sql` el secreto real se cambió por `PEGA_AQUI_TU_KRSH_SECRETO`.

---

## La base de datos (solo si se crea un proyecto de Supabase nuevo)

La base de datos actual de KRSH **ya tiene todo corrido**. No hay que volver a correr nada para publicar la app.

Solo si algún día se crea un proyecto de Supabase nuevo: en Supabase → SQL Editor, corre los archivos de `supabase/sql/` uno por uno, en orden (`01-base.sql`, luego `02-...`, hasta `14-desbloqueo.sql`). Antes de correr el `04`, cambia `PEGA_AQUI_TU_KRSH_SECRETO` por una clave inventada larga, y pon esa misma clave como `KRSH_SECRETO` en Edge Functions → Secrets. Después cambia la URL y la llave publicable en `web/app-krsh.js`, `web/app.js` y `web/admin.js`.

---

## Publicar KRSH en la App Store (paso a paso)

La app se convierte en app de iPhone con **[Capacitor](https://capacitorjs.com)**: mete la carpeta `web/` dentro de una app nativa, sin rehacer el diseño. Al abrirse, la app empieza directo en `app.html` (eso ya está configurado en `capacitor.config.json`).

### Lo que necesitas

1. Una **Mac** con la versión más nueva de **Xcode** (gratis en la Mac App Store).
2. Una cuenta de **Apple Developer** (99 USD al año), con la que se va a publicar.
3. **Node.js 24 o más nuevo** ([nodejs.org](https://nodejs.org), descarga la versión LTS).
4. **Git** (en la Mac se instala solo la primera vez que escribes `git` en la Terminal).

### Paso 1: bajar el proyecto

Abre la app **Terminal** en la Mac y escribe:

```bash
git clone https://github.com/eliteoptimum/krsh-app.git
cd krsh-app
npm install
```

### Paso 2: crear la app de iPhone

```bash
npx cap add ios
npx cap sync ios
npx cap open ios
```

Esto crea la carpeta `ios/` y abre el proyecto en Xcode.

> Cada vez que cambie algo en `web/`, corre `npx cap sync ios` para pasar los cambios a la app.

### Paso 3: configurar en Xcode

En Xcode, en la barra izquierda toca **App** (el ícono azul de hasta arriba) y luego el target **App**:

1. **Signing & Capabilities**
   - **Team:** elige la cuenta de Apple Developer (si no aparece: Xcode → Settings → Accounts → `+`).
   - **Bundle Identifier:** `mx.krsh.app` (o el que prefieras; debe ser único y tiene que coincidir con el `appId` de `capacitor.config.json`).
   - Deja marcado **Automatically manage signing**.
2. **General**
   - **Display Name:** `KRSH`
   - **Version:** `2.0.28`, **Build:** `1` (cada vez que subas una nueva, súbele al Build).
   - **Minimum Deployments:** deja el que trae.
   - Orientación: solo **Portrait**.
3. **Ícono:** abre `App/App/Assets.xcassets` → **AppIcon** y arrastra `recursos/krsh-icono-1024.png`.
4. **Info** (permisos que Apple pide explicar). Agrega estas filas:
   - `Privacy - Camera Usage Description`: `KRSH usa la cámara para escanear el código QR de las reservas.` (el escáner está en el panel de staff)
   - `Privacy - Photo Library Usage Description`: `KRSH usa tus fotos para cambiar el logo y el fondo de la página.` (también del panel de staff)

### Paso 4: probar

- Conecta un iPhone con cable (o elige un simulador arriba) y presiona **▶︎ (Run)**.
- Revisa: iniciar sesión, reservar, logros, perfil, personaje, y que el botón **Eliminar cuenta** funcione (Apple lo exige).

### Paso 5: crear la app en App Store Connect

En [appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **Apps** → **+** → **Nueva app**:

- **Nombre:** `KRSH Rage Room`
- **Idioma principal:** Español (México)
- **Bundle ID:** el mismo de Xcode (`mx.krsh.app`)
- **SKU:** `krsh-app`

### Paso 6: subir la app

1. En Xcode, arriba, elige **Any iOS Device (arm64)**.
2. Menú **Product → Archive**.
3. Cuando termine se abre el **Organizer**: **Distribute App → App Store Connect → Upload**.
4. En unos minutos aparece en App Store Connect → **TestFlight**. Ahí puedes invitar personas para probarla antes de publicar.

### Paso 7: llenar la ficha y mandar a revisión

En App Store Connect, en la versión de la app:

- **Capturas de pantalla** de iPhone de 6.9" (y las que pida). Puedes tomarlas en el simulador con ⌘S.
- **Descripción, palabras clave, URL de soporte** (puede ser la página de Netlify) y **política de privacidad** (una página publicada, obligatoria).
- **Privacidad de la app:** la app guarda correo, nombre, teléfono, fecha de nacimiento y reservas. No hay rastreo ni anuncios.
- **Clasificación por edad:** contesta el cuestionario; KRSH es para mayores de 15 años.
- **Información para la revisión:** pon una **cuenta demo** (correo y contraseña) para el revisor de Apple. Desde el panel de staff puedes activarle **"Todo desbloqueado"** para que vea todo.
- **Pagos:** las reservas y membresías son servicios que se usan **en el local**, así que se pueden cobrar en recepción o con Mercado Pago, sin compras dentro de la app de Apple. Las monedas y las piezas del personaje no se venden con dinero real.

Presiona **Enviar a revisión**. Apple suele contestar en 1 a 3 días.

---

## Cosas que hay que saber antes de enviar

- **Notificaciones push:** hoy la app usa Web Push (funciona cuando se instala desde Safari). Dentro de la app de iPhone ese tipo de notificaciones **no funciona**. Para tener notificaciones en la app de la App Store hay que agregar el plugin `@capacitor/push-notifications` y conectarlo con Apple Push (APNs). Es un trabajo aparte.
- **Apple Wallet:** el botón y la función `wallet-pase` están listos. Falta crear en la cuenta de Apple Developer un **Pass Type ID** y su certificado, y pegarlos en Supabase → Secrets (las instrucciones están al inicio de `supabase/functions/wallet-pase/index.ts`).
- **Rechazo por "solo es una página web" (guía 4.2 de Apple):** Apple a veces rechaza apps que solo muestran una página. KRSH tiene cuenta, reservas, logros, personaje y QR, lo que ayuda. Si la rechazan por eso, lo que más ayuda es agregar notificaciones nativas (punto de arriba) y Apple Wallet.
- **Iniciar sesión con Apple:** hoy solo hay correo y contraseña, así que no es obligatorio. Si un día se agrega Google u otro inicio de sesión, Apple exige también "Iniciar sesión con Apple".

---

## Subir cambios a la página (Netlify)

La página y la app web se siguen publicando igual: arrastra la carpeta `web/` a Netlify. Cuando cambies la versión, actualiza `web/version.json` para que la app avise "Nueva actualización disponible".
