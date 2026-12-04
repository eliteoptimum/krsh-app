# PROMPT · KRSH Rage Room (todo el proyecto, versión 2.0.28 · diciembre 2026)

> Copia todo este texto y pégalo como primer mensaje. Sirve para que entiendas por completo qué es KRSH, cómo se ve, cómo funciona la app y qué falta para subirla a la App Store de Apple.

---

## 0. Tu papel

Vas a ayudarme con **KRSH**, un negocio real de *rage room* (cuarto de destrucción) en México, y con su app. Ya existe una página web y una app web (PWA) funcionando en producción. El objetivo ahora es **publicar la app en la App Store de Apple** sin perder nada de lo que ya hay: el mismo concepto, los mismos colores, el mismo estilo, los mismos logros, la misma lógica.

Reglas para trabajar conmigo:
- Escríbeme en **español**, claro y sencillo. **No soy programador**, así que explícame paso a paso.
- **Nada de emojis** en la app ni en la marca. Solo íconos de línea minimalistas.
- No cambies colores, nombres ni textos de la marca sin preguntarme.
- Antes de entregar algo grande, enséñame primero cómo se ve (imágenes o video).
- El nombre del negocio es **KRSH** (nunca "RØOM" ni otro nombre).

---

## 1. Concepto

**KRSH Rage Room** es un lugar donde vas a **romper cosas** (vidrio, platos, botellas, electrónicos, televisiones) con equipo de protección y herramientas (bate, mazo, martillo, palanca, etc.) para sacar el estrés y divertirte, solo, en pareja, con amigos o en un cumpleaños.

- Personalidad de la marca: **intensa, atrevida, urbana, divertida y segura**. Mucha energía, pero con seguridad primero.
- Frase corta bajo el logo: **RAGE ROOM**.
- Público: jóvenes y adultos (desde 15 años, con reglas), parejas, grupos de amigos, empresas y cumpleaños.
- Tiene **4 salas**. Abre **martes a domingo de 14:00 a 21:00** (el último horario empieza a las 20:00). **Lunes cerrado**.
- La experiencia de la app se inspira en apps tipo **The Office** (gimnasio) y en la forma de elegir de **Cinépolis**: todo con aspecto de app nativa de iPhone, con vidrio, animaciones suaves y menú abajo.
- Gamificación: **logros estilo Xbox**, niveles, monedas, un **personaje chibi** que cada quien diseña, amigos, temporadas con premios diarios y disfraces.

---

## 2. Manual de marca

### 2.1 Logo
- Palabra **KRSH** en letras gruesas y condensadas, con **vidrio roto / grieta roja** detrás o atravesando las letras.
- Debajo, **RAGE ROOM** en letras pequeñas, muy espaciadas (tracking amplio), en amarillo.
- **Ícono de la app:** letras **KRSH en 3D gris** con **vidrio rojo** roto, sobre fondo oscuro.
- **Pantalla de carga:** primero aparece la grieta roja y luego las letras **K, R, S, H una por una**, en 3D gris con canto rojo.
- Archivos que ya existen: `logo-app.png`, `logo-app-letras.png`, `logo-app-sub.png`, `logo-grieta.png`, `logo-k/r/s/h.png`, `icono.svg`, `icono-180/192/512.png`.

### 2.2 Colores (tema oscuro, el principal)
| Uso | Nombre | HEX |
|---|---|---|
| Fondo principal | Negro KRSH | `#0b0b0c` |
| Tarjetas / superficies | Gris | `#17171a` |
| Superficie 2 | Gris 2 | `#1f1f23` |
| Bordes | Borde | `#2a2a30` |
| Texto principal | Blanco | `#f2f2f2` |
| Texto secundario | Gris suave | `#a7a7ad` |
| **Color de marca 1** (botones, activo, monedas) | **Amarillo KRSH** | **`#ffe600`** |
| **Color de marca 2** (grieta, alertas, energía) | **Rojo KRSH** | **`#ff2e3a`** |
| Éxito / confirmado | Verde | `#3ddc84` |
| Texto sobre amarillo | Tinta | `#0b0b0c` |

Brillos de fondo: rojo `rgba(255,46,58,.16)` y amarillo `rgba(255,230,0,.08)`. Sombras `rgba(0,0,0,.45)`.
Degradado de energía (barras de progreso, insignias): **rojo `#ff2e3a` → naranja `#ff8a1f` → amarillo `#ffe600`**.

### 2.3 Tema claro (opcional, el usuario lo elige)
Fondo `#f2f2f6`, tarjetas `#ffffff`, superficie 2 `#ececf1`, borde `#dedee5`, texto `#111114`, texto suave `#6b6b74`, texto 2 `#3a3a42`, apagado `#b9b9c0`, dorado (en vez de amarillo para que se lea) `#9a7a00`, verde `#12a150`.

### 2.4 Colores de membresías
- **KRSH Starter:** gris / negro.
- **KRSH Frequent:** rojo.
- **KRSH CUSTOM:** verde.
- **KRSH MAX:** dorado.
Cada una tiene su tarjeta con foto propia (estilo tarjeta de gimnasio), que se usa como fondo del encabezado del perfil y en Inicio.

### 2.5 Tipografía
- **Anton** (Google Fonts): títulos, números grandes, nombres de paquetes, niveles. Siempre en MAYÚSCULAS.
- **Inter** (400, 600, 700, 800): todo el texto normal, botones y etiquetas.

### 2.6 Íconos y estilo visual
- **Solo íconos de línea** (trazo de 1.8 a 2.2 px, puntas redondeadas), estilo minimalista como The Office. **Cero emojis.**
- Los 93 logros tienen **93 íconos de línea distintos**.
- Estilo **"liquid glass" de iOS:** barras y menús translúcidos con desenfoque, bordes de 1 px semitransparentes, esquinas muy redondeadas (18 a 28 px), botones tipo píldora.
- **Menú de abajo** (flotante, de vidrio, con contorno dorado): Inicio, Reservar, Logros, Avisos y Perfil (el último muestra el personaje del usuario en un círculo). La pestaña activa se marca con un recuadro redondeado centrado en el ícono, con relleno amarillo suave y orilla amarilla. Al deslizar el dedo, la burbuja lo sigue como lupa (estilo WhatsApp en iOS). Las pestañas se cambian deslizando de lado.
- Animaciones suaves tipo iOS (curvas `cubic-bezier(.32,.72,0,1)` y `(.22,1,.36,1)`). Pantallas que entran de lado y se cierran deslizando desde la orilla. Hojas que suben desde abajo.
- El encabezado se esconde al bajar.

### 2.7 Tono de los textos
Directo, cercano y con energía. Ejemplos reales: "Rompe cada mes", "Llega 15 minutos antes", "¡Listo! Se ha reservado tu lugar", "Ven a KRSH a romper". Hablamos de **tú**.
La app también está en **inglés** (se detecta sola o se elige en Configuración). El panel de staff solo está en español.

---

## 3. Paquetes y precios (MXN)

### 3.1 Paquetes principales
| Paquete | Precio | Personas | Duración | Objetos | Frase |
|---|---|---|---|---|---|
| **First Break** | $599 | 1 | 15 min | 8–10 | Tu primera experiencia de destrucción. |
| **Double Damage** | $999 | hasta 2 | 20 min | 14–18 | Dos personas. El doble de caos. |
| **Total Chaos** | $1,399 | hasta 3 | 25 min | 20–25 | Más personas, más objetos y más caos. |
| **Full Destruction** | $1,699 | hasta 4 | 25 min | 25–30 | Una experiencia de destrucción completa. |
| **The VIP Room** | $2,099 | hasta 4 | 30 min | 30–35 | No solamente vienes a destruir. Vienes a vivir una experiencia premium. (Paquete insignia) |

### 3.2 Experiencias especiales
| Paquete | Precio | Detalle |
|---|---|---|
| **Date Night** | $1,299 | 2 personas · 25 min · ambientación y fotografía. "Una cita fuera de lo convencional." |
| **Squad Destruction** | $1,899 | hasta 4 · 30 min · video grupal. "Reúne a tu equipo y destruyan todo." |
| **Blackout Session** | $2,199 | hasta 4 · 30 min · ambientación inmersiva. |
| **Birthday Mayhem 6** | $2,999 | hasta 6 invitados · 2 rondas |
| **Birthday Mayhem 8** | $3,499 | hasta 8 invitados · 2 rondas |
| **Birthday Mayhem 10** | $3,999 | hasta 10 invitados · 3 rondas |

Cada paquete tiene foto, resumen, frase, descripción, especificaciones (participantes, duración, inventario, créditos), qué incluye e "ideal para". Los objetos se eligen por tamaño (S, M, L) con un presupuesto de créditos.

### 3.3 Extras
- **Tiempo y personas:** 10 minutos adicionales $200 · Persona adicional $200 (máximo 1 si el paquete es de 4 o más; si no, hasta 6).
- **Más cosas para romper:** 5 objetos extra $180 · 10 objetos de vidrio $100 · Electrónico pequeño $150 · Paquete de electrónicos seleccionados $350 · Objeto especial $200 · Televisión $350 a $500.
- **Experiencias:** Sesión de pintura $250.
- **Equipo para llevarte (venta, con talla):** Overol $300 · Guantes $50 · Botas de seguridad $500 (tallas 22 a 36, medios números) · Careta $200.

### 3.4 Membresías
Son mensuales, con un número de **accesos** al mes. Nunca se usa la palabra "ilimitado".
| Plan | Precio/mes | Accesos | Beneficios | Color |
|---|---|---|---|---|
| **KRSH Starter** | $999 | 2 | 5% de descuento | Gris/negro |
| **KRSH Frequent** (recomendado) | $1,999 | 4 | 10% de descuento + acceso prioritario | Rojo |
| **KRSH MAX** | $2,999 | 6 | 15% de descuento + prioridad + beneficio de cumpleaños | Dorado |
| **KRSH CUSTOM** | Se arma | 2/4/6/8 accesos ($949/$1,699/$2,499/$3,199), hasta 2 extra de $449 | El cliente elige beneficios | Verde |

Beneficios de CUSTOM: 5% desc. (+$50), 10% desc. (+$150, desde 4 accesos), 15% desc. (+$250, desde 6), acceso prioritario (+$150, desde 4), beneficio de cumpleaños (+$100, desde 6). El descuento aplica en experiencias que se pagan aparte. Si un miembro reserva un paquete mayor al de su membresía, solo paga la diferencia. Al cancelar sigue activa hasta el final del mes pagado. Hoy el staff la activa con "Cobré en recepción"; el pago en línea con Mercado Pago está preparado pero no activo.

---

## 4. Reglamento (resumen)
10 secciones: Requisitos de acceso y edad · Prohibición de alcohol y sustancias · Condiciones de salud · Uso obligatorio del equipo de protección · Reglas dentro de la sala · Comportamiento y supervisión · Pertenencias y objetos personales · Grabaciones y fotografías · Incidentes y accidentes · Aceptación del reglamento.
- **Edad mínima 15 años.** De 15 a 17 años, la mamá, el papá o el tutor debe venir **en persona** a firmar la carta responsiva en recepción y mostrar su INE. Menores de 15 no entran.
- Identificación oficial obligatoria. Tolerancia cero con alcohol y drogas.
- Llegar **15 minutos antes**.

---

## 5. La app (lo que ya hace)

### 5.1 Cuenta
- Registro e inicio de sesión con correo y contraseña. Perfil: nombre, teléfono y fecha de nacimiento.
- **Eliminar mi cuenta** dentro de la app (Apple lo exige).
- Configuración: Mis datos, Mi personaje, Notificaciones, Tema (claro/oscuro/automático), Idioma (español/inglés), Términos, Reglas, Conoce KRSH, Eliminar cuenta.

### 5.2 Inicio
Tarjeta de membresía (o invitación "Rompe cada mes"), tarjeta de la temporada, horarios de hoy, paquetes y extras.

### 5.3 Reservar
Día → horario → paquete (pestañas Principales / Especiales) → personas y nombres de acompañantes → extras → canje de recompensas con monedas → total. La sala se asigna sola. Al confirmar aparece "¡Listo! Se ha reservado tu lugar" con un **boleto con código QR** (código tipo KRSH-00005) y el aviso de llegar 15 minutos antes. Pestañas Mis reservas e Historial. Se puede cancelar.

### 5.4 Logros
Nivel, XP, puntos, racha semanal y los 93 logros por categoría, con barra de progreso y filtro (todos / desbloqueados / pendientes). Solo cuentan las sesiones que recepción marcó como pagadas.

### 5.5 Avisos
Bandeja de avisos: reserva confirmada, monedas del staff, solicitudes de amistad, logros nuevos, membresía. También llegan **notificaciones push**.

### 5.6 Perfil
Encabezado con la tarjeta de membresía de fondo, personaje, nivel, monedas, amigos, membresía, temporada y configuración.

### 5.7 Amigos
Código de amigo y QR (`app.html?amigo=CODIGO`), solicitudes (aceptar/rechazar, "Agregar también"), sugerencias. Al tocar un amigo se abre su perfil: personaje, plan, desde cuándo, cumpleaños, nivel, estadísticas y logros.

### 5.8 Monedas KRSH
- Se gana **1 moneda por cada $20** de cada sesión terminada. El staff puede dar o quitar monedas.
- Se canjean por recompensas en Reservar (objetos extra) o en la tienda del personaje.
- Hay historial de movimientos y canjes.

### 5.9 Niveles
| Nivel | XP |
|---|---|
| 1 · Novato | 0 |
| 2 · Rompeplatos | 100 |
| 3 · Destructor | 250 |
| 4 · Demoledor | 500 |
| 5 · Huracán | 1,000 |
| 6 · Apocalipsis | 2,000 |
| 7 · Leyenda | 4,000 |
XP = puntos de logros + 10 por cada sesión + 1 por cada objeto roto.

### 5.10 Personaje (avatar chibi)
Se dibuja todo con SVG, sin imágenes. Se usa como foto de perfil en la app, el menú, la lista de amigos y el panel de staff.
- **Categorías:** Piel (7 tonos, uno verde de temporada), Pelo (17 estilos y 16 colores), Cara (14 expresiones y 11 colores de ojos), Máscara (5), Casco (19), Lentes (9), Marcas (10), Ropa (22), Arma (19), Fondo (15).
- El editor tiene 2 modos: **Disfraces** (trajes completos e ideas) y **Personalizar** (por categoría).
- **9 ideas para empezar:** La Demoledora, Operador Zero, Tóxica, Chispa, Acero, El Godín, La Sombra, Novato, Gata Salvaje.
- **Tienda:** algunas piezas se desbloquean gratis al subir de nivel o se compran con monedas: 40 monedas (nivel 3), 80 (nivel 4), 150 (nivel 5) o 250 (nivel 6).
- **Estilo unificado (2.0.28):** una sola paleta KRSH para ropa, cascos y armas (rojo `#ff2e3a`, vino `#8e1b2b`, naranja `#ff8a1f`, amarillo `#ffe600`, dorado `#d9a33a`, verde `#3ddc84`, bosque `#2e6b3d`, lima `#b9f227`, turquesa `#19c3c9`, cian `#5ad7ff`, azul `#3d7bff`, marino `#1f2f6e`, morado `#7a4ad6`, rosa `#ff5fa2`, café `#7a4a2a`, madera `#c98a4b`, acero `#9aa1ab`, plata `#c9ced6`, blanco `#eef0f4`, grafito `#2a2a31`, negro `#17171b`). Cada color tiene su luz, sombra y orilla. Todas las orillas tienen el mismo grosor y el color de la pieza oscurecido hacia la tinta `#1d1418`. El personaje lleva un contorno oscuro tipo sticker y la misma luz (arriba a la izquierda) en cara, pelo, cascos y ropa. Se ven los hombros y el pecho. Los disfraces de hombre tienen rasgos masculinos (quijada más cuadrada, cejas gruesas, ojos menos redondos).

### 5.11 Temporada Héroes (1 al 31 de diciembre de 2026)
Diseños **originales** del género de superhéroes. **No se usan nombres, logos ni personajes de Marvel/DC** por temas legales.
- **30 premios diarios** (uno por día, en orden). Cofre raro los días 4, 11, 18 y 25. Monedas los días 7 y 14 (20) y 21 y 28 (30). El día 30 da el Traje del caos.
- **12 retos semanales** (3 por semana, 20 monedas cada uno). Completar los 3 de una semana da el disfraz de esa semana.
- **10 disfraces:** semanales: Armadura KRSH, Centinela Estelar, Tejedor y El Destino. De cofre: Furia Verde, Cósmica, Sigilo y Hechicero. Del pase: Dios del Trueno (días 12 a 17) y Dios del Caos (días 22 a 30).
- **11 logros de temporada:** Primer día, Una semana entera, Medio camino, 30 de 30, Primer reto, Sin pendientes, Cofre raro, Coleccionista, Primer disfraz, Los 4 de diciembre, Equipo completo.
- Las piezas de temporada llevan candado con ícono de escudo y no se pueden comprar.

---

## 6. Los 93 logros (estilo Xbox, 11,155 puntos en total)

### Objetos rotos
- Primer golpe — Rompe tu primer objeto (10 pts)
- Calentando el brazo — Rompe 25 objetos (15 pts)
- Rompe 50 — Rompe 50 objetos (25 pts)
- Centenario — Rompe 100 objetos (50 pts)
- Demoledor — Rompe 250 objetos (100 pts)
- Bola de demolición — Rompe 500 objetos (150 pts)
- Leyenda de la destrucción — Rompe 1,000 objetos (250 pts)
- Terremoto — Rompe 2,500 objetos (400 pts)
- Fin del mundo — Rompe 5,000 objetos (750 pts)
- Sesión explosiva — Rompe 30 objetos o más en una sola visita (50 pts)

### Horas de furia
- Calentando — Acumula 1 hora destruyendo (15 pts)
- Doble hora — Acumula 2 horas (25 pts)
- Sin parar — Acumula 5 horas (50 pts)
- Maratón de furia — Acumula 10 horas (100 pts)
- Inquilino — Acumula 25 horas (200 pts)
- Vives aquí — Acumula 50 horas (350 pts)
- Cien horas de furia — Acumula 100 horas (600 pts)
- Sesión larga — Una visita de 40 minutos o más (40 pts)

### Reservas
- Bienvenido a KRSH — Completa tu primera sesión (10 pts)
- Le agarraste el gusto — Completa 3 sesiones (25 pts)
- Cliente frecuente — Completa 5 sesiones (50 pts)
- Ya eres de la casa — Completa 10 sesiones (100 pts)
- Socio fundador — Completa 25 sesiones (250 pts)
- Medio centenar — Completa 50 sesiones (400 pts)
- Leyenda KRSH — Completa 100 sesiones (800 pts)

### Rachas
- Encendido — Ven 2 semanas seguidas (25 pts)
- Tres al hilo — Ven 3 semanas seguidas (40 pts)
- En llamas — Ven 4 semanas seguidas (75 pts)
- Imparable — Ven 8 semanas seguidas (150 pts)
- Tres meses de fuego — Ven 12 semanas seguidas (250 pts)
- Medio año sin fallar — Ven 26 semanas seguidas (500 pts)
- Volcán — Ven 3 meses seguidos sin faltar (300 pts)
- Erupción — Ven 6 meses seguidos sin faltar (450 pts)
- Todo el año — Ven 12 meses seguidos sin faltar (900 pts)

### Paquetes
- Primer quiebre — Vive First Break (10 pts)
- Doble daño — Vive Double Damage (15 pts)
- Caos total — Vive Total Chaos (20 pts)
- Destrucción completa — Vive Full Destruction (25 pts)
- VIP — Vive The VIP Room (75 pts)
- Cliente platino — Vive The VIP Room 3 veces (150 pts)
- Coleccionista — Prueba todos los paquetes (200 pts)

### Extras
- Con un extra — Agrega tu primer extra (10 pts)
- Siempre con extra — Agrega extras en 10 visitas (75 pts)
- Lluvia de vidrio — Rompe objetos de vidrio extra (15 pts)
- Cortocircuito — Rompe electrónicos (25 pts)
- Pieza de colección — Rompe un objeto especial (25 pts)
- Adiós TV — Rompe una televisión (50 pts)
- Apagón — Rompe 5 televisiones (150 pts)
- Artista — Haz una sesión de pintura (25 pts)
- Cinco minutitos más — Agrega minutos extra (15 pts)
- Con todo — Agrega 3 extras distintos en una visita (60 pts)
- Probé de todo — Prueba 6 extras distintos (150 pts)

### En equipo
- Lobo solitario — Ven solo 3 veces (30 pts)
- Pareja destructiva — Reserva para 2 personas (15 pts)
- En equipo — Reserva con 2 o más amigos (25 pts)
- Escuadrón completo — Llena una sala con 4 personas (50 pts)
- El que organiza — Haz 5 visitas en grupo (100 pts)
- Buena compañía — Trae a 5 amigos distintos (50 pts)
- Influencer de la furia — Trae a 15 amigos distintos (150 pts)

### Horarios y días
- Madrugador — Ven en el primer horario del día (15 pts)
- Nocturno — Ven en el último horario del día (15 pts)
- Hora de la comida — Ven entre las 14:00 y las 16:00 (10 pts)
- A cualquier hora — Ven en 5 horarios distintos (50 pts)
- Viernes de furia — Ven un viernes (10 pts)
- Escapada entre semana — Ven martes, miércoles o jueves (10 pts)
- Rey del fin de semana — Ven 5 veces en sábado o domingo (60 pts)
- Toda la semana — Ven en los 6 días que abrimos (120 pts)

### Fechas especiales
- Cumpleañero — Ven el día de tu cumpleaños (50 pts)
- Mes de festejo — Ven en el mes de tu cumpleaños (20 pts)
- Año nuevo, golpe nuevo — Ven en la primera semana de enero (40 pts)
- Noche de brujas — Ven el 31 de octubre (40 pts)
- Día de muertos — Ven el 1 o 2 de noviembre (40 pts)
- ¡Viva la furia! — Ven el 15 o 16 de septiembre (40 pts)
- Navidad furiosa — Ven entre el 20 y el 31 de diciembre (40 pts)
- Día de quincena — Ven un día 15 o el último del mes (15 pts)

### Inversión
- Primeros mil — Invierte $1,000 en sesiones (20 pts)
- Buen cliente — Invierte $5,000 en sesiones (75 pts)
- Inversionista de la furia — Invierte $10,000 en sesiones (150 pts)
- Accionista KRSH — Invierte $25,000 en sesiones (400 pts)

### Mi cuenta
- Ya eres parte — Crea tu cuenta en KRSH (5 pts)
- Con estilo — Crea tu personaje (15 pts)
- Perfil completo — Llena tu nombre, teléfono y cumpleaños (15 pts)
- Ya tengo lugar — Haz tu primera reserva (10 pts)
- Sin perder tiempo — Ven en tu primera semana de cuenta (30 pts)
- Aniversario — Ven cuando cumplas un año con nosotros (150 pts)

### Secretos
- Doble turno — Dos sesiones el mismo día (50 pts)
- Fin de semana de furia — Ven sábado y domingo del mismo fin (50 pts)
- Semana loca — Ven 3 veces en la misma semana (100 pts)
- Viernes 13 — Ven un viernes 13 (75 pts)
- Anti San Valentín — Ven el 14 de febrero (75 pts)
- El regreso — Vuelve después de 3 meses sin venir (60 pts)
- Todo incluido — VIP, 4 personas y una televisión en una visita (200 pts)
- De sol a luna — Ven en el primer y en el último horario del mismo día (80 pts)

---

## 7. Panel de staff (admin.html)
Lo usa recepción con la misma cuenta, si está dada de alta como staff.
- **Reservas:** vista Mes y Día, KPIs contra el mes anterior, gráficas, lista por día, marcar pagado (efectivo, tarjeta o transferencia), cambiar sala y estado, **escáner de QR** del boleto y código manual. Muestra avisos de menor de edad, tallas del equipo y objetos rotos por confirmar.
- **Usuarios:** buscar, ordenar (recientes, monedas, sesiones, A–Z), ver la ficha (teléfono, WhatsApp, sesiones, gastado, cumpleaños), dar o quitar monedas con motivo, y el interruptor **"Todo desbloqueado"** (le da a esa persona todos los logros, ropa y disfraces).
- **Membresías:** activar ("Cobré en recepción") y administrar planes y precios.
- **Página:** cambiar logo, fondo y textos de la web.

---

## 8. Página web (index.html)
Secciones: de qué se trata, paquetes (Principales, Especiales y Membresías), lo que ofrece, disponibilidad, reglamento y crear cuenta. Al presionar "Reservar" se crea la cuenta y te lleva a la app con el paquete y la hora ya elegidos. También está en inglés.

---

## 9. Cómo está hecha hoy (técnico)
- **Frontend:** HTML, CSS y JavaScript sin frameworks (módulos ES). Archivos principales: `app.html`, `app-krsh.js`, `app.css`, `personaje.js`, `temporada.js`, `i18n.js`/`i18n-en.js`, `iconos.js`, `iconos-logros.js`, `reglamento.js`, `admin.html`/`admin.js`/`admin.css`, `index.html`/`app.js`, `sw.js`, `manifest.webmanifest`.
- Es una **PWA**: se instala desde Safari ("Agregar a inicio"). Nombre "KRSH Rage Room", nombre corto "KRSH", color de tema y fondo `#0b0b0c`.
- **Hosting:** Netlify (se sube arrastrando la carpeta). `version.json` avisa "Nueva actualización disponible". Versión actual **2.0.28**.
- **Backend:** **Supabase** (base de datos Postgres, Auth, Storage, Edge Functions). Seguridad con RLS y funciones `security definer`. Tablas principales: paquetes, reservas, salas, extras, avisos, admins, monedas_movimientos, amistades, solicitudes, codigos_amigo, membresia_*, temporada_premios, desbloqueo_total, sitio_ajustes.
- **Push:** Web Push con la Edge Function `enviar-push`.
- **Apple Wallet:** el botón y la función `wallet-pase` están listos, pero falta la cuenta de Apple Developer para firmar los pases.
- Pagos en línea: el borrador del webhook de Mercado Pago existe, pero **no está activo**.
- Los accesos (URL del proyecto, llaves y cuentas) te los paso aparte. **No los pongas en ningún archivo público.**

---

## 10. Lo que necesito: subir KRSH a la App Store
Ayúdame paso a paso, como a alguien que no programa:
1. **Cuenta Apple Developer** (99 USD al año), de preferencia a nombre del negocio, para que salga "KRSH" como vendedor.
2. **Convertir la PWA en app nativa** (por ejemplo con Capacitor o un contenedor WKWebView) **sin rehacer el diseño**. Debe sentirse nativa para que Apple no la rechace por ser "solo una página web" (guía 4.2): push nativas (APNs), Apple Wallet, cámara para QR, gestos, sin barras del navegador y que funcione sin conexión de forma básica.
3. **Iniciar sesión con Apple** si se agregan otros inicios de sesión con terceros (guía 4.8).
4. **Eliminar la cuenta** dentro de la app (ya existe).
5. **Privacidad:** política de privacidad publicada, "App Privacy" en App Store Connect (correo, nombre, teléfono, fecha de nacimiento y compras) y textos de permisos (cámara para QR, notificaciones).
6. **Clasificación por edad:** la actividad es para mayores de 15 con tutor; sin violencia gráfica (son objetos, no personas).
7. **Pagos:** las reservas y membresías son servicios **físicos** que se usan en el local, así que pueden cobrarse con Mercado Pago o en recepción, sin compras dentro de la app de Apple. Las monedas y las piezas del personaje **no se venden con dinero real**, solo se ganan (si algún día se venden, tendría que ser con compras dentro de la app).
8. **Ficha de la App Store:** nombre "KRSH Rage Room", subtítulo, descripción, palabras clave en español e inglés, capturas de iPhone 6.7" y 6.5" (y iPad si aplica), ícono 1024×1024 (KRSH 3D gris con vidrio rojo, sin transparencia), URL de soporte y de marketing.
9. **TestFlight** para probar antes, luego enviarla a revisión. Incluye una **cuenta demo** para el revisor de Apple (puede tener "Todo desbloqueado" para que vea todo).

Primero dime qué necesitas de mí y el orden de los pasos, y después empezamos.
