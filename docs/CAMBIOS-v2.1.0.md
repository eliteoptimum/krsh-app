# KRSH v2.1.0 · Notas de cambios

**Versión anterior:** 2.0.28 · **Fecha:** 6 de diciembre de 2026 · **SQL nuevo:** ninguno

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

## Cómo instalarlo
Siga `docs/GUIA-APP-STORE.md`. En resumen: configurar Apple Developer, App Store Connect y Codemagic; subir `web/` a Netlify; pegar las dos funciones en Supabase y agregar los Secrets de APNs.

## Qué falta
- **Dirección pública** de la página: va en `web/sitio.js`, `ios/App/App/App.entitlements` y la ficha de Apple.
- **Team ID** de Apple: va en `web/.well-known/apple-app-site-association`.
- **Apple ID** numérico de la app: va en `codemagic.yaml`.
- **Domicilio** del responsable en el aviso de privacidad (lo exige la ley).
- **Certificado de Apple Wallet** (Pass Type ID): se genera en un paso aparte; sin él, el botón de Wallet no aparece.
- **Primera compilación en Codemagic:** el código nativo se escribió sin poder compilarlo aquí; la primera compilación lo confirma.
- La Actividad en Vivo empieza cuando la persona abre la app el día de su sesión (dentro de las 4 horas previas). Iniciarla sin abrir la app requiere notificaciones especiales del servidor: queda para una versión posterior.
