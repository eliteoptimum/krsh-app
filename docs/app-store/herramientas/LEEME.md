# Cómo volver a sacar las capturas

Estas herramientas abren la app real (carpeta `web/`) con datos de ejemplo, sin tocar Supabase.
`fake-supabase.js` pone los datos de ejemplo y `fake-nativo.js` hace que la página se vea como en el iPhone.

1. En una terminal, dentro de `web/`: `python3 -m http.server 8765`
2. En otra terminal, en una carpeta vacía: `npm i playwright` y luego
   `node <ruta>/shots.js raw` (pantallas sin marco) y `node <ruta>/compose.js` (marcos con texto, sale en `final/`).

Los textos de cada captura están al inicio de `compose.js`.
