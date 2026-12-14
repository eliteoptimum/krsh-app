# KRSH v2.2.0 · Créditos para elegir qué romper

## Qué cambió

**App (cliente)**
- Paso nuevo en Reservar, después del paquete: **"Elige qué romper"**.
  - Dos modos: **Yo elijo** o **Que KRSH elija**.
  - Barra de créditos con el gradiente de marca: créditos usados, objetos y piezas L.
  - Catálogo en menús desplegables por categoría (Vidrio, Cerámica, Electrónicos, Pantallas, Muebles, Otros), cerrados al inicio. Cada categoría muestra cuántos objetos y créditos lleva el cliente, y cada objeto muestra su tamaño S, M o L y su costo.
  - El botón + se bloquea solo al llegar al límite de créditos, al tope de objetos o a la pieza L. Los objetos agotados aparecen como "Agotado".
  - Si el cliente no elige nada, la reserva queda como "KRSH elige".
- En **Mis reservas** y en el boleto aparece "Qué vas a romper", con el botón **Cambiar selección** hasta 2 horas antes.
- Cada paquete dice cuántos créditos incluye en su línea de resumen, en la página, en Inicio y en Reservar. Ejemplos: "1 persona · 15 min · 8–10 objetos · 13 créditos" y, en cumpleaños, "50 créditos por ronda".
- El texto "Presupuesto: N créditos" de cada paquete, en la página y en la app, ahora sale de la columna de créditos. Si cambia los créditos, el texto se actualiza solo.
- Traducción al inglés de todo lo nuevo.

**Panel de staff**
- En cada reserva aparece "Qué va a romper", con un botón **Cambiar** que funciona a cualquier hora.
- La tarjeta de la reserva muestra la etiqueta "N objetos".
- Sección nueva **Objetos**:
  - **Preparar:** total de objetos por día, por tamaño y por objeto, más la lista de reservas "KRSH elige".
  - **Catálogo** (en menús desplegables por categoría): agregar, modificar y eliminar objetos; también ocultarlos sin borrarlos o marcar "Hay en existencia". Para eliminar se pide confirmación y las reservas que ya lo tienen conservan su nombre.
  - **Créditos:** costo de cada tamaño, máximo de piezas L por ronda, y créditos y tope de objetos de cada paquete.

**Supabase (SQL v2.2.0)**
- Tabla `objetos_tamanos`: S 1, M 2 y L 4 créditos, con máximo 1 L por ronda.
- Columnas `creditos` y `objetos_max` en paquetes. Los valores por ronda son 13/10, 22/18, 36/25, 43/30 y 50/35; Date Night 26/22; Squad, Blackout y Birthday 50/35.
- Tabla `objetos_catalogo` con 18 objetos iniciales de propuesta, editables desde el panel.
- Columna `seleccion` en reservas. El servidor revisa créditos, tope, piezas L y existencia, así que nadie puede saltarse los límites.
- La función `cambiar_seleccion` deja cambiar al cliente hasta 2 horas antes y al staff siempre.
- Las reservas que ya existían quedan como "KRSH elige". Las versiones anteriores de la app siguen reservando sin problema, también como "KRSH elige".

## Cómo instalarlo (en este orden)
1. **SQL:** pegue `creditos-objetos-v2.2.0.sql` en Supabase > SQL Editor y presione Run. Al final deben salir 4 filas con "si". Se puede correr más de una vez.
2. **Web:** suba a Netlify el paquete web 2.2.0. Se arma cuando usted lo pida.
3. **iPhone:** la app nativa trae la web dentro. El cambio llega en la próxima compilación de Codemagic (versión 2.2.0), después de que Apple apruebe la 2.1.x.

Si sube la web antes de correr el SQL, la sección simplemente no aparece y nada se rompe.

## Qué falta / pendiente de su lado
- Ajustar los precios finales (créditos por tamaño y por paquete) en Panel > Objetos > Créditos. No requiere SQL.
- Revisar y ajustar el catálogo inicial de objetos en Panel > Objetos > Catálogo.
- Correr el SQL, aprobar el PR y pedir el paquete cuando quiera instalarlo.
- El botón "Iniciar" (Live Activity) previsto para la v2.2.0 se hará en su propio hilo, dentro de la misma versión y del mismo paquete.

## Pruebas realizadas
- El SQL se probó en una copia local de la base, creada con todos los SQL del repositorio. Se probaron 12 casos: reserva válida, exceso de créditos, segunda pieza L, tope de objetos, reserva sin selección, cumpleaños con 2 rondas, cambio dentro del plazo, cambio fuera del plazo (bloqueado), objeto agotado, staff fuera del plazo (permitido), usuario ajeno (bloqueado) y escritura directa sin función (bloqueada). También se comprobó que se puede volver a correr sin perder datos.
- La app y el panel se probaron de punta a punta en navegador con esa base local: reservar con selección, cambiarla, editarla desde el staff, Preparar, Catálogo y Créditos. Se probaron en español e inglés y en tema claro y oscuro, sin errores en consola.
- No se probó contra la base real de Supabase, porque el conector de este proyecto no tiene acceso a ella.
