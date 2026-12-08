# KRSH v2.1.0 · Notas de cambios

**Versión anterior:** 2.0.28 · **Fecha:** 7 de diciembre de 2026 · **SQL nuevo:** ninguno

## Qué cambió

### App de iPhone (App Store)
- Proyecto de iPhone con Capacitor 9 (`ios/`), solo iPhone, iOS 17 o superior, orientación vertical.
- Se compila sin Mac en Codemagic (`codemagic.yaml`) y se sube sola a TestFlight.
- Ícono de KRSH y pantalla de arranque en negro KRSH (sin el logo de Capacitor).

### Ajustes para la revisión de Apple
- Las notificaciones ya no piden "Abre en Safari → Agregar a inicio" dentro de la app.
- Se ocultan en la app los botones de pago "Próximamente" (Mercado Pago y Apple Pay) y su texto.
- Se ocultan en la app el acceso de staff y "Volver a la página" (el staff sigue usando el panel en la web).
- Los enlaces de confirmar cuenta e invitar amigos usan la dirección pública de la página (antes, dentro de la app, se rompían).
- La librería de Supabase ya viene dentro de la app (`web/vendor/`), sin depender de esm.sh. También aplica a la página y al panel.

### Funciones de Apple
1. **Notificaciones nativas (APNs):** recordatorio, reservas, amigos, membresía y promociones, igual que en la web.
2. **Apple Wallet:** boleto de la reserva y **tarjeta de membresía** con su color (Starter, Frequent, CUSTOM, MAX) y accesos libres. Se agregan sin salir de la app. Con las coordenadas del local, salen solos al llegar.
3. **Vibración:** al cambiar de pestaña, al reservar, al agregar a Wallet o Calendario, y en errores.
4. **Enlaces universales:** las invitaciones de amigos abren la app directamente.
5. **Agregar al Calendario** la reserva, con alerta 1 hora antes.
6. **Actividad en Vivo y Dynamic Island:** cuenta regresiva desde 4 horas antes y, ya en la sesión, el tiempo restante.
7. **Widget:** próxima sesión, nivel, racha y monedas (pantalla de inicio chico y mediano; pantalla de bloqueo).
8. **Siri y Atajos:** "Reservar en KRSH", "Mi próxima sesión en KRSH" (contesta sin abrir la app) y "Mis logros en KRSH".

### Aviso de privacidad
- Página nueva `privacidad.html` (español e inglés, con el estilo de KRSH), enlazada desde el inicio de sesión, Configuración y el reglamento.
- Datos del responsable: Gianmarco Delgado Comoeán (X Fitness Gym), correo y teléfono.

### Funciones de Supabase
- `enviar-push` versión 6: manda también a iPhone por Apple Push. La web sigue igual.
- `wallet-pase`: tarjeta de membresía y ubicación del local (opcional).
- `wallet-pase` (7 dic): boleto rediseñado con **franja con la foto del paquete** (se toma de `img/wallet/` en la página), **estado** de la reserva junto al día y **a nombre de**. La duración pasa al reverso. Si la foto no carga, el pase sale igual sin franja.

### Dirección pública
- `https://krshrageroom.netlify.app` en `sitio.js` (enlaces de cuentas e invitaciones) y en los enlaces universales de la app.

## Cómo instalarlo
Siga `docs/GUIA-APP-STORE.md`. En resumen: configurar Apple Developer, App Store Connect y Codemagic; subir `web/` a Netlify; pegar las dos funciones en Supabase y agregar los Secrets de APNs.

## Cómo instalar el zip
1. Netlify → su sitio **krshrageroom** → **Deploys** → arrastre el zip (o la carpeta descomprimida). `index.html` está en la raíz.
2. Revise que abran: `/privacidad.html`, `/.well-known/apple-app-site-association` y `/img/wallet/first-break@2x.png`.
3. Supabase → Authentication → URL Configuration: **Site URL** = `https://krshrageroom.netlify.app`.

## Qué falta
- **Domicilio** del responsable en el aviso de privacidad (lo exige la ley). Hoy aparece marcado como `[DOMICILIO]`; al tenerlo se reescribe esta misma versión.
- Confirmar que `enviar-push` en Supabase es la versión 6 (contiene "APNS").
- Ficha de la App Store: capturas, textos, App Privacy, clasificación por edad, cuenta de prueba, versión 2.1.0 y quitar China.
- v2.2.0 (decidido): botón **Iniciar** en admin para que la Actividad en Vivo cuente desde el inicio real.

## Ya resuelto
- Team ID (JKQD5C3348), Apple ID de la app (6843830934), dirección pública, certificado de Wallet (vence 5 ene 2028), WALLET_KEY en Supabase.
- Compilación en Codemagic y TestFlight funcionando (grupo interno "Equipo KRSH").
