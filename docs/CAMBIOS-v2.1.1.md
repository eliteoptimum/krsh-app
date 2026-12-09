# KRSH v2.1.1 · Notas de cambios

**Versión anterior:** 2.1.0 · **Fecha:** 8 de diciembre de 2026 · **SQL nuevo:** ninguno (solo la cuenta de prueba para Apple)

## Qué cambió

### Widget nuevo: "KRSH · Mi personaje"
- **Chico (pantalla de inicio):** tu personaje en círculo con aro amarillo, tu nombre, `LEVEL 7 · LEGEND` (o `NIVEL 7`), barra de XP roja → amarilla y tus XP. Mismo fondo que el widget "Próxima sesión".
- **Pantalla de bloqueo (rectangular):** personaje en círculo, nivel, barra y XP (el iPhone lo pinta en blanco y gris).
- Al tocarlo abre **Logros**. Se actualiza cuando subes de nivel o cambias tu personaje.
- Archivos: `ios/App/KrshWidget/KrshPersonajeWidget.swift` (nuevo, ya agregado al proyecto de Xcode),
  `KrshWidgetBundle.swift`, `Compartido/KrshCompartido.swift` (XP y foto del personaje en el App Group),
  `App/KrshNativoPlugin.swift` (guarda la foto del personaje como archivo).
- `web/app-krsh.js`: la app dibuja tu personaje como imagen (240 px) y se la pasa al widget junto con XP, nivel y nombre del nivel en inglés. Solo manda la imagen cuando cambia tu personaje.
- No necesita nada nuevo en Apple Developer: usa el mismo App Group (`group.mx.krsh.app`) y el mismo target `KrshWidget`.

### App Store
- `docs/app-store/capturas/iphone-6.9` (1320 × 2868) y `iphone-6.5` (1284 × 2778): inicio, reservar, boleto, logros, perfil y personaje, con la app como se ve en iPhone.
- `supabase/herramientas/cuenta-prueba-apple.sql`: deja lista la cuenta de prueba para App Review (correo confirmado + reserva confirmada dentro de 30 días).

## Cómo instalarlo
1. Netlify: arrastre la carpeta `netlify` del zip (o `web/`).
2. iPhone: Codemagic → compilar esta rama → sale a TestFlight con el widget nuevo.
3. Cuenta de prueba: cree la cuenta en la app y corra `cuenta-prueba-apple.sql` (instrucciones dentro).

---

# KRSH v2.1.2 · 8 de diciembre de 2026

- **20 monedas de bienvenida:** cada cuenta nueva recibe 20 monedas KRSH al registrarse (`supabase/sql/15-monedas-bienvenida.sql`, trigger en `auth.users`). En la app salen como "Recibiste 20 monedas KRSH · Bienvenida a KRSH". Las cuentas que ya existían no reciben nada.
- **SQL nuevo:** `15-monedas-bienvenida.sql` (correr una vez).

---

# KRSH v2.1.3 · 9 de diciembre de 2026

- **Se quitó el widget "Mi personaje"** (a petición de Hanul). El proyecto de iPhone queda igual que en la 2.1.0 (widget "Próxima sesión", Actividad en Vivo y Siri siguen igual).
- Se conserva todo lo demás: 20 monedas de bienvenida, capturas de App Store y cuenta de prueba para Apple.
