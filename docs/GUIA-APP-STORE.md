# KRSH · Guía para publicar la app en la App Store con Codemagic (v2.1.0)

Esta guía es para hacerse **sin Mac**: todo se hace en el navegador (sirve el iPad). Codemagic compila la app en sus Mac y la sube a TestFlight.

Tiempo aproximado: 1 a 2 horas la primera vez. Las veces siguientes, solo el paso 13 (un botón).

> Lo que dice **"me lo pasa"** es un dato que yo necesito para terminar la configuración. Puede mandármelo en el hilo del proyecto.

---

## Parte A · Apple Developer (developer.apple.com/account)

Necesita la membresía de Apple Developer activa (99 USD al año).

### 1. Su Team ID
- **Membership details** → copie el **Team ID** (10 letras y números, ej. `AB12CD34EF`).
- **Me lo pasa.** Lo uso para los enlaces universales (invitaciones de amigos que abren la app).

### 2. App Group (para que el widget lea la próxima reserva)
- **Certificates, IDs & Profiles → Identifiers → +** → **App Groups** → Continue.
- Description: `KRSH` · Identifier: `group.mx.krsh.app` → Register.

### 3. App ID de la app
- **Identifiers → +** → **App IDs** → **App**.
- Description: `KRSH` · Bundle ID **Explicit**: `mx.krsh.app`.
- En **Capabilities** marque:
  - **App Groups** → Configure → elija `group.mx.krsh.app`.
  - **Associated Domains**.
  - **Push Notifications**.
- Continue → Register.

### 4. App ID del widget
- **Identifiers → +** → **App IDs** → **App**.
- Description: `KRSH Widget` · Bundle ID **Explicit**: `mx.krsh.app.widget`.
- Capabilities: solo **App Groups** → Configure → `group.mx.krsh.app`.
- Continue → Register.

### 5. Clave de notificaciones (APNs)
- **Keys → +** → Key Name: `KRSH Push` → marque **Apple Push Notifications service (APNs)** → Configure → Environment: **Sandbox & Production** → Save → Continue → Register.
- **Download** el archivo `.p8` (Apple solo deja bajarlo **una vez**; guárdelo bien).
- Anote el **Key ID**.
- Este archivo va en Supabase (paso 15), nunca en GitHub.

### 6. Apple Wallet (Pass Type ID)
- **Identifiers → +** → **Pass Type IDs** → Description: `KRSH Reservas` · Identifier: `pass.mx.krsh.reservas` → Register.
- El certificado del pase necesita una "solicitud de firma" (CSR) que normalmente se hace en una Mac. Cuando llegue aquí, avíseme y le preparo la forma de generarlo sin Mac. Mientras no esté, el botón de Wallet simplemente no aparece en la app (no afecta la revisión de Apple).

---

## Parte B · App Store Connect (appstoreconnect.apple.com)

### 7. Clave API para Codemagic
- **Users and Access → Integrations → App Store Connect API → Team Keys → +**.
- Name: `Codemagic` · Access: **App Manager** → Generate.
- Descargue el `.p8` (también se baja una sola vez) y anote **Issuer ID** y **Key ID**.

### 8. Crear la app
- **Apps → + → New App**:
  - Platform: **iOS** · Name: `KRSH Rage Room` · Primary language: **Spanish (Mexico)**
  - Bundle ID: `mx.krsh.app` · SKU: `krsh-app` · User Access: Full Access.
- Ya creada: **App Information → General → Apple ID** (un número, ej. `6741234567`). **Me lo pasa**: va en `codemagic.yaml`.

---

## Parte C · Codemagic (codemagic.io)

### 9. Cuenta y repositorio
- Entre a codemagic.io con **GitHub** y dé acceso al repositorio `eliteoptimum/krsh-app`.
- **Add application** → GitHub → `krsh-app` → tipo **codemagic.yaml**.

### 10. Conectar la clave API
- **Team settings → Team integrations → Developer Portal → Manage keys → Add key**.
- **Nombre exacto:** `KRSH App Store` (así se llama en `codemagic.yaml`).
- Pegue Issuer ID, Key ID y suba el `.p8` del paso 7.

### 11. Certificado de distribución
- **Team settings → Code signing identities → iOS certificates → Generate certificate**.
- Tipo **Apple Distribution**, con la clave `KRSH App Store`. Póngale un nombre de referencia, ej. `krsh-distribucion`.

### 12. Perfiles de App Store (dos)
En **developer.apple.com → Profiles → +**:
- **App Store Connect** → App ID `mx.krsh.app` → elija el certificado del paso 11 → nombre `KRSH App Store` → Generate.
- Repita con el App ID `mx.krsh.app.widget` → nombre `KRSH Widget App Store`.

Luego en Codemagic: **Code signing identities → iOS provisioning profiles → Fetch profiles** y elija los dos.

> Si después cambia algo de las Capabilities (pasos 3 y 4), hay que regenerar estos perfiles y volver a hacer "Fetch".

### 13. Compilar
- En la app de Codemagic → **Start new build** → workflow **KRSH iOS (TestFlight)** → rama `main` (o la rama de la versión) → Start.
- Tarda 15 a 25 minutos. Si sale bien, la app aparece en **App Store Connect → TestFlight** unos minutos después.
- Si falla, mándeme captura del paso en rojo (o el log) y lo corrijo.

---

## Parte D · Supabase y Netlify

### 14. Subir la página (Netlify)
- Arrastre la carpeta `web/` como siempre. Ahora incluye `privacidad.html` y la carpeta `.well-known` (enlaces universales).
- Revise que abra `https://SU-DIRECCION/privacidad.html` y `https://SU-DIRECCION/.well-known/apple-app-site-association`.

### 15. Secrets de las funciones (Supabase → Edge Functions → Secrets)
| Secret | Valor |
|---|---|
| `APNS_KEY` | El texto completo del `.p8` del paso 5 (ábralo con un editor de texto y copie todo, incluidas las líneas BEGIN y END) |
| `APNS_KEY_ID` | El Key ID del paso 5 |
| `APNS_TEAM_ID` | El Team ID del paso 1 |
| `WALLET_LAT`, `WALLET_LNG` | (Opcional) Coordenadas del local, ej. `22.2331` y `-97.8611`. Hacen que el pase salga solo al llegar |

### 16. Actualizar las funciones
- **Edge Functions → enviar-push** → pegue `supabase/functions/enviar-push/index.ts` (versión 6) → Deploy.
- **Edge Functions → wallet-pase** → pegue `supabase/functions/wallet-pase/index.ts` → Deploy.
- Abra `https://sseazzbijktxiooytmiq.supabase.co/functions/v1/enviar-push` en el navegador: debe decir `"version": 6` y `"apns": true`.

### 17. Dirección de regreso del correo
- **Authentication → URL Configuration → Redirect URLs** → agregue `https://SU-DIRECCION/app.html`.

No hay SQL nuevo en esta versión: la base de datos se queda igual.

---

## Parte E · Probar y enviar a revisión

### 18. Probar en TestFlight (en su iPhone)
Instale **TestFlight** desde la App Store y acepte la invitación. Revise:
- Iniciar sesión, reservar, logros, perfil, personaje, amigos.
- **Notificaciones:** Perfil → Configuración → Notificaciones → activar → "Mandarme una notificación de prueba".
- **Calendario:** en su reserva, "Agregar al calendario".
- **Widget:** mantenga presionada la pantalla de inicio → + → KRSH.
- **Actividad en Vivo:** con una reserva de hoy (faltando menos de 4 horas), abra la app: sale la cuenta regresiva en la pantalla de bloqueo y en la Dynamic Island.
- **Siri:** "Oye Siri, mi próxima sesión en KRSH" y "Oye Siri, reservar en KRSH".
- **Eliminar cuenta** (Apple lo revisa): pruébelo con una cuenta de prueba.

### 19. Ficha de la App Store
- **Capturas de pantalla** de iPhone 6.9" (se pueden tomar en el iPhone de prueba).
- **Política de privacidad (URL):** `https://SU-DIRECCION/privacidad.html`.
- **URL de soporte:** la página de Netlify.
- **Privacidad de la app** (cuestionario): Contact Info (nombre, correo, teléfono), Identifiers (ID de usuario, ID del dispositivo para notificaciones), Other Data (fecha de nacimiento, reservas), User Content (personaje). Todo **ligado al usuario**, **sin rastreo** y sin publicidad.
- **Clasificación por edad:** contestar el cuestionario (KRSH es para mayores de 15).
- **Información para la revisión:** una **cuenta demo** (correo y contraseña) con "Todo desbloqueado" activado desde el panel de staff, y esta nota:
  > KRSH is a rage room in Mexico. The app books rooms, shows a QR ticket for the front desk, achievements, a customizable character, friends and memberships. Services are used in person at the venue and are paid at the front desk (guideline 3.1.3(e)). Native features: push notifications, Apple Wallet pass, Live Activity with countdown, home and lock screen widgets, Siri shortcuts and Add to Calendar.
- **Enviar a revisión.** Apple suele contestar en 1 a 3 días.

---

## Lo que necesito de usted

1. La **dirección pública de la página** (Netlify o su dominio).
2. El **Team ID** (paso 1).
3. El **Apple ID** numérico de la app (paso 8).
4. El **domicilio** para el aviso de privacidad (la ley lo exige).
5. (Opcional) Las **coordenadas del local** para Wallet.
