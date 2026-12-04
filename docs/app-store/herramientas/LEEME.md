# Cómo volver a sacar las capturas

Estas herramientas abren la app real (carpeta `web/`) con datos de ejemplo, sin tocar Supabase.

1. En una terminal, dentro de `web/`: `python3 -m http.server 8765`
2. En otra terminal, dentro de esta carpeta: `npm i playwright` y luego
   `node shots.js raw` (pantallas sin marco) y `node compose.js` (marcos con texto, sale en `final/`).

Los textos de cada captura están al inicio de `compose.js`. Los datos de ejemplo están en `fake-supabase.js`.
