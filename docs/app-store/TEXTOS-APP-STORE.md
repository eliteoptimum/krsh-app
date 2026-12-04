# KRSH en la App Store: textos, capturas y privacidad

Todo lo que pide **App Store Connect** para publicar KRSH, listo para copiar y pegar.
Lo que está entre **[CORCHETES]** lo tiene que llenar el dueño del negocio.

---

## 1. Capturas de pantalla

Están en `docs/app-store/capturas/`:

| Carpeta | Tamaño | Dónde se suben en App Store Connect |
|---|---|---|
| `iphone-6.9/` | 1320 x 2868 | **iPhone 6.9"** (es la principal; Apple la usa para todos los iPhone nuevos) |
| `iphone-6.5/` | 1284 x 2778 | **iPhone 6.5"** (solo si App Store Connect la pide) |

Súbelas **en este orden**:

1. `1-inicio.png`: Tu rage room en tu bolsillo
2. `2-reservar.png`: Reserva en segundos
3. `3-mis-reservas.png`: Tu boleto con QR
4. `4-logros.png`: Sube de nivel
5. `5-personaje.png`: Crea tu personaje
6. `6-membresia.png`: Rompe cada mes

Son pantallas reales de la app (versión 2.0.28) con una cuenta de ejemplo ("Mariana López"). No hay datos de clientes reales.

**No se necesitan capturas de iPad** si en Xcode la app queda solo para iPhone
(Target → General → Supported Destinations: deja solo iPhone).

---

## 2. Información de la app

| Campo | Texto | Límite |
|---|---|---|
| **Nombre** | KRSH Rage Room | 30 |
| **Subtítulo** | Rompe cosas. Libera estrés. | 30 |
| **Categoría principal** | Estilo de vida (Lifestyle) | |
| **Categoría secundaria** | Entretenimiento (Entertainment) | |
| **Idioma principal** | Español (México) | |
| **URL del aviso de privacidad** | https://[TU-DOMINIO]/aviso-privacidad.html | |
| **URL de soporte** | https://[TU-DOMINIO]/ | |
| **Copyright** | 2026 [RAZÓN SOCIAL] | |

> El aviso de privacidad ya está en la página: `web/aviso-privacidad.html`. Antes de publicarlo hay que cambiar los 4 datos entre corchetes (razón social, domicilio, correo y fecha). Se abre desde la página (abajo) y desde la app en **Perfil → KRSH → Aviso de privacidad**.

### Texto promocional (170 caracteres, se puede cambiar sin mandar a revisión)

```
Reserva tu sesión en el rage room, presenta tu QR al llegar y desbloquea logros, monedas y disfraces para tu personaje cada vez que vienes a romper.
```

### Descripción (4000 caracteres)

```
KRSH Rage Room es el lugar para soltar el estrés rompiendo cosas: vidrio, cerámica, electrónicos y más, con equipo de protección completo y música a tu elección. Con la app de KRSH reservas en segundos y vives toda la experiencia desde tu celular.

RESERVA EN SEGUNDOS
Elige día, hora, cuántas personas vienen y tu paquete: First Break, Double Damage, Total Chaos, Full Destruction, The VIP Room o una experiencia especial como Date Night, Blackout Session o Birthday Mayhem. Agrega extras como más objetos, televisiones o una sesión de pintura.

TU BOLETO CON QR
Al confirmar recibes un boleto con código QR. Llegas, lo presentas en recepción, te asignamos sala y listo.

SUBE DE NIVEL
Cada visita suma. Desbloquea más de 90 logros, mantén tu racha semanal, sube tu nivel de furia y gana monedas KRSH que puedes cambiar por objetos extra.

CREA TU PERSONAJE
Diseña tu avatar con máscaras, cascos, ropa y armas. Desbloquea disfraces especiales en cada temporada.

MEMBRESÍAS
Rompe cada mes con KRSH Starter, Frequent o MAX, o arma tu propia membresía con KRSH Custom: elige cuántos accesos quieres y tus beneficios, y ve el precio en vivo.

VEN CON TUS AMIGOS
Agrega a tus amigos con tu código QR o tu enlace, invítalos a tus reservas y ve cuántas veces han venido juntos.

AVISOS
En la pestaña Avisos ves tus recordatorios de reservas, promociones y novedades de KRSH.

Importante: la edad mínima para entrar a una sesión es de 15 años. Las personas de 15 a 17 años necesitan que su madre, padre o tutor firme la responsiva en persona.
```

### Palabras clave (100 caracteres, separadas por coma, sin espacios)

```
rage room,romper,cuarto de ira,estrés,destrucción,reservar,experiencia,amigos,cumpleaños,cita
```

### Novedades de esta versión (primera versión)

```
Primera versión de KRSH para iPhone: reserva, boleto con QR, logros, personaje, membresías y amigos.
```

---

## 3. Clasificación por edad (cuestionario de Apple)

Contesta así. La app no muestra violencia contra personas: solo se ve cómo reservar una sesión para romper objetos.

| Pregunta | Respuesta |
|---|---|
| Violencia caricaturesca o de fantasía | Ninguna |
| Violencia realista | Ninguna |
| Contenido sexual o desnudos | Ninguno |
| Lenguaje grosero | Ninguno |
| Alcohol, tabaco o drogas | Ninguno |
| Temas de terror o miedo | Ninguno |
| Apuestas / juegos de azar con dinero | No |
| Concursos | No |
| Acceso libre a internet (navegador) | No |
| Contenido generado por usuarios o chat | No (los amigos solo ven nombre, personaje y logros; no hay chat ni mensajes) |
| Información médica | No |

El resultado de Apple debe salir bajo (4+ o 9+). Eso está bien: la clasificación es de **la app**, no del lugar. La edad mínima de 15 años para las sesiones ya va en la descripción.

---

## 4. Privacidad de la app (la "etiqueta nutrimental")

En App Store Connect → **Privacidad de la app** → "Comenzar":

**¿Tú o tus socios recaban datos de esta app?** → **Sí**

Marca estos tipos de datos. En **todos**: uso = **Funcionalidad de la app**, **vinculado a la identidad del usuario = Sí**, **se usa para rastrear (tracking) = No**.

| Categoría de Apple | Dato | Por qué |
|---|---|---|
| Información de contacto | **Nombre** | Perfil y reservas |
| Información de contacto | **Correo electrónico** | Cuenta e inicio de sesión |
| Información de contacto | **Número de teléfono** | Reservas |
| Identificadores | **ID de usuario** | Identificar la cuenta |
| Compras | **Historial de compras** | Reservas, membresía, canjes con monedas |
| Contenido del usuario | **Otro contenido del usuario** | Personaje, objetos rotos reportados |
| Otros datos | **Otros tipos de datos** | Fecha de nacimiento (edad mínima) y tallas del equipo |

Para **Información de contacto → Nombre** y **Contenido del usuario**, en "otros fines" puedes marcar también **Personalización del producto** (el saludo "Hola, Mariana" y el personaje).

**NO marques:** ubicación, contactos, salud, datos financieros (KRSH no guarda tarjetas; se paga en recepción), datos de uso, diagnósticos, publicidad, búsquedas, historial de navegación, datos sensibles.

**¿Hace rastreo (tracking)?** → **No**. KRSH no comparte datos con otras empresas para publicidad.

> Si un día se agregan pagos en línea (Mercado Pago), estadísticas (Google Analytics, etc.) o un SDK de errores (Sentry, Crashlytics), hay que actualizar esta sección y el aviso de privacidad.

---

## 5. Información para la revisión de Apple (App Review)

Apple **necesita entrar a la app** para revisarla. Antes de mandarla:

1. Crea una cuenta de prueba en la app, por ejemplo `revision.apple@[TU-DOMINIO]`, con contraseña propia.
2. Llena su perfil (nombre, teléfono, fecha de nacimiento de un adulto).
3. Ponla en App Store Connect → **Información para la revisión de la app → Se requiere inicio de sesión**.

**Notas para el revisor** (en inglés, porque lo lee el equipo de Apple):

```
KRSH is the companion app for KRSH Rage Room, a physical venue in Mexico where guests break objects (glass, ceramics, electronics) in a supervised room with full safety gear.

Use the demo account above to sign in. From the app you can:
- Book a session (Reservar tab): pick a day, time, number of people and a package.
- See your QR ticket (Reservar > Mis reservas), which is scanned at the front desk.
- Track achievements, levels and coins (Logros tab) and design an avatar (Perfil > tap the avatar).
- View membership plans (Perfil > Membresía).
- Delete the account: Perfil > gear icon (Configuración) > Eliminar cuenta.

All purchases in the app are for in-person services at the venue (sessions and monthly memberships for visits), which are paid at the front desk. There is no digital content for sale.

The app is in Spanish; English is available in Perfil > Configuración > Idioma.
```

---

## 6. Cosas que Apple suele revisar (y cómo está KRSH)

| Regla de Apple | Estado |
|---|---|
| Se puede **borrar la cuenta** desde la app | Sí: Perfil → Configuración → Eliminar cuenta |
| **Aviso de privacidad** en la app y en la ficha | Sí: `aviso-privacidad.html` (falta llenar los 4 datos) |
| Pagos: servicios físicos se pueden cobrar fuera de Apple | Sí: sesiones y membresías son de un lugar físico; se pagan en recepción |
| Cuenta de prueba para el revisor | **Pendiente**: crearla (punto 5) |
| Notificaciones push dentro de la app de iPhone | **Pendiente**: las de la página web no funcionan dentro de la app de Xcode; hace falta el plugin `@capacitor/push-notifications` y una llave APNs. Mientras tanto, no digas en la ficha que la app manda notificaciones push. |
| La app no debe ser "solo una página web" (regla 4.2) | KRSH tiene cuenta, reservas, QR, logros, personaje y membresías; es suficiente, pero no enlaces fuera de la app más de lo necesario. |
