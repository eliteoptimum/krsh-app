// =====================================================
//  KRSH · Creador de personaje (estilo chibi)
//  Todo se dibuja con SVG: no necesita imágenes.
// =====================================================

export const PIELES = ["#ffe3cf", "#f6d0b1", "#e6b48c", "#c98b5e", "#94603e", "#5e3b28", "#79b851"];
export const PELOS = ["#1f1b1e", "#5b3a29", "#8b5a3c", "#e8c25a", "#e3e6ec", "#c23a3a", "#6b4bd6", "#3a6fd6", "#f08bb8", "#3fae7a", "#ff8a1f", "#19c3c9", "#b9f227", "#8b8f99", "#d9a066", "#ff2e3a"];
export const OJOS = ["#6b3f22", "#c8862a", "#8a94a6", "#3a8fd6", "#3fae7a", "#8a5ad6", "#d03a3a", "#ffd21f", "#19c3c9", "#ff5fa2", "#1f1b1e"];
// v2.0.27 · Paleta KRSH: TODA la ropa, cascos y equipo usan estos tonos (con su luz, sombra y orilla),
// así todos los personajes se ven del mismo juego.
export const COLORES = ["#ffe600", "#ff2e3a", "#2a2a31", "#eef0f4", "#3ddc84", "#3d7bff", "#ff5fa2", "#ff8a1f", "#7a4ad6", "#5e9aa3", "#19c3c9", "#b9f227", "#7a4a2a", "#c9ced6", "#2e6b3d", "#8e1b2b", "#5c616b"];
export const FONDOS = ["#ff2e3a", "#ffe600", "#2a2a30", "#3d7bff", "#3ddc84", "#ff5fa2", "#7a3dff", "#ff8a1f", "#5e9aa3", "#f2f2f2", "#19c3c9", "#b9f227", "#0b0b0c", "#7a1020"];

// Categorías del editor: [clave, nombre, opciones, colorClave, paletaColor, nombreColor]
export const CATEGORIAS = [
  ["piel", "Piel", null, "piel", PIELES, "Tono de piel"],
  ["pelo", "Pelo", [["corto", "Corto"], ["largo", "Largo"], ["partido", "Partido"], ["bob", "Bob"], ["coleta", "Coleta"], ["despeinado", "Despeinado"], ["rapado", "Rapado"], ["afro", "Afro"], ["chongo", "Chongo"], ["trenzas", "Trenzas"], ["mohicano", "Mohicano"], ["picos", "Picos"], ["fleco", "Fleco"], ["calvo", "Calvo"], ["heroe", "Héroe"], ["melena", "Melena de trueno"], ["largo_villano", "Peinado de villano"]], "peloColor", PELOS, "Color de pelo"],
  ["expresion", "Cara", [["serio", "Serio"], ["enojado", "Enojado"], ["gatito", "Gatito"], ["feliz", "Feliz"], ["grito", "Gritando"], ["aburrido", "Aburrido"], ["guino", "Guiño"], ["sorprendido", "Sorprendido"], ["malvado", "Malvado"], ["lengua", "Lengua"], ["triste", "Triste"], ["loco", "Loco"], ["furia", "Furia"], ["determinado", "Determinado"]], "ojos", OJOS, "Color de ojos"],
  ["mascara", "Máscara", [["ninguna", "Sin máscara"], ["tactica", "Táctica"], ["gas", "Antigás"], ["blindada", "Blindada"], ["bandana", "Paliacate"]], "equipoColor", COLORES, "Color del equipo"],
  ["casco", "Casco", [["ninguno", "Nada"], ["careta", "Casco con careta"], ["obra", "Casco de obra"], ["audifonos", "Audífonos"], ["gorra", "Gorra"], ["gorraatras", "Gorra al revés"], ["gorro", "Gorro"], ["vaquero", "Sombrero vaquero"], ["corona", "Corona"], ["cuernos", "Cuernos"], ["banda", "Banda"], ["orejas", "Orejas"], ["capucha", "Capucha"], ["armadura", "Casco de armadura"], ["centinela", "Casco de centinela"], ["tejedor", "Máscara de tejedor"], ["destino", "Máscara del destino"], ["alado", "Casco alado"], ["cuernos_caos", "Cuernos del caos"]], "equipoColor", COLORES, "Color del equipo"],
  ["lentes", "Lentes", [["ninguno", "Sin lentes"], ["seguridad", "De seguridad"], ["visor", "Visor"], ["goggles", "Goggles arriba"], ["sol", "De sol"], ["redondos", "Redondos"], ["parche", "Parche"], ["antifaz", "Antifaz"], ["hud", "Visor de combate"]], null, null, null],
  ["marca", "Marcas", [["ninguna", "Nada"], ["rayas", "Rayas"], ["pintura", "Pintura de guerra"], ["curita", "Curita"], ["cicatriz", "Cicatriz"], ["pecas", "Pecas"], ["rayo", "Rayo"], ["vidrio", "Raspones"], ["energia", "Gema de energía"], ["hollin", "Hollín de batalla"]], null, null, null],
  ["ropa", "Ropa", [["tactica", "Táctica"], ["sudadera", "Sudadera"], ["overol", "Overol"], ["chamarra", "Chamarra"], ["playera", "Playera"], ["camisa", "Camisa y corbata"], ["chaleco", "Chaleco reflejante"], ["jersey", "Jersey"], ["cuero", "Chamarra de cuero"], ["hawaiana", "Hawaiana"], ["bata", "Bata"], ["traje", "Traje"], ["armadura", "Armadura"], ["estelar", "Traje estelar"], ["tejedor", "Traje de tejedor"], ["destino", "Armadura del destino"], ["capa", "Capa de trueno"], ["caos", "Traje del caos"], ["rota", "Furia verde"], ["cosmica", "Traje cósmico"], ["sigilo", "Traje de sigilo"], ["hechicero", "Túnica de hechicero"]], "ropaColor", COLORES, "Color de ropa"],
  ["arma", "Arma", [["ninguna", "Puños"], ["bate", "Bate"], ["batemetal", "Bate de metal"], ["mazo", "Mazo"], ["martillo", "Martillo"], ["hacha", "Hacha"], ["pala", "Pala"], ["palanca", "Palanca"], ["sarten", "Sartén"], ["golf", "Palo de golf"], ["tubo", "Tubo"], ["llave", "Llave inglesa"], ["teclado", "Teclado"], ["guitarra", "Guitarra"], ["extintor", "Extintor"], ["escudo", "Escudo estelar"], ["martillo_trueno", "Martillo de trueno"], ["arco", "Arco"], ["cetro", "Cetro del caos"]], null, null, null],
  ["fondo", "Fondo", [["liso", "Liso"], ["degradado", "Degradado"], ["rayos", "Explosión"], ["grietas", "Grietas"], ["vidrio", "Vidrio roto"], ["puntos", "Puntos"], ["rayas", "Rayas"], ["fuego", "Fuego"], ["ciudad", "Ciudad de noche"], ["telarana", "Telaraña"], ["tormenta", "Tormenta"], ["cosmos", "Cosmos"], ["portal", "Portal"], ["multiverso", "Multiverso"], ["laboratorio", "Laboratorio"]], "fondoColor", FONDOS, "Color de fondo"],
];

// Ideas de personajes para empezar (todas se pueden cambiar)
export const IDEAS = [
  { nombre: "La Demoledora", desc: "Fría, callada y con mazo.", p: { piel: 0, pelo: "largo", peloColor: "#e3e6ec", ojos: "#8a94a6", expresion: "serio", marca: "rayas", mascara: "tactica", casco: "ninguno", lentes: "ninguno", equipoColor: "#ffe600", ropa: "tactica", ropaColor: "#1f1f23", arma: "mazo", fondo: "grietas", fondoColor: "#ff2e3a" } },
  { nombre: "Operador Zero", desc: "Audífonos puestos y palanca lista.", p: { piel: 1, pelo: "corto", peloColor: "#1f1b1e", ojos: "#6b3f22", expresion: "gatito", marca: "ninguna", mascara: "ninguna", casco: "audifonos", lentes: "seguridad", equipoColor: "#1f1f23", ropa: "tactica", ropaColor: "#2a2a30", arma: "palanca", fondo: "rayos", fondoColor: "#ffe600" } },
  { nombre: "Tóxica", desc: "Máscara antigás y pintura morada.", p: { piel: 0, pelo: "partido", peloColor: "#1f1b1e", ojos: "#8a5ad6", expresion: "enojado", marca: "pintura", mascara: "gas", casco: "ninguno", lentes: "ninguno", equipoColor: "#8a5ad6", ropa: "sudadera", ropaColor: "#1f1f23", arma: "bate", fondo: "puntos", fondoColor: "#7a3dff" } },
  { nombre: "Chispa", desc: "Tierna hasta que agarra el sartén.", p: { piel: 1, pelo: "bob", peloColor: "#5b3a29", ojos: "#c8862a", expresion: "gatito", marca: "ninguna", mascara: "ninguna", casco: "audifonos", lentes: "seguridad", equipoColor: "#ff5fa2", ropa: "playera", ropaColor: "#f2f2f2", arma: "sarten", fondo: "degradado", fondoColor: "#ff5fa2" } },
  { nombre: "Acero", desc: "Respirador blindado. No habla, rompe.", p: { piel: 0, pelo: "partido", peloColor: "#e3e6ec", ojos: "#3a8fd6", expresion: "serio", marca: "ninguna", mascara: "blindada", casco: "ninguno", lentes: "ninguno", equipoColor: "#5e9aa3", ropa: "chamarra", ropaColor: "#4a4f57", arma: "tubo", fondo: "vidrio", fondoColor: "#3d7bff" } },
  { nombre: "El Godín", desc: "Viene directo de la junta con su teclado.", p: { piel: 2, pelo: "corto", peloColor: "#5b3a29", ojos: "#6b3f22", expresion: "grito", marca: "ninguna", mascara: "ninguna", casco: "ninguno", lentes: "ninguno", equipoColor: "#ffe600", ropa: "camisa", ropaColor: "#ff2e3a", arma: "teclado", fondo: "rayas", fondoColor: "#3d7bff" } },
  { nombre: "La Sombra", desc: "Capucha, visor y llave inglesa.", p: { piel: 3, pelo: "corto", peloColor: "#1f1b1e", ojos: "#ffd21f", expresion: "enojado", marca: "ninguna", mascara: "tactica", casco: "capucha", lentes: "visor", equipoColor: "#ffe600", ropa: "sudadera", ropaColor: "#1f1f23", arma: "llave", fondo: "fuego", fondoColor: "#2a2a30" } },
  { nombre: "Novato", desc: "Primera vez. Ya le encantó.", p: { piel: 2, pelo: "despeinado", peloColor: "#c23a3a", ojos: "#3fae7a", expresion: "feliz", marca: "curita", mascara: "ninguna", casco: "careta", lentes: "ninguno", equipoColor: "#ffe600", ropa: "overol", ropaColor: "#ffe600", arma: "bate", fondo: "liso", fondoColor: "#2a2a30" } },
  { nombre: "Gata Salvaje", desc: "Orejas, paliacate y palo de golf.", p: { piel: 4, pelo: "coleta", peloColor: "#f08bb8", ojos: "#d03a3a", expresion: "guino", marca: "rayas", mascara: "bandana", casco: "orejas", lentes: "ninguno", equipoColor: "#ff2e3a", ropa: "chamarra", ropaColor: "#1f1f23", arma: "golf", fondo: "rayos", fondoColor: "#ff2e3a" } },
];

export const PERSONAJE_BASE = { nombre: "", ...IDEAS[0].p };

// ---------- utilidades de color ----------
const OSC = "#1d1418";
export function oscurecer(hex, f = 0.72) {
  const n = parseInt(String(hex).slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0");
  return "#" + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
}
const aclarar = (hex, f = 0.4) => {
  const n = parseInt(String(hex).slice(1), 16);
  const c = (v) => Math.round(v + (255 - v) * f).toString(16).padStart(2, "0");
  return "#" + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
};
const claro = (hex) => ["#ffe600", "#f2f2f2", "#eef0f4", "#e3e6ec", "#3ddc84", "#e8c25a", "#c9ced6", "#b9f227"].includes(hex);

// ---------- Estilo unificado (v2.0.27) ----------
const TINTA = "#1d1418";
const rgb = (h) => { const n = parseInt(String(h).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const hex = (r) => "#" + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mezclar = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
const distancia = (a, b) => { const A = rgb(a), B = rgb(b), m = (A[0] + B[0]) / 2; return (2 + m / 256) * (A[0] - B[0]) ** 2 + 4 * (A[1] - B[1]) ** 2 + (2 + (255 - m) / 256) * (A[2] - B[2]) ** 2; };
// Colores guardados de antes (de otra paleta) se acomodan al tono KRSH más parecido
const aPaleta = (h) => (/^#[0-9a-f]{6}$/i.test(h || "") ? COLORES.reduce((m, c) => (distancia(h, c) < distancia(h, m) ? c : m), COLORES[0]) : COLORES[0]);
// Orilla: el mismo color de la pieza, oscurecido hacia la tinta (nunca negro puro ni grosores distintos)
const orilla = (h) => mezclar(h, TINTA, 0.68);
// Volumen: la misma luz (arriba a la izquierda) y sombra (abajo a la derecha) en pelo, cascos, máscaras y ropa
let nVol = 0;
function volumen(markup, id, extra = 0, grad = "vol") {
  if (!markup) return "";
  const forma = markup.replace(/<defs>[\s\S]*?<\/defs>/g, "").replace(/<\/?g\b[^>]*>/g, "").replace(/<text[\s\S]*?<\/text>/g, "");
  const k = id + "v" + ++nVol;
  return markup + `<clipPath id="${k}">${forma}</clipPath><rect x="-20" y="-20" width="240" height="260" fill="url(#${id}${grad})" clip-path="url(#${k})"/>` +
    (extra ? `<rect x="-20" y="-20" width="240" height="260" fill="${TINTA}" opacity="${extra}" clip-path="url(#${k})"/>` : "");
}
function unificarOrillas(svg) {
  return svg.replace(/<(path|ellipse|circle|rect)\b([^>]*?)\/>/g, (m, tag, at) => {
    const f = /\bfill="(#[0-9a-fA-F]{6})"/.exec(at), k = /\bstroke="(#[0-9a-fA-F]{6})"/.exec(at), w = /\bstroke-width="([\d.]+)"/.exec(at);
    if (!f || !k) return m;
    const ancho = w ? +w[1] : 1;
    if (ancho < 1.4 || ancho > 3.6) return m;
    let a = at.replace(k[0], `stroke="${orilla(f[1])}"`);
    a = w ? a.replace(w[0], 'stroke-width="2.6"') : a + ' stroke-width="2.6"';
    if (!/stroke-linejoin/.test(a)) a += ' stroke-linejoin="round"';
    return `<${tag}${a}/>`;
  });
}

// ---------- FONDOS ----------
function fondo(p, id) {
  const c = p.fondoColor, d = oscurecer(c, 0.55), l = aclarar(c, 0.25);
  const base = `<rect width="200" height="200" fill="${c}"/>`;
  switch (p.fondo) {
    case "degradado": return `<defs><linearGradient id="${id}fd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l}"/><stop offset="1" stop-color="${oscurecer(c, 0.4)}"/></linearGradient></defs><rect width="200" height="200" fill="url(#${id}fd)"/>`;
    case "rayos": {
      let r = "";
      for (let i = 0; i < 18; i += 2) {
        const a1 = (i / 18) * Math.PI * 2, a2 = ((i + 1) / 18) * Math.PI * 2;
        r += `<path d="M100 96 L${100 + Math.cos(a1) * 200} ${96 + Math.sin(a1) * 200} L${100 + Math.cos(a2) * 200} ${96 + Math.sin(a2) * 200} Z" fill="${l}"/>`;
      }
      return base + r;
    }
    case "grietas": return base + `<g stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 40 L30 52 L44 30 L70 44 L84 20 L100 0"/><path d="M30 52 L22 80 L0 92"/><path d="M200 60 L168 70 L156 48 L130 60"/><path d="M168 70 L176 104 L200 118"/>
      <path d="M0 160 L26 150 L40 172 L62 160"/><path d="M200 170 L170 160 L158 180 L140 200"/></g>`;
    case "vidrio": return base + `<g stroke="rgba(255,255,255,.75)" stroke-width="1.6" fill="none">
      <path d="M160 40 L200 10 M160 40 L200 56 M160 40 L130 0 M160 40 L104 18 M160 40 L118 76 M160 40 L178 96 M160 40 L200 120"/>
      <path d="M146 30 L172 26 L180 46 L168 58 L148 54 Z" /><path d="M128 16 L190 20 L196 70 L170 82 L124 62 Z"/></g>
      <path d="M160 40 L200 10 L200 56 Z" fill="rgba(255,255,255,.18)"/><path d="M160 40 L104 18 L118 76 Z" fill="rgba(255,255,255,.12)"/>`;
    case "puntos": return `<defs><pattern id="${id}pt" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="3" fill="${l}"/></pattern></defs>${base}<rect width="200" height="200" fill="url(#${id}pt)"/>`;
    case "rayas": return `<defs><pattern id="${id}ry" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="11" height="22" fill="${l}"/></pattern></defs>${base}<rect width="200" height="200" fill="url(#${id}ry)"/>`;
    case "fuego": return `<rect width="200" height="200" fill="${oscurecer(c, 0.8)}"/>
      <path d="M0 200 L0 120 Q14 140 20 110 Q30 70 46 100 Q52 60 70 90 Q80 50 96 84 Q110 40 124 86 Q138 56 150 96 Q164 66 172 104 Q186 80 200 120 L200 200 Z" fill="#ff2e3a"/>
      <path d="M0 200 L0 150 Q18 160 26 136 Q40 112 52 140 Q66 104 82 136 Q100 100 116 136 Q132 108 146 140 Q162 116 176 146 Q190 130 200 150 L200 200 Z" fill="#ff8a1f"/>
      <path d="M0 200 L0 176 Q24 180 36 166 Q54 154 70 172 Q92 150 112 172 Q134 156 150 174 Q172 160 200 178 L200 200 Z" fill="#ffe600"/>`;
    case "ciudad": {
      let v = "";
      [[0, 120, 26], [24, 92, 22], [44, 132, 18], [60, 70, 26], [84, 110, 20], [102, 52, 22], [122, 98, 24], [144, 128, 18], [160, 84, 22], [180, 116, 20]].forEach(([x, y, w], i) => {
        v += `<rect x="${x}" y="${y}" width="${w}" height="${200 - y}" fill="${i % 2 ? "#14141c" : "#1c1c28"}"/>`;
        for (let yy = y + 8; yy < 196; yy += 12) for (let xx = x + 4; xx < x + w - 4; xx += 7) if ((xx * 7 + yy * 3 + i) % 5 < 2) v += `<rect x="${xx}" y="${yy}" width="3" height="4" fill="#ffd96a" opacity=".85"/>`;
      });
      return `<defs><linearGradient id="${id}cd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121a3a"/><stop offset=".7" stop-color="${oscurecer(c, 0.5)}"/></linearGradient></defs><rect width="200" height="200" fill="url(#${id}cd)"/><circle cx="160" cy="34" r="14" fill="#f2f2f2" opacity=".9"/>` + v;
    }
    case "telarana": {
      let w = "";
      const cx = 100, cy = 96;
      const ang = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2 + 0.2);
      ang.forEach((a) => (w += `<path d="M${cx} ${cy} L${cx + Math.cos(a) * 170} ${cy + Math.sin(a) * 170}"/>`));
      [22, 44, 70, 100, 134].forEach((r) => (w += `<path d="${ang.map((a, i) => `${i ? "L" : "M"}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`).join(" ")} Z"/>`));
      return base + `<g stroke="${claro(c) ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.55)"}" stroke-width="1.6" fill="none">${w}</g>`;
    }
    case "tormenta": return `<defs><linearGradient id="${id}tm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1f33"/><stop offset="1" stop-color="${oscurecer(c, 0.45)}"/></linearGradient></defs><rect width="200" height="200" fill="url(#${id}tm)"/>
      <g fill="#2c3350"><ellipse cx="30" cy="24" rx="50" ry="22"/><ellipse cx="110" cy="14" rx="60" ry="22"/><ellipse cx="190" cy="28" rx="44" ry="22"/></g>
      <path d="M34 40 L22 82 L36 80 L20 130 L52 72 L38 74 L50 40 Z" fill="#ffe94d"/><path d="M176 44 L164 78 L176 76 L160 120 L190 68 L178 70 L190 44 Z" fill="#ffe94d"/>
      <path d="M34 40 L22 82 L36 80 L20 130" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/><path d="M176 44 L164 78 L176 76 L160 120" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/>`;
    case "cosmos": {
      let e = "";
      for (let i = 0; i < 46; i++) e += `<circle cx="${(i * 73) % 200}" cy="${(i * 41 + (i % 7) * 13) % 200}" r="${i % 9 === 0 ? 1.9 : i % 3 === 0 ? 1.2 : 0.8}" fill="#fff" opacity="${0.5 + (i % 5) / 10}"/>`;
      return `<defs><radialGradient id="${id}cs" cx=".7" cy=".25" r="1"><stop offset="0" stop-color="#6a3fd6"/><stop offset=".45" stop-color="#22184f"/><stop offset="1" stop-color="#07071a"/></radialGradient></defs><rect width="200" height="200" fill="url(#${id}cs)"/>
        <ellipse cx="50" cy="150" rx="70" ry="26" fill="${c}" opacity=".25" transform="rotate(-24 50 150)"/>${e}<path d="M160 30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" fill="#fff"/>`;
    }
    case "portal": {
      let k = "";
      for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; k += `<circle cx="${(100 + Math.cos(a) * 84).toFixed(1)}" cy="${(96 + Math.sin(a) * 84).toFixed(1)}" r="${i % 3 ? 1.6 : 2.6}" fill="#ffe08a"/>`; }
      return `<rect width="200" height="200" fill="#120c0a"/><circle cx="100" cy="96" r="84" fill="none" stroke="#ff8a1f" stroke-width="9" opacity=".9"/><circle cx="100" cy="96" r="84" fill="none" stroke="#ffd36b" stroke-width="3" stroke-dasharray="7 5"/>
        <circle cx="100" cy="96" r="72" fill="none" stroke="#ff8a1f" stroke-width="2" stroke-dasharray="3 6" opacity=".7"/><circle cx="100" cy="96" r="78" fill="${c}" opacity=".18"/>${k}`;
    }
    case "multiverso": {
      const col = ["#ff2e3a", "#ff8a1f", "#ffe600", "#3ddc84", "#19c3c9", "#3d7bff", "#8a5ad6"];
      return `<rect width="200" height="200" fill="#0d0b1a"/>` + col.map((k, i) => `<circle cx="${100 + i * 6}" cy="${96 - i * 4}" r="${150 - i * 18}" fill="none" stroke="${k}" stroke-width="9" opacity=".8"/>`).join("") + `<circle cx="136" cy="72" r="26" fill="#0d0b1a"/>`;
    }
    case "laboratorio": {
      const hx = (x, y) => `<path d="M${x} ${y - 12} L${x + 10.4} ${y - 6} L${x + 10.4} ${y + 6} L${x} ${y + 12} L${x - 10.4} ${y + 6} L${x - 10.4} ${y - 6} Z"/>`;
      let h = "";
      for (let f = 0; f < 10; f++) for (let k = 0; k < 11; k++) h += hx(k * 20.8 + (f % 2) * 10.4, f * 18 + 4);
      return `<defs><radialGradient id="${id}lb" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#1d5a74"/><stop offset="1" stop-color="#081820"/></radialGradient></defs><rect width="200" height="200" fill="url(#${id}lb)"/><g fill="none" stroke="#5ad7ff" stroke-width="1.2" opacity=".45">${h}</g><circle cx="100" cy="96" r="60" fill="#5ad7ff" opacity=".12"/>`;
    }
    default: return base;
  }
}

// ---------- ARMAS (van detrás, asomando por el hombro) ----------
function arma(a) {
  const g = (x) => `<g transform="translate(-16 6) rotate(17 168 120)">${x}</g>`;
  const madera = "#c98a4b", maderaO = "#653a1a", acero = "#9aa1ab", aceroO = "#545055";
  switch (a) {
    case "bate": return g(`<path d="M164 210 L174 210 L182 22 Q170 2 158 22 Z" fill="${madera}" stroke="${maderaO}" stroke-width="3"/><path d="M164 40 L166 190" stroke="#e1bf9c" stroke-width="3" stroke-linecap="round"/><rect x="162" y="168" width="13" height="40" fill="#1e1e23"/>`);
    case "mazo": return g(`<rect x="164" y="30" width="10" height="180" rx="4" fill="#7a4a2a" stroke="${maderaO}" stroke-width="2.5"/><rect x="140" y="4" width="58" height="34" rx="6" fill="${acero}" stroke="${aceroO}" stroke-width="3"/><path d="M146 12 H192" stroke="#e1e4e8" stroke-width="3"/>`);
    case "palanca": return g(`<path d="M169 210 L169 30 Q169 4 146 8" stroke="#1b1519" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M169 210 L169 30 Q169 4 146 8" stroke="#b8212a" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M146 8 L138 2 M146 8 L138 16" stroke="#1b1519" stroke-width="5" stroke-linecap="round"/>`);
    case "sarten": return g(`<rect x="163" y="60" width="12" height="150" rx="5" fill="#2a2a31" stroke="#000" stroke-width="2"/><circle cx="169" cy="34" r="34" fill="#2a2a31" stroke="#111113" stroke-width="4"/><circle cx="169" cy="34" r="24" fill="#545055"/><path d="M154 22 Q164 12 178 14" stroke="#8a8a8e" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    case "golf": return g(`<path d="M169 8 V210" stroke="#c7cbd1" stroke-width="5"/><rect x="163" y="160" width="12" height="50" rx="3" fill="#1e1e23"/><path d="M171 4 L144 4 Q134 8 140 18 L171 18 Z" fill="#c7cbd1" stroke="#6f747b" stroke-width="2.5"/>`);
    case "tubo": return g(`<rect x="160" y="10" width="18" height="200" rx="3" fill="${acero}" stroke="${aceroO}" stroke-width="3"/><path d="M165 16 V204" stroke="#e1e4e8" stroke-width="3"/><rect x="156" y="6" width="26" height="14" rx="3" fill="#7f7f82" stroke="${aceroO}" stroke-width="2.5"/>`);
    case "llave": return g(`<rect x="161" y="40" width="16" height="170" rx="7" fill="${acero}" stroke="${aceroO}" stroke-width="3"/><path d="M150 44 Q148 14 160 4 L162 24 L176 24 L178 4 Q190 14 188 44 Z" fill="${acero}" stroke="${aceroO}" stroke-width="3" stroke-linejoin="round"/><path d="M166 60 V196" stroke="#e1e4e8" stroke-width="3"/>`);
    case "batemetal": return g(`<path d="M164 210 L174 210 L182 22 Q170 2 158 22 Z" fill="#c7cbd1" stroke="#605a5e" stroke-width="3"/><path d="M165 40 L166 190" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><rect x="162" y="168" width="14" height="42" rx="3" fill="#1e1e23"/><path d="M162 176 H176 M162 186 H176 M162 196 H176" stroke="#ff2e3a" stroke-width="2"/>`);
    case "martillo": return g(`<rect x="164" y="40" width="10" height="170" rx="4" fill="${madera}" stroke="${maderaO}" stroke-width="2.5"/><path d="M140 20 L192 20 L192 44 L140 44 Q130 32 140 20 Z" fill="${acero}" stroke="${aceroO}" stroke-width="3"/><path d="M192 22 Q206 26 204 44 L192 40 Z" fill="${acero}" stroke="${aceroO}" stroke-width="2.5"/>`);
    case "hacha": return g(`<rect x="164" y="10" width="10" height="200" rx="4" fill="${madera}" stroke="${maderaO}" stroke-width="2.5"/><path d="M174 18 Q206 14 206 46 Q206 74 174 70 Z" fill="${acero}" stroke="${aceroO}" stroke-width="3"/><path d="M196 24 Q202 46 196 66" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`);
    case "pala": return g(`<rect x="165" y="60" width="8" height="150" rx="3" fill="${madera}" stroke="${maderaO}" stroke-width="2"/><path d="M150 8 L188 8 L188 50 Q169 72 150 50 Z" fill="#91949a" stroke="#454147" stroke-width="3"/><path d="M162 196 H176 L178 212 H160 Z" fill="#1e1e23"/>`);
    case "guitarra": return g(`<rect x="164" y="10" width="10" height="120" rx="3" fill="#3b251e" stroke="#111113" stroke-width="2"/><rect x="160" y="0" width="18" height="22" rx="4" fill="#1e1e23"/><path d="M169 120 C140 120 136 150 150 160 C132 174 140 212 169 212 C198 212 206 174 188 160 C202 150 198 120 169 120 Z" fill="#ff2e3a" stroke="#66131f" stroke-width="3"/><circle cx="169" cy="168" r="9" fill="#1e1e23"/><path d="M166 20 V200 M172 20 V200" stroke="#e1e4e8" stroke-width="1"/>`);
    case "extintor": return g(`<rect x="152" y="70" width="34" height="140" rx="14" fill="#ff2e3a" stroke="#66131f" stroke-width="3"/><rect x="152" y="120" width="34" height="26" fill="#eef0f4"/><rect x="162" y="52" width="14" height="20" fill="#1e1e23"/><path d="M176 56 Q196 54 200 80" stroke="#1e1e23" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M158 56 L146 50" stroke="#1e1e23" stroke-width="5" stroke-linecap="round"/>`);
    case "teclado": {
      let t = "";
      for (let f = 0; f < 8; f++) for (let k = 0; k < 4; k++) t += `<rect x="${147 + k * 12}" y="${14 + f * 13}" width="9" height="9" rx="2" fill="#454147"/>`;
      return g(`<rect x="141" y="6" width="56" height="112" rx="6" fill="#1e1e23" stroke="#000" stroke-width="3"/>${t}`);
    }
    case "escudo": return g(`<circle cx="166" cy="64" r="44" fill="#b8212a" stroke="#66131f" stroke-width="3"/><circle cx="166" cy="64" r="34" fill="#eef0f4"/><circle cx="166" cy="64" r="24" fill="#b8212a"/><circle cx="166" cy="64" r="15" fill="#2c59b8"/>
      <path d="M166 52 L169.5 61 L179 61 L171.5 66.5 L174.5 76 L166 70 L157.5 76 L160.5 66.5 L153 61 L162.5 61 Z" fill="#fff"/><path d="M136 44 Q148 30 166 28" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`);
    case "martillo_trueno": return g(`<rect x="164" y="54" width="11" height="140" rx="4" fill="#653a1a" stroke="#3b251e" stroke-width="2.5"/><path d="M164 70 L175 78 M164 86 L175 94 M164 102 L175 110 M164 118 L175 126" stroke="#3b251e" stroke-width="2"/>
      <rect x="138" y="10" width="62" height="46" rx="5" fill="#91949a" stroke="#454147" stroke-width="3"/><path d="M144 18 H194" stroke="#e1e4e8" stroke-width="3"/><path d="M150 34 H188 M150 44 H188" stroke="#605a5e" stroke-width="2"/>
      <path d="M169 194 Q156 206 150 212" stroke="#3b251e" stroke-width="3" fill="none"/><path d="M196 62 L188 78 L196 78 L186 96" stroke="#ffe94d" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`);
    case "arco": return g(`<path d="M152 6 Q206 108 152 210" stroke="#58359a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M152 6 Q206 108 152 210" stroke="#7a4ad6" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M152 8 V208" stroke="#e1e4e8" stroke-width="1.6"/>
      <path d="M166 30 V200" stroke="#454147" stroke-width="3.5"/><path d="M166 14 L158 32 L174 32 Z" fill="#91949a" stroke="#454147" stroke-width="2"/><path d="M166 184 L158 198 M166 184 L174 198 M166 192 L158 206 M166 192 L174 206" stroke="#58359a" stroke-width="3" stroke-linecap="round"/>`);
    case "cetro": return g(`<rect x="165" y="44" width="9" height="166" rx="4" fill="#d9a33a" stroke="#655710" stroke-width="2.5"/><path d="M165 80 H174 M165 120 H174 M165 160 H174" stroke="#655710" stroke-width="2"/>
      <path d="M169 48 Q140 40 146 6 Q158 26 169 26 Q180 26 192 6 Q198 40 169 48 Z" fill="#d9a33a" stroke="#655710" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="169" cy="32" r="10" fill="#5ad7ff" stroke="#128c91" stroke-width="2"/><circle cx="166" cy="29" r="3" fill="#fff"/>`);
    default: return "";
  }
}

// ---------- ROPA ----------
const CUERPO = "M10 210 C14 182 54 168 100 168 C146 168 186 182 190 210 Z";
function ropa(p) {
  const c = p.ropaColor, d = oscurecer(c, 0.6), s = `stroke="${oscurecer(c, 0.45)}" stroke-width="2.5"`;
  switch (p.ropa) {
    case "tactica": return `<path d="${CUERPO}" fill="${c}" ${s}/><ellipse cx="38" cy="196" rx="26" ry="16" fill="${d}"/><ellipse cx="162" cy="196" rx="26" ry="16" fill="${d}"/>
      <path d="M68 150 L132 150 L136 184 Q100 194 64 184 Z" fill="${d}" ${s}/><path d="M66 176 Q100 186 134 176" stroke="#ffe600" stroke-width="3" fill="none"/><path d="M84 152 V186 M116 152 V186" stroke="${oscurecer(c, 0.4)}" stroke-width="2"/>`;
    case "sudadera": return `<path d="${CUERPO}" fill="${c}" ${s}/><path d="M52 176 Q100 146 148 176 Q100 194 52 176 Z" fill="${oscurecer(c, 0.78)}" ${s}/><path d="M88 182 L86 206 M112 182 L114 206" stroke="#eef0f4" stroke-width="3" stroke-linecap="round"/>`;
    case "overol": return `<path d="${CUERPO}" fill="#2a2a31" stroke="#111" stroke-width="2.5"/><path d="M60 210 L62 186 Q100 194 138 186 L140 210 Z" fill="${c}" ${s}/><path d="M66 188 L56 172 M134 188 L144 172" stroke="${c}" stroke-width="10" stroke-linecap="round"/><circle cx="66" cy="188" r="4" fill="#ffe600" stroke="#111" stroke-width="1.5"/><circle cx="134" cy="188" r="4" fill="#ffe600" stroke="#111" stroke-width="1.5"/>`;
    case "chamarra": return `<path d="${CUERPO}" fill="${c}" ${s}/><path d="M78 168 L100 200 L90 168 Z M122 168 L100 200 L110 168 Z" fill="${d}"/><path d="M100 196 V210" stroke="#c7cbd1" stroke-width="3"/><path d="M80 166 Q100 176 120 166" fill="none" stroke="${d}" stroke-width="4"/>`;
    case "camisa": return `<path d="${CUERPO}" fill="#eef0f4" stroke="#c7cbd1" stroke-width="2.5"/><path d="M78 164 L100 182 L122 164 L116 160 L100 174 L84 160 Z" fill="#fff" stroke="#c7cbd1" stroke-width="2"/><path d="M94 180 L106 180 L110 190 L104 210 L96 210 L90 190 Z" fill="${c}" ${s}/><path d="M95 180 L105 180 L102 186 L98 186 Z" fill="${d}"/>`;
    case "chaleco": return `<path d="${CUERPO}" fill="#2a2a31" stroke="#111" stroke-width="2.5"/><path d="M40 210 C44 190 60 176 80 170 L92 210 Z M160 210 C156 190 140 176 120 170 L108 210 Z" fill="${c}" ${s}/><path d="M48 192 L86 190 M152 192 L114 190" stroke="#e1e4e8" stroke-width="5"/><path d="M48 192 L86 190 M152 192 L114 190" stroke="#fff" stroke-width="2"/>`;
    case "jersey": return `<path d="${CUERPO}" fill="${c}" ${s}/><path d="M78 168 Q100 188 122 168" stroke="${d}" stroke-width="6" fill="none"/><path d="M20 196 Q30 184 46 180 M180 196 Q170 184 154 180" stroke="${claro(c) ? "#1e1e23" : "#eef0f4"}" stroke-width="5" fill="none"/><text x="100" y="208" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="26" fill="${claro(c) ? "#1e1e23" : "#eef0f4"}">13</text>`;
    case "cuero": return `<path d="${CUERPO}" fill="#211b20" stroke="#000" stroke-width="2.5"/><path d="M80 168 L100 196 L120 168 Z" fill="${c}"/><path d="M80 168 L66 184 L90 192 Z M120 168 L134 184 L110 192 Z" fill="#2a2a31" stroke="#000" stroke-width="2"/><path d="M100 196 V210" stroke="#c7cbd1" stroke-width="2.5"/><g fill="#c7cbd1"><circle cx="70" cy="186" r="2.2"/><circle cx="130" cy="186" r="2.2"/><circle cx="40" cy="196" r="2.2"/><circle cx="160" cy="196" r="2.2"/></g>`;
    case "hawaiana": {
      let f = "";
      [[40, 196], [64, 184], [134, 186], [160, 198], [84, 204], [118, 204]].forEach(([x, y]) => (f += `<g transform="translate(${x} ${y})"><circle r="5" fill="${claro(c) ? "#ff2e3a" : "#ffe600"}"/><circle r="2" fill="#fff"/></g>`));
      return `<path d="${CUERPO}" fill="${c}" ${s}/>${f}<path d="M82 166 L100 186 L118 166" stroke="${d}" stroke-width="3" fill="none"/><path d="M100 186 V210" stroke="${d}" stroke-width="2"/>`;
    }
    case "bata": return `<path d="${CUERPO}" fill="#f6f7f9" stroke="#c7cbd1" stroke-width="2.5"/><path d="M82 166 L100 190 L118 166" fill="${c}" stroke="#c7cbd1" stroke-width="2"/><path d="M100 190 V210" stroke="#c7cbd1" stroke-width="2"/><rect x="118" y="192" width="18" height="12" rx="2" fill="none" stroke="#c7cbd1" stroke-width="2"/><path d="M124 190 V198" stroke="${c}" stroke-width="2.5"/>`;
    case "traje": return `<path d="${CUERPO}" fill="${c}" ${s}/><path d="M84 166 L100 210 L116 166 Z" fill="#f6f7f9"/><path d="M96 172 L104 172 L106 210 L94 210 Z" fill="#ff2e3a"/><path d="M84 166 L74 188 L96 200 Z M116 166 L126 188 L104 200 Z" fill="${oscurecer(c, 0.75)}" ${s}/>`;
    case "armadura": return `<path d="${CUERPO}" fill="#b8212a" stroke="#66131f" stroke-width="2.5"/><ellipse cx="38" cy="194" rx="27" ry="16" fill="#d9a33a" stroke="#655710" stroke-width="2"/><ellipse cx="162" cy="194" rx="27" ry="16" fill="#d9a33a" stroke="#655710" stroke-width="2"/>
      <path d="M72 168 L128 168 L122 178 L78 178 Z" fill="#d9a33a" stroke="#655710" stroke-width="2"/><circle cx="100" cy="190" r="13" fill="#5ad7ff" opacity=".35"/><circle cx="100" cy="190" r="9" fill="#eef0f4" stroke="#454147" stroke-width="2.5"/><circle cx="100" cy="190" r="4" fill="#fff"/>
      <path d="M64 188 L78 206 M136 188 L122 206" stroke="#66131f" stroke-width="2"/>`;
    case "estelar": return `<path d="${CUERPO}" fill="#1f2f6e" stroke="#16224f" stroke-width="2.5"/><path d="M60 194 H140 V210 H60 Z" fill="#eef0f4"/><path d="M60 199 H140 M60 206 H140" stroke="#b8212a" stroke-width="3"/>
      <path d="M100 170 L103.5 179 L113 179 L105.5 184.5 L108.5 194 L100 188 L91.5 194 L94.5 184.5 L87 179 L96.5 179 Z" fill="#fff" stroke="#c7cbd1" stroke-width="1"/>
      <path d="M40 182 L54 210 M160 182 L146 210" stroke="#653a1a" stroke-width="5"/><path d="M78 168 Q100 180 122 168" stroke="#16224f" stroke-width="4" fill="none"/>`;
    case "tejedor": {
      let w = "";
      [[100, 210, 100, 172], [100, 210, 60, 178], [100, 210, 140, 178], [100, 210, 26, 196], [100, 210, 174, 196]].forEach(([a, b, x, y]) => (w += `<path d="M${a} ${b} L${x} ${y}"/>`));
      [16, 28].forEach((r) => (w += `<path d="M${100 - r * 2.4} ${210 - r * 0.6} Q100 ${210 - r * 1.6} ${100 + r * 2.4} ${210 - r * 0.6}"/>`));
      return `<path d="${CUERPO}" fill="#b8212a" stroke="#66131f" stroke-width="2.5"/><path d="M10 210 C14 186 34 176 52 172 L58 210 Z M190 210 C186 186 166 176 148 172 L142 210 Z" fill="#2c59b8"/>
        <g stroke="#41161e" stroke-width="1.3" fill="none">${w}</g><path d="M94 184 L100 178 L106 184 L100 194 Z" fill="#1e1e23"/>`;
    }
    case "destino": return `<path d="${CUERPO}" fill="#91949a" stroke="#454147" stroke-width="2.5"/><path d="M10 210 C12 186 30 174 58 170 L70 210 Z M190 210 C188 186 170 174 142 170 L130 210 Z" fill="#2e6b3d" stroke="#223024" stroke-width="2.5"/>
      <path d="M78 170 L122 170 L116 190 L84 190 Z" fill="#c7cbd1" stroke="#454147" stroke-width="2"/><path d="M86 196 H114" stroke="#454147" stroke-width="2"/><circle cx="64" cy="178" r="5" fill="#d9a33a" stroke="#655710" stroke-width="1.5"/><circle cx="136" cy="178" r="5" fill="#d9a33a" stroke="#655710" stroke-width="1.5"/>`;
    case "capa": return `<path d="${CUERPO}" fill="#2a2a31" stroke="#111" stroke-width="2.5"/><path d="M10 210 C12 186 26 176 46 172 L52 210 Z M190 210 C188 186 174 176 154 172 L148 210 Z" fill="#b8212a" stroke="#66131f" stroke-width="2.5"/>
      <g fill="#c7cbd1" stroke="#605a5e" stroke-width="1.5">${[[84, 182], [116, 182], [84, 196], [116, 196]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join("")}</g><path d="M70 172 L130 172" stroke="#c7cbd1" stroke-width="3"/>`;
    case "caos": return `<path d="${CUERPO}" fill="#214d2c" stroke="#17171b" stroke-width="2.5"/><path d="M76 168 L100 206 L124 168 Z" fill="#17171b"/>
      <path d="M70 168 L100 210 M130 168 L100 210" stroke="#d9a33a" stroke-width="5"/><ellipse cx="38" cy="194" rx="26" ry="15" fill="#d9a33a" stroke="#655710" stroke-width="2"/><ellipse cx="162" cy="194" rx="26" ry="15" fill="#d9a33a" stroke="#655710" stroke-width="2"/><path d="M20 196 Q38 188 56 196 M144 196 Q162 188 180 196" stroke="#655710" stroke-width="2" fill="none"/>`;
    case "rota": {
      const k = PIELES[p.piel] ?? PIELES[1], ko = oscurecer(k, 0.7);
      return `<path d="${CUERPO}" fill="${k}" stroke="${oscurecer(k, 0.55)}" stroke-width="2.5"/><path d="M76 184 Q88 192 98 184 M102 184 Q112 192 124 184 M100 176 V206" stroke="${ko}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <path d="M10 210 C12 192 22 182 36 178 L42 192 L32 196 L40 210 Z M190 210 C188 192 178 182 164 178 L158 192 L168 196 L160 210 Z" fill="#58359a" stroke="#3b2555" stroke-width="2"/>`;
    }
    case "cosmica": return `<path d="${CUERPO}" fill="#1f2f6e" stroke="#1e1d34" stroke-width="2.5"/><path d="M10 210 C14 190 30 178 52 172 L70 210 Z M190 210 C186 190 170 178 148 172 L130 210 Z" fill="#b8212a"/>
      <path d="M100 170 L104 180 L114 177 L108 185 L116 192 L104 190 L100 200 L96 190 L84 192 L92 185 L86 177 L96 180 Z" fill="#ffe600" stroke="#9c752a" stroke-width="1.4"/><path d="M78 170 Q100 182 122 170" stroke="#ffe600" stroke-width="3" fill="none"/>`;
    case "sigilo": return `<path d="${CUERPO}" fill="#17171b" stroke="#000" stroke-width="2.5"/><path d="M100 172 V210" stroke="#91949a" stroke-width="2.5"/><path d="M60 196 H140" stroke="#b8212a" stroke-width="4"/>
      <circle cx="80" cy="196" r="3.5" fill="#c7cbd1"/><circle cx="120" cy="196" r="3.5" fill="#c7cbd1"/><path d="M26 192 L46 186 M174 192 L154 186" stroke="#454147" stroke-width="5" stroke-linecap="round"/>`;
    case "hechicero": return `<path d="${CUERPO}" fill="#1f2f6e" stroke="#1e1d34" stroke-width="2.5"/><path d="M10 210 C12 188 26 176 50 172 L62 210 Z M190 210 C188 188 174 176 150 172 L138 210 Z" fill="#b8212a" stroke="#66131f" stroke-width="2"/>
      <path d="M64 176 Q52 152 66 136 L84 168 Z M136 176 Q148 152 134 136 L116 168 Z" fill="#b8212a" stroke="#66131f" stroke-width="2" stroke-linejoin="round"/>
      <path d="M86 172 L100 184 L114 172" stroke="#d9a33a" stroke-width="3" fill="none"/><circle cx="100" cy="186" r="8" fill="#d9a33a" stroke="#655710" stroke-width="2"/><circle cx="100" cy="186" r="4" fill="#3ddc84"/>`;
    default: return `<path d="${CUERPO}" fill="${c}" ${s}/><path d="M80 168 Q100 184 120 168" stroke="${d}" stroke-width="5" fill="none"/>`;
  }
}

// ---------- PELO ----------
function peloAtras(p) {
  const h = p.peloColor, s = `fill="${h}" stroke="${oscurecer(h, 0.55)}" stroke-width="2.5" stroke-linejoin="round"`;
  switch (p.pelo) {
    case "largo": return `<path d="M40 96 C36 38 70 22 100 22 C130 22 164 38 160 96 L172 206 L28 206 Z" ${s}/>`;
    case "partido": return `<path d="M42 96 C38 40 70 24 100 24 C130 24 162 40 158 96 L166 186 L34 186 Z" ${s}/>`;
    case "bob": return `<path d="M40 100 C36 42 70 26 100 26 C130 26 164 42 160 100 L162 154 L38 154 Z" ${s}/>`;
    case "coleta": return `<path d="M44 100 C40 44 70 28 100 28 C130 28 160 44 156 100 Z" ${s}/><path d="M150 52 Q186 50 186 96 Q186 140 168 160 Q176 120 158 92 Z" ${s}/><circle cx="154" cy="56" r="7" fill="${p.equipoColor}" stroke="${OSC}" stroke-width="2"/>`;
    case "rapado": case "calvo": case "mohicano": return "";
    case "despeinado": return `<path d="M44 104 C38 44 70 26 100 26 C130 26 162 44 156 104 Z" ${s}/>`;
    case "afro": return `<path d="M100 6 C48 6 20 40 24 88 C26 118 38 132 46 138 L154 138 C162 132 174 118 176 88 C180 40 152 6 100 6 Z" ${s}/>`;
    case "chongo": return `<circle cx="100" cy="20" r="20" ${s}/><path d="M44 102 C40 44 70 28 100 28 C130 28 160 44 156 102 Z" ${s}/>`;
    case "trenzas": return `<path d="M44 102 C40 44 70 28 100 28 C130 28 160 44 156 102 Z" ${s}/>${[50, 150].map((x) => [0, 1, 2, 3, 4].map((k) => `<ellipse cx="${x}" cy="${118 + k * 18}" rx="9" ry="11" ${s}/>`).join("")).join("")}`;
    case "picos": return `<path d="M44 102 C40 44 70 28 100 28 C130 28 160 44 156 102 Z" ${s}/>`;
    case "fleco": return `<path d="M42 104 C38 42 70 26 100 26 C130 26 162 42 158 104 L160 150 L40 150 Z" ${s}/>`;
    case "melena": return `<path d="M32 98 C26 32 66 14 100 14 C134 14 174 32 168 98 L182 204 L18 204 Z" ${s}/>`;
    case "largo_villano": return `<path d="M42 96 C38 40 70 24 100 24 C130 24 162 40 158 96 L164 184 Q150 190 140 182 L60 182 Q50 190 36 184 Z" ${s}/>`;
    default: return `<path d="M44 102 C40 44 70 28 100 28 C130 28 160 44 156 102 Z" ${s}/>`;
  }
}
function peloFrente(p) {
  const h = p.peloColor, o = oscurecer(h, 0.55), s = `fill="${h}" stroke="${o}" stroke-width="2.5" stroke-linejoin="round"`;
  const brillo = `<path d="M70 48 Q100 36 130 48" stroke="rgba(255,255,255,.4)" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  switch (p.pelo) {
    case "largo": return `<path d="M46 106 C42 56 70 34 100 34 C130 34 158 56 154 106 Q146 92 140 98 Q138 80 128 70 Q124 88 112 94 Q110 76 100 66 Q92 84 84 94 Q80 80 72 72 Q64 86 60 98 Q54 92 46 106 Z" ${s}/>
      <path d="M50 92 C42 130 46 172 36 206 L56 206 C58 168 60 132 62 100 Z" ${s}/><path d="M150 92 C158 130 154 172 164 206 L144 206 C142 168 140 132 138 100 Z" ${s}/>${brillo}`;
    case "partido": return `<path d="M100 32 C68 32 44 56 46 104 L42 160 C52 136 54 114 58 100 C66 76 84 58 100 44 Z" ${s}/><path d="M100 32 C132 32 156 56 154 104 L158 160 C148 136 146 114 142 100 C134 76 116 58 100 44 Z" ${s}/>
      <path d="M100 34 V44" stroke="${o}" stroke-width="2.5"/>${brillo}`;
    case "bob": return `<path d="M46 108 C42 56 70 34 100 34 C130 34 158 56 154 108 L156 152 L144 152 L142 94 L132 96 L126 84 L116 96 L106 84 L96 96 L86 84 L76 96 L66 84 L58 96 L56 152 L44 152 Z" ${s}/>${brillo}`;
    case "coleta": return `<path d="M46 106 C42 56 70 34 100 34 C132 34 158 56 154 106 C150 86 140 74 126 68 C108 86 82 94 52 98 Z" ${s}/>${brillo}`;
    case "despeinado": return `<path d="M44 106 L34 86 L46 82 L36 58 L54 62 L50 38 L70 46 L72 22 L90 36 L100 16 L110 36 L128 22 L130 46 L150 38 L146 62 L164 58 L154 82 L166 86 L156 106 L148 90 L140 100 L130 78 L118 96 L108 74 L96 96 L84 76 L74 98 L64 80 L54 100 Z" ${s}/>${brillo}`;
    case "rapado": return `<path d="M48 98 C46 52 72 36 100 36 C128 36 154 52 152 98 C146 70 128 54 100 54 C72 54 54 70 48 98 Z" fill="${h}" opacity=".9" stroke="${o}" stroke-width="2"/>`;
    case "calvo": return `<path d="M68 52 Q84 42 100 42" stroke="rgba(255,255,255,.45)" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case "afro": return `<path d="M46 104 C40 66 60 40 100 40 C140 40 160 66 154 104 C148 84 134 70 100 68 C66 70 52 84 46 104 Z" ${s}/><g fill="${oscurecer(h, 0.75)}">${[[40, 40], [70, 22], [100, 16], [130, 22], [160, 40], [34, 76], [166, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join("")}</g>`;
    case "chongo": return `<path d="M46 104 C42 56 70 34 100 34 C130 34 158 56 154 104 C150 76 132 58 100 56 C68 58 50 76 46 104 Z" ${s}/><path d="M84 30 Q100 40 116 30" stroke="${o}" stroke-width="3" fill="none"/>${brillo}`;
    case "trenzas": return `<path d="M46 106 C42 56 70 34 100 34 C130 34 158 56 154 106 C150 80 132 62 100 60 C68 62 50 80 46 106 Z" ${s}/><path d="M100 36 V60" stroke="${o}" stroke-width="2.5"/><circle cx="50" cy="196" r="5" fill="#ff2e3a"/><circle cx="150" cy="196" r="5" fill="#ff2e3a"/>${brillo}`;
    case "mohicano": return `<path d="M86 104 L80 60 L70 50 L86 44 L80 24 L96 30 L100 8 L104 30 L120 24 L114 44 L130 50 L120 60 L114 104 Z" ${s}/><path d="M48 98 C46 60 66 42 84 38 L84 60 C66 64 54 78 48 98 Z M152 98 C154 60 134 42 116 38 L116 60 C134 64 146 78 152 98 Z" fill="${h}" opacity=".35"/>`;
    case "picos": return `<path d="M44 104 L30 92 L42 84 L24 66 L46 64 L34 40 L60 46 L58 18 L80 34 L90 6 L104 30 L120 6 L128 34 L148 18 L146 46 L170 40 L156 64 L178 66 L158 84 L170 92 L156 104 C150 80 130 64 100 62 C70 64 50 80 44 104 Z" ${s}/>${brillo}`;
    case "fleco": return `<path d="M44 108 C40 54 68 32 100 32 C132 32 160 54 156 108 L150 108 L148 84 L52 84 L50 108 Z" ${s}/><path d="M52 84 Q100 96 148 84" stroke="${o}" stroke-width="2" fill="none"/>${brillo}`;
    case "heroe": return `<path d="M46 104 C40 52 70 28 104 30 C138 32 162 56 154 104 C150 84 144 72 132 66 C120 60 104 62 92 70 C80 60 62 66 56 80 C52 88 48 96 46 104 Z" ${s}/><path d="M92 70 C98 52 116 42 136 46" stroke="${o}" stroke-width="2.2" fill="none" stroke-linecap="round"/>${brillo}`;
    case "melena": return `<path d="M100 30 C64 30 40 56 44 106 L36 176 C54 150 54 120 58 102 C66 74 86 56 100 44 Z" ${s}/><path d="M100 30 C136 30 160 56 156 106 L164 176 C146 150 146 120 142 102 C134 74 114 56 100 44 Z" ${s}/>
      <path d="M100 32 V46 M60 120 Q56 146 48 166 M140 120 Q144 146 152 166" stroke="${o}" stroke-width="2.2" fill="none"/>${brillo}`;
    case "largo_villano": return `<path d="M46 100 C42 50 70 30 100 30 C130 30 158 50 154 100 C150 72 132 52 100 50 C68 52 50 72 46 100 Z" ${s}/><path d="M70 40 Q100 34 130 40 M62 50 Q100 42 138 50" stroke="${o}" stroke-width="1.8" fill="none"/>
      <path d="M48 96 C42 128 44 156 40 180 L56 180 C56 152 56 126 58 102 Z M152 96 C158 128 156 156 160 180 L144 180 C144 152 144 126 142 102 Z" ${s}/>${brillo}`;
    default: return `<path d="M46 106 C42 56 70 34 100 34 C132 34 158 56 154 106 L146 90 L140 76 L128 94 L120 70 L106 92 L96 66 L86 92 L74 72 L66 96 L58 80 L52 100 Z" ${s}/>${brillo}`;
  }
}

// ---------- CARA ----------
// Rasgos fuertes (disfraces de hombre): quijada más cuadrada
const CARA_FUERTE = "M46 100 C46 58 70 36 100 36 C130 36 154 58 154 100 C154 130 146 150 128 160 Q100 172 72 160 C54 150 46 130 46 100 Z";
const CARA_NORMAL = "M46 100 C46 58 70 36 100 36 C130 36 154 58 154 100 C154 136 132 164 100 166 C68 164 46 136 46 100 Z";
function ojo(cx, cy, iris, expr, lado, piel) {
  if (expr === "lengua" && lado > 0) {
    return `<path d="M${cx - 12} ${cy + 3} Q${cx} ${cy - 12} ${cx + 12} ${cy + 3}" stroke="${OSC}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  }
  if (expr === "loco") {
    return `<circle cx="${cx}" cy="${cy}" r="${lado < 0 ? 14 : 10}" fill="#fff" stroke="${OSC}" stroke-width="2"/><circle cx="${cx + lado * 3}" cy="${cy + 2}" r="${lado < 0 ? 3 : 4.5}" fill="${OSC}"/>`;
  }
  if (expr === "feliz" || (expr === "guino" && lado > 0)) {
    return `<path d="M${cx - 12} ${cy + 3} Q${cx} ${cy - 12} ${cx + 12} ${cy + 3}" stroke="${OSC}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  }
  const grito = expr === "grito" || expr === "sorprendido" || expr === "furia";
  const ri = grito ? 7 : 10.5, rj = grito ? 8 : 13, rp = grito ? 2.6 : 5;
  let s = `<ellipse cx="${cx}" cy="${cy}" rx="13" ry="15" fill="#fff"/>
    <ellipse cx="${cx}" cy="${cy + 1}" rx="${ri}" ry="${rj}" fill="${iris}"/>
    <ellipse cx="${cx}" cy="${cy + rj * 0.55}" rx="${ri * 0.7}" ry="${rj * 0.38}" fill="${aclarar(iris, 0.45)}" opacity=".75"/>
    <path d="M${cx - ri} ${cy + 1} A${ri} ${rj} 0 0 1 ${cx + ri} ${cy + 1} Z" fill="${oscurecer(iris, 0.55)}" opacity=".55"/>
    <ellipse cx="${cx}" cy="${cy + 2}" rx="${rp}" ry="${rp * 1.3}" fill="${OSC}"/>
    <circle cx="${cx - 4}" cy="${cy - 5}" r="${grito ? 2.4 : 3.8}" fill="#fff"/><circle cx="${cx + 4}" cy="${cy + 6}" r="1.7" fill="#fff" opacity=".9"/>`;
  if (expr === "enojado" || expr === "malvado" || expr === "furia") {
    const a = lado < 0 ? [cx - 17, cy - 15, cx + 16, cy - 3] : [cx - 16, cy - 3, cx + 17, cy - 15];
    s += `<path d="M${a[0]} ${a[1]} L${a[2]} ${a[3]} L${a[2]} ${cy - 24} L${a[0]} ${cy - 24} Z" fill="${piel}"/>
      <path d="M${a[0]} ${a[1]} L${a[2]} ${a[3]}" stroke="${OSC}" stroke-width="4.5" stroke-linecap="round"/>`;
  } else if (expr === "triste") {
    s += `<path d="M${cx - 15} ${cy - 12} Q${cx} ${cy - 18} ${cx + 15} ${cy - 12}" stroke="${OSC}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${cx + lado * 9} ${cy + 14} q-3 7 0 10 q3 -3 0 -10 Z" fill="#7ec8ff"/>`;
  } else if (expr === "aburrido") {
    s += `<rect x="${cx - 16}" y="${cy - 22}" width="32" height="20" fill="${piel}"/><path d="M${cx - 15} ${cy - 2} H${cx + 15}" stroke="${OSC}" stroke-width="4.5" stroke-linecap="round"/>`;
  } else {
    const fx = lado < 0 ? cx - 15 : cx + 15;
    s += `<path d="M${cx - 15} ${cy - 8} Q${cx} ${cy - 21} ${cx + 15} ${cy - 8}" stroke="${OSC}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="M${fx} ${cy - 8} L${fx + lado * 5} ${cy - 12}" stroke="${OSC}" stroke-width="3" stroke-linecap="round"/>`;
  }
  s += `<path d="M${cx - 7} ${cy + 15} Q${cx} ${cy + 17} ${cx + 7} ${cy + 15}" stroke="${OSC}" stroke-width="1.6" fill="none" opacity=".45"/>`;
  return s;
}
function cejas(expr, color) {
  const t = `stroke="${color}" stroke-width="3.5" stroke-linecap="round" fill="none"`;
  switch (expr) {
    case "enojado": return `<path d="M62 82 L88 92 M138 82 L112 92" ${t}/>`;
    case "grito": return `<path d="M64 88 L88 80 M136 88 L112 80" ${t}/>`;
    case "aburrido": return `<path d="M64 88 H88 M112 88 H136" ${t}/>`;
    case "sorprendido": return `<path d="M64 80 Q76 70 88 78 M112 78 Q124 70 136 80" ${t}/>`;
    case "malvado": return `<path d="M62 80 L88 92 M112 88 Q124 80 138 84" ${t}/>`;
    case "triste": return `<path d="M64 84 L88 78 M136 84 L112 78" ${t}/>`;
    case "furia": return `<path d="M60 80 L90 94 M140 80 L110 94" stroke="${color}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    case "loco": return `<path d="M62 84 Q76 74 88 82 M112 90 Q124 86 138 90" ${t}/>`;
    case "determinado": return `<path d="M62 84 L88 89 M112 89 L138 84" stroke="${color}" stroke-width="4.2" stroke-linecap="round" fill="none"/>`;
    default: return `<path d="M64 86 Q76 81 88 85 M112 85 Q124 81 136 86" ${t}/>`;
  }
}
function boca(expr) {
  const t = `stroke="${OSC}" stroke-width="2.6" stroke-linecap="round" fill="none"`;
  switch (expr) {
    case "gatito": return `<path d="M92 140 Q96 145 100 140 Q104 145 108 140" ${t}/>`;
    case "enojado": return `<path d="M92 145 Q100 139 108 145" ${t}/><path d="M95 142.5 L96.5 146 L98 142" fill="#fff" stroke="${OSC}" stroke-width="1"/>`;
    case "feliz": return `<path d="M88 138 Q100 138 112 138 Q110 152 100 153 Q90 152 88 138 Z" fill="#6a1f24" stroke="${OSC}" stroke-width="2.4" stroke-linejoin="round"/><path d="M93 148 Q100 144 107 148 Q100 153 93 148" fill="#ff7a80"/>`;
    case "grito": return `<ellipse cx="100" cy="146" rx="9" ry="10" fill="#6a1f24" stroke="${OSC}" stroke-width="2.4"/><path d="M93 151 Q100 146 107 151 Q100 156 93 151" fill="#ff7a80"/>`;
    case "aburrido": return `<path d="M94 143 H106" ${t}/>`;
    case "sorprendido": return `<ellipse cx="100" cy="146" rx="5.5" ry="7" fill="#6a1f24" stroke="${OSC}" stroke-width="2.2"/>`;
    case "malvado": return `<path d="M88 140 Q102 150 114 136" ${t}/><path d="M106 144 L107.5 148 L109 143" fill="#fff" stroke="${OSC}" stroke-width="1"/>`;
    case "lengua": return `<path d="M88 139 Q100 150 112 139" ${t}/><path d="M96 145 Q96 158 102 158 Q108 158 107 145 Z" fill="#ff7a80" stroke="${OSC}" stroke-width="2"/>`;
    case "triste": return `<path d="M90 148 Q100 138 110 148" ${t}/>`;
    case "loco": return `<path d="M84 136 Q100 160 118 134 Z" fill="#fff" stroke="${OSC}" stroke-width="2.4" stroke-linejoin="round"/><path d="M90 140 V147 M96 141 V151 M102 141 V151 M108 140 V148" stroke="${OSC}" stroke-width="1.4"/>`;
    case "furia": return `<path d="M86 140 H114 L112 152 H88 Z" fill="#fff" stroke="${OSC}" stroke-width="2.4" stroke-linejoin="round"/><path d="M86 146 H114 M93 140 V152 M100 140 V152 M107 140 V152" stroke="${OSC}" stroke-width="1.4"/>`;
    case "determinado": return `<path d="M90 143 Q102 148 113 137" ${t}/>`;
    case "guino": return `<path d="M90 141 Q100 148 110 139" ${t}/><path d="M104 143.5 L105.5 147 L107 142.5" fill="#fff" stroke="${OSC}" stroke-width="1"/>`;
    default: return `<path d="M95 142 Q100 145 105 142" ${t}/>`;
  }
}
function marca(p) {
  switch (p.marca) {
    case "pecas": return `<g fill="#a5643c" opacity=".7">${[[64, 126], [70, 132], [60, 134], [76, 128], [136, 126], [130, 132], [140, 134], [124, 128]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join("")}</g>`;
    case "rayo": return `<path d="M126 96 L118 112 L128 112 L120 130" stroke="#ffe600" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M126 96 L118 112 L128 112 L120 130" stroke="#7a5a00" stroke-width="1.2" fill="none"/>`;
    case "vidrio": return `<g stroke="#c0504a" stroke-width="1.8" stroke-linecap="round"><path d="M62 124 L70 118 M66 130 L74 126"/><path d="M130 100 L138 94 M134 106 L142 102 M128 136 L136 132"/></g>`;
    case "rayas": return `<path d="M68 130 L62 144 M76 132 L72 146 M132 130 L138 144 M124 132 L128 146" stroke="#231a1a" stroke-width="3.5" stroke-linecap="round"/>`;
    case "curita": return `<g transform="rotate(-22 128 132)"><rect x="114" y="127" width="28" height="10" rx="4" fill="#f3d2b0" stroke="#b98d66" stroke-width="1.6"/><rect x="123" y="127" width="10" height="10" fill="#e8bd94"/></g>`;
    case "energia": return `<path d="M100 60 L109 72 L100 84 L91 72 Z" fill="#ffd21f" stroke="#a07a00" stroke-width="2" stroke-linejoin="round"/><path d="M100 64 L104 72 L100 78" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/><circle cx="100" cy="72" r="15" fill="#ffd21f" opacity=".18"/>`;
    case "hollin": return `<g fill="#2a2222" opacity=".28"><ellipse cx="128" cy="132" rx="14" ry="7" transform="rotate(-18 128 132)"/><ellipse cx="70" cy="80" rx="12" ry="5" transform="rotate(12 70 80)"/><ellipse cx="66" cy="138" rx="7" ry="4"/></g><path d="M122 130 L134 126 M64 136 L72 134" stroke="#2a2222" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`;
    case "cicatriz": return `<path d="M60 84 L78 120" stroke="#b0504a" stroke-width="2.6" stroke-linecap="round"/><path d="M62 94 L70 90 M66 102 L74 98 M70 110 L78 106" stroke="#b0504a" stroke-width="1.8" stroke-linecap="round"/>`;
    default: return "";
  }
}
function pintura(p) {
  return p.marca === "pintura" ? `<g fill="${p.equipoColor}" opacity=".5"><ellipse cx="74" cy="114" rx="24" ry="16"/><ellipse cx="126" cy="114" rx="24" ry="16"/></g>` : "";
}

// ---------- MÁSCARAS ----------
function mascara(p) {
  const c = p.equipoColor;
  switch (p.mascara) {
    case "tactica": return `<path d="M54 124 L100 114 L146 124 L140 156 L100 174 L60 156 Z" fill="#211b20" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M100 116 V172" stroke="#454147" stroke-width="2.5"/><path d="M70 136 L90 132 M70 144 L90 140 M130 136 L110 132 M130 144 L110 140" stroke="#454147" stroke-width="2"/>
      <path d="M62 152 L84 162 M138 152 L116 162" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M54 124 L44 116 M146 124 L156 116" stroke="#211b20" stroke-width="4"/>`;
    case "gas": return `<path d="M52 118 L64 132 M148 118 L136 132" stroke="#1e1e23" stroke-width="5"/>
      <path d="M68 126 Q100 116 132 126 L136 150 Q100 178 64 150 Z" fill="#545055" stroke="#17171b" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="64" cy="152" r="15" fill="#2a2a31" stroke="#111" stroke-width="2.5"/><circle cx="64" cy="152" r="9" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M58 152 H70 M64 146 V158" stroke="#605a5e" stroke-width="2"/>
      <circle cx="136" cy="152" r="15" fill="#2a2a31" stroke="#111" stroke-width="2.5"/><circle cx="136" cy="152" r="9" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M130 152 H142 M136 146 V158" stroke="#605a5e" stroke-width="2"/>
      <circle cx="100" cy="156" r="9" fill="#2a2a31" stroke="#111" stroke-width="2"/><path d="M95 154 H105 M95 158 H105" stroke="#605a5e" stroke-width="1.6"/>`;
    case "blindada": return `<path d="M52 122 L100 112 L148 122 L152 146 L128 172 L72 172 L48 146 Z" fill="#91949a" stroke="#454147" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M78 126 L122 126 L118 162 L82 162 Z" fill="${c}" stroke="#454147" stroke-width="2.4" stroke-linejoin="round"/><path d="M84 134 H116" stroke="rgba(255,255,255,.35)" stroke-width="2.5"/>
      <rect x="34" y="134" width="16" height="24" rx="3" fill="#c98a4b" stroke="#594223" stroke-width="2"/><rect x="150" y="134" width="16" height="24" rx="3" fill="#c98a4b" stroke="#594223" stroke-width="2"/>
      <circle cx="62" cy="138" r="2.5" fill="#454147"/><circle cx="138" cy="138" r="2.5" fill="#454147"/><circle cx="68" cy="158" r="2.5" fill="#454147"/><circle cx="132" cy="158" r="2.5" fill="#454147"/>`;
    case "bandana": {
      let pts = "";
      [[70, 134], [86, 140], [100, 146], [114, 140], [130, 134], [78, 152], [100, 162], [122, 152]].forEach(([x, y]) => (pts += `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff" opacity=".85"/>`));
      return `<path d="M48 120 Q100 134 152 120 L146 150 Q100 188 54 150 Z" fill="${c}" stroke="${oscurecer(c, 0.5)}" stroke-width="2.5" stroke-linejoin="round"/>${pts}`;
    }
    default: return "";
  }
}

// ---------- LENTES ----------
function lentes(p, id) {
  switch (p.lentes) {
    case "seguridad": return `<path d="M46 100 Q100 92 154 100 L150 126 Q124 134 106 124 L100 118 L94 124 Q76 134 50 126 Z" fill="rgba(255,138,31,.5)" stroke="#b86316" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M56 104 Q76 100 92 102" stroke="rgba(255,255,255,.7)" stroke-width="2.5" stroke-linecap="round" fill="none"/><path d="M92 116 L100 108 L108 116" stroke="#b86316" stroke-width="3" fill="none" stroke-linejoin="round"/>`;
    case "visor": return `<defs><filter id="${id}gl" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>
      <path d="M44 98 L156 98 L150 126 L50 126 Z" fill="rgba(16,16,20,.88)" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M58 112 L142 112" stroke="${p.equipoColor}" stroke-width="5" stroke-linecap="round" filter="url(#${id}gl)"/><path d="M58 112 L142 112" stroke="${aclarar(p.equipoColor, 0.5)}" stroke-width="2" stroke-linecap="round"/>`;
    case "sol": return `<path d="M50 104 H150" stroke="#111" stroke-width="4"/><path d="M54 104 H96 L92 124 Q76 132 60 124 Z M104 104 H146 L140 124 Q124 132 108 124 Z" fill="#17171b" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><path d="M62 110 L74 108 M112 110 L124 108" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round"/>`;
    case "redondos": return `<circle cx="76" cy="114" r="17" fill="rgba(255,255,255,.12)" stroke="#d9a33a" stroke-width="3"/><circle cx="124" cy="114" r="17" fill="rgba(255,255,255,.12)" stroke="#d9a33a" stroke-width="3"/><path d="M93 112 Q100 106 107 112 M59 110 L46 104 M141 110 L154 104" stroke="#d9a33a" stroke-width="3" fill="none"/>`;
    case "parche": return `<path d="M46 86 L154 128" stroke="#111" stroke-width="3.5"/><ellipse cx="78" cy="114" rx="16" ry="14" fill="#17171b" stroke="#000" stroke-width="2"/>`;
    case "antifaz": return `<path fill-rule="evenodd" d="M44 104 Q70 92 100 104 Q130 92 156 104 L152 124 Q128 136 106 124 L100 120 L94 124 Q72 136 48 124 Z M62 114 a14 11 0 1 0 28 0 a14 11 0 1 0 -28 0 Z M110 114 a14 11 0 1 0 28 0 a14 11 0 1 0 -28 0 Z" fill="#17171b" stroke="#000" stroke-width="2"/><path d="M44 104 L30 98 M156 104 L170 98" stroke="#17171b" stroke-width="4" stroke-linecap="round"/>`;
    case "hud": return `<path d="M44 98 L156 98 L150 128 L50 128 Z" fill="rgba(255,70,50,.38)" stroke="#d9a33a" stroke-width="3" stroke-linejoin="round"/>
      <g stroke="#7ff0ff" stroke-width="1.6" fill="none"><circle cx="76" cy="113" r="8"/><path d="M76 101 V107 M76 119 V125 M64 113 H70 M82 113 H88"/><path d="M112 106 H142 M112 112 H134 M112 118 H138"/></g>`;
    case "goggles": return `<path d="M44 74 Q100 58 156 74" stroke="#2a2a31" stroke-width="7" fill="none"/>
      <circle cx="80" cy="66" r="15" fill="rgba(120,200,255,.55)" stroke="#2a2a31" stroke-width="5"/><circle cx="120" cy="66" r="15" fill="rgba(120,200,255,.55)" stroke="#2a2a31" stroke-width="5"/>
      <path d="M72 60 Q76 55 82 56 M112 60 Q116 55 122 56" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none"/>`;
    default: return "";
  }
}

// ---------- CASCOS / COSAS EN LA CABEZA ----------
function cascoAtras(p) {
  if (p.casco === "destino") return `<path d="M24 210 C14 120 30 30 100 18 C170 30 186 120 176 210 Z" fill="#2e6b3d" stroke="#223024" stroke-width="2.5"/>`;
  if (p.casco !== "capucha") return "";
  const c = oscurecer(p.ropaColor === "#eef0f4" ? "#c9ced6" : p.ropaColor, 0.85);
  return `<path d="M24 210 C14 120 30 30 100 18 C170 30 186 120 176 210 Z" fill="${c}" stroke="${oscurecer(c, 0.5)}" stroke-width="2.5"/>`;
}
function casco(p) {
  const c = p.equipoColor, d = oscurecer(c, 0.62), s = `stroke="${d}" stroke-width="2.5" stroke-linejoin="round"`;
  switch (p.casco) {
    case "careta": return `<path d="M38 106 C34 44 68 18 100 18 C132 18 166 44 162 106 L152 106 C150 70 130 52 100 52 C70 52 50 70 48 106 Z" fill="${c}" ${s}/>
      <path d="M70 28 Q100 18 130 28" stroke="rgba(255,255,255,.45)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M42 66 Q100 52 158 66 L156 150 Q100 186 44 150 Z" fill="rgba(190,225,255,.17)" stroke="rgba(255,255,255,.8)" stroke-width="2.5"/>
      <path d="M56 80 Q62 70 80 68" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".85"/><path d="M140 136 Q146 128 148 118" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".55"/>
      <circle cx="43" cy="98" r="6" fill="${d}"/><circle cx="157" cy="98" r="6" fill="${d}"/>`;
    case "obra": return `<path d="M42 78 C42 34 70 18 100 18 C130 18 158 34 158 78 Z" fill="${c}" ${s}/><path d="M100 20 V76 M84 24 V76 M116 24 V76" stroke="${d}" stroke-width="2" opacity=".55"/>
      <path d="M26 76 Q100 64 174 76 Q178 86 168 88 Q100 78 32 88 Q22 86 26 76 Z" fill="${c}" ${s}/>`;
    case "audifonos": return `<path d="M44 114 C36 32 164 32 156 114" stroke="#1e1e23" stroke-width="10" fill="none"/><path d="M48 104 C44 40 156 40 152 104" stroke="${c}" stroke-width="3" fill="none"/>
      <rect x="32" y="94" width="22" height="40" rx="10" fill="${c}" stroke="#1e1e23" stroke-width="3"/><rect x="146" y="94" width="22" height="40" rx="10" fill="${c}" stroke="#1e1e23" stroke-width="3"/>
      <path d="M44 128 Q50 152 78 152" stroke="#1e1e23" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="80" cy="152" rx="6" ry="5" fill="#1e1e23"/>`;
    case "gorra": return `<path d="M46 74 C46 34 72 22 100 22 C128 22 154 34 154 74 Z" fill="${c}" ${s}/><path d="M100 22 V72" stroke="${d}" stroke-width="2"/><circle cx="100" cy="23" r="3.5" fill="${d}"/>
      <path d="M44 72 Q100 60 156 72 L162 84 Q100 72 38 84 Z" fill="${d}" stroke="${oscurecer(c, 0.45)}" stroke-width="2.5" stroke-linejoin="round"/>`;
    case "gorraatras": return `<path d="M46 74 C46 34 72 22 100 22 C128 22 154 34 154 74 Z" fill="${c}" ${s}/><path d="M100 22 V72" stroke="${d}" stroke-width="2"/><circle cx="100" cy="23" r="3.5" fill="${d}"/><path d="M84 70 Q100 62 116 70 L114 78 Q100 72 86 78 Z" fill="${d}"/><path d="M146 66 Q172 62 180 80 L150 82 Z" fill="${d}" stroke="${oscurecer(c, 0.45)}" stroke-width="2.5" stroke-linejoin="round"/>`;
    case "gorro": return `<path d="M44 82 C44 32 72 20 100 20 C128 20 156 32 156 82 Z" fill="${c}" ${s}/><path d="M60 40 V80 M76 30 V80 M92 24 V80 M108 24 V80 M124 30 V80 M140 40 V80" stroke="${d}" stroke-width="2" opacity=".5"/><rect x="40" y="70" width="120" height="20" rx="8" fill="${d}" stroke="${oscurecer(c, 0.45)}" stroke-width="2.5"/><circle cx="100" cy="14" r="12" fill="${aclarar(c, 0.35)}" stroke="${d}" stroke-width="2.5"/>`;
    case "vaquero": return `<path d="M14 76 Q100 100 186 76 Q180 92 150 94 Q100 104 50 94 Q20 92 14 76 Z" fill="${c}" ${s}/><path d="M56 82 Q52 30 76 24 Q100 34 124 24 Q148 30 144 82 Q100 92 56 82 Z" fill="${c}" ${s}/><path d="M58 70 Q100 80 142 70 L142 80 Q100 90 58 80 Z" fill="${d}"/>`;
    case "corona": return `<path d="M54 74 L50 30 L72 50 L86 22 L100 46 L114 22 L128 50 L150 30 L146 74 Z" fill="#ffe600" stroke="#9c752a" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="62" r="6" fill="#ff2e3a"/><circle cx="72" cy="64" r="4" fill="#3d7bff"/><circle cx="128" cy="64" r="4" fill="#3ddc84"/>`;
    case "cuernos": return `<path d="M58 62 Q40 40 50 14 Q60 34 76 46 Z M142 62 Q160 40 150 14 Q140 34 124 46 Z" fill="${c === "#ffe600" ? "#ff2e3a" : c}" stroke="${oscurecer(c === "#ffe600" ? "#ff2e3a" : c, 0.5)}" stroke-width="2.5" stroke-linejoin="round"/>`;
    case "banda": return `<path d="M46 76 Q100 62 154 76 L154 92 Q100 78 46 92 Z" fill="${c}" ${s}/><path d="M152 82 Q172 84 182 104 M152 88 Q166 100 166 122" stroke="${c}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    case "orejas": return `<path d="M50 60 Q100 30 150 60" stroke="#1e1e23" stroke-width="5" fill="none"/>
      <path d="M50 58 L58 14 L86 40 Z" fill="${c}" ${s}/><path d="M58 48 L62 26 L76 40 Z" fill="#ff9bbf"/><path d="M150 58 L142 14 L114 40 Z" fill="${c}" ${s}/><path d="M142 48 L138 26 L124 40 Z" fill="#ff9bbf"/>`;
    case "capucha": {
      const k = oscurecer(p.ropaColor === "#eef0f4" ? "#c9ced6" : p.ropaColor, 0.85);
      return `<path d="M36 150 C30 70 60 36 100 34 C140 36 170 70 164 150 L176 158 C184 70 146 22 100 22 C54 22 16 70 24 158 Z" fill="${k}" stroke="${oscurecer(k, 0.5)}" stroke-width="2.5"/>`;
    }
    case "armadura": return `<path d="M40 110 C36 46 68 20 100 20 C132 20 164 46 160 110 L158 148 Q100 184 42 148 Z" fill="#b8212a" stroke="#66131f" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M58 70 Q100 58 142 70 L146 126 Q130 158 100 162 Q70 158 54 126 Z" fill="#d9a33a" stroke="#655710" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M64 106 L92 110 L90 118 L66 116 Z M136 106 L108 110 L110 118 L134 116 Z" fill="#f6f7f9" stroke="#5ad7ff" stroke-width="2" stroke-linejoin="round"/>
      <path d="M84 144 H116" stroke="#655710" stroke-width="2.5" stroke-linecap="round"/><path d="M100 62 V92" stroke="#655710" stroke-width="1.6" opacity=".7"/><path d="M66 32 Q100 20 134 32" stroke="rgba(255,255,255,.4)" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case "centinela": return `<path fill-rule="evenodd" d="M38 152 C28 50 66 20 100 20 C134 20 172 50 162 152 L146 156 C150 124 148 104 142 96 Q100 86 58 96 C52 104 50 124 54 156 Z" fill="#2c59b8" stroke="#16224f" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M44 96 L22 82 L32 98 L18 102 L36 108 L26 116 L46 114 Z M156 96 L178 82 L168 98 L182 102 L164 108 L174 116 L154 114 Z" fill="#f6f7f9" stroke="#91949a" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M100 40 L103.5 49 L113 49 L105.5 54.5 L108.5 64 L100 58 L91.5 64 L94.5 54.5 L87 49 L96.5 49 Z" fill="#fff"/><path d="M66 34 Q100 22 134 34" stroke="rgba(255,255,255,.35)" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case "tejedor": {
      let w = "";
      const ang = [-150, -120, -90, -60, -30, 0, 30, 150, 180].map((d) => (d * Math.PI) / 180);
      ang.forEach((a) => (w += `<path d="M100 104 L${100 + Math.cos(a) * 70} ${104 + Math.sin(a) * 76}"/>`));
      [20, 40, 60].forEach((r) => (w += `<path d="M${100 - r} ${104 + r * 0.25} Q100 ${104 - r * 1.2} ${100 + r} ${104 + r * 0.25}"/>`));
      return `<path d="M42 104 C40 46 70 24 100 24 C130 24 160 46 158 104 C158 142 134 170 100 170 C66 170 42 142 42 104 Z" fill="#b8212a" stroke="#66131f" stroke-width="2.5"/>
        <g stroke="#41161e" stroke-width="1.3" fill="none" opacity=".85">${w}</g>
        <path d="M58 102 Q70 88 92 104 Q88 126 70 124 Q56 118 58 102 Z M142 102 Q130 88 108 104 Q112 126 130 124 Q144 118 142 102 Z" fill="#f6f7f9" stroke="#111" stroke-width="4" stroke-linejoin="round"/>`;
    }
    case "destino": return `<path d="M36 150 C30 70 60 34 100 32 C140 34 170 70 164 150 L176 158 C184 70 146 20 100 20 C54 20 16 70 24 158 Z" fill="#2e6b3d" stroke="#223024" stroke-width="2.5"/>
      <path d="M50 66 Q100 54 150 66 L150 128 Q130 164 100 166 Q70 164 50 128 Z" fill="#9aa1ab" stroke="#454147" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M62 104 H90 V116 H62 Z M110 104 H138 V116 H110 Z" fill="#17171b"/><path d="M100 72 V100" stroke="#605a5e" stroke-width="2"/>
      <path d="M84 136 V156 M92 138 V160 M100 138 V162 M108 138 V160 M116 136 V156" stroke="#454147" stroke-width="2.4" stroke-linecap="round"/><path d="M62 78 Q100 68 138 78" stroke="rgba(255,255,255,.4)" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case "alado": return `<path d="M48 80 C48 38 74 22 100 22 C126 22 152 38 152 80 Z" fill="#c7cbd1" stroke="#605a5e" stroke-width="2.5"/><path d="M44 78 Q100 66 156 78 L156 90 Q100 78 44 90 Z" fill="#91949a" stroke="#454147" stroke-width="2.5"/>
      <path d="M50 72 Q22 60 12 26 Q30 42 38 40 Q26 28 28 12 Q44 34 56 56 Z M150 72 Q178 60 188 26 Q170 42 162 40 Q174 28 172 12 Q156 34 144 56 Z" fill="#f6f7f9" stroke="#91949a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M70 34 Q100 24 130 34" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`;
    case "cuernos_caos": return `<path d="M60 78 Q38 44 46 0 Q58 26 66 38 Q74 52 80 70 Z M140 78 Q162 44 154 0 Q142 26 134 38 Q126 52 120 70 Z" fill="#d9a33a" stroke="#655710" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M46 80 Q100 60 154 80 L152 96 Q100 80 48 96 Z" fill="#d9a33a" stroke="#655710" stroke-width="2.5" stroke-linejoin="round"/><path d="M48 92 L42 134 L54 128 L56 96 Z M152 92 L158 134 L146 128 L144 96 Z" fill="#d9a33a" stroke="#655710" stroke-width="2" stroke-linejoin="round"/>
      <path d="M52 18 Q58 34 70 52" stroke="#fff3c4" stroke-width="2" fill="none" opacity=".7"/><path d="M148 18 Q142 34 130 52" stroke="#fff3c4" stroke-width="2" fill="none" opacity=".7"/>`;
    default: return "";
  }
}

// Cascos que tapan toda la cara: no se dibujan boca ni máscara encima
const CARA_TAPADA = ["armadura", "tejedor", "destino"];
let uid = 0;
/** Devuelve el SVG del personaje (cuadrado; el contenedor decide si es círculo). */
// style="stroke:none": sin esto, el estilo general de íconos (stroke: currentColor) le pintaba
// orillas a los ojos y a la piel (cuadros como lentes y ojos que cambiaban con el modo claro/oscuro).
export function personajeSVG(pIn, { fondo: conFondo = true } = {}) {
  const p = { ...PERSONAJE_BASE, ...(pIn || {}) };
  p.ropaColor = aPaleta(p.ropaColor); p.equipoColor = aPaleta(p.equipoColor);
  const piel = PIELES[p.piel] ?? PIELES[1];
  const id = "pj" + ++uid;
  const pielO = oscurecer(piel, 0.6);
  const fuerte = p.rasgos === "fuerte", CARA = fuerte ? CARA_FUERTE : CARA_NORMAL;
  // Ojos un poco más rasgados y cejas gruesas y rectas
  const ojoF = (cx, lado) => { const o = ojo(cx, 114, p.ojos, p.expresion, lado, piel); return fuerte ? `<g transform="translate(0 114) scale(1 .8) translate(0 -114)">${o.replace(/<path d="M\S+ \S+ L\S+ \S+" stroke="[^"]+" stroke-width="3" stroke-linecap="round"\/>/, "")}</g>` : o; };
  const cejasP = () => { const c = cejas(p.expresion, oscurecer(p.peloColor, 0.6)); return fuerte ? c.replace(/stroke-width="[\d.]+"/g, 'stroke-width="6.5"').replace(/<path d="/, '<path transform="translate(0 4)" d="') : c; };
  return `<svg class="pj" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid slice" style="stroke:none">
    ${conFondo ? fondo(p, id) + `<defs><radialGradient id="${id}vi" cx=".5" cy=".42" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs><rect width="200" height="200" fill="url(#${id}vi)"/>` : ""}
    <defs><clipPath id="${id}cu"><path d="M4 240 C8 182 52 166 100 166 C148 166 192 182 196 240 Z"/></clipPath>
      <linearGradient id="${id}lz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${TINTA}" stop-opacity=".1"/></linearGradient>
      <radialGradient id="${id}vol" cx="70" cy="34" r="190" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="${TINTA}" stop-opacity=".06"/><stop offset="1" stop-color="${TINTA}" stop-opacity=".3"/></radialGradient>
      <radialGradient id="${id}vrp" cx="64" cy="176" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${TINTA}" stop-opacity=".2"/></radialGradient>
      <filter id="${id}st" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="d"/><feFlood flood-color="${TINTA}" flood-opacity=".9"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g transform="translate(18 22) scale(.82)" filter="url(#${id}st)">
    ${arma(p.arma)}
    ${volumen(cascoAtras(p), id, 0.12)}
    ${volumen(peloAtras(p), id, 0.16)}
    <path d="M86 148 L114 148 L116 176 L84 176 Z" fill="${oscurecer(piel, 0.86)}"/>
    <g transform="translate(0 168) scale(1 1.2) translate(0 -168)">${volumen(ropa(p), id, 0, "vrp")}
      <g clip-path="url(#${id}cu)"><rect x="0" y="160" width="200" height="60" fill="url(#${id}lz)"/><ellipse cx="100" cy="170" rx="44" ry="11" fill="${TINTA}" opacity=".22"/></g></g>
    <ellipse cx="47" cy="114" rx="7" ry="10" fill="${piel}" stroke="${pielO}" stroke-width="2"/><ellipse cx="153" cy="114" rx="7" ry="10" fill="${piel}" stroke="${pielO}" stroke-width="2"/>
    <path d="${CARA}" fill="${piel}" stroke="${pielO}" stroke-width="2.5"/>
    <clipPath id="${id}ca"><path d="${CARA}"/></clipPath><g clip-path="url(#${id}ca)"><radialGradient id="${id}sc" cx="160" cy="150" r="80" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${TINTA}" stop-opacity=".2"/><stop offset="1" stop-color="${TINTA}" stop-opacity="0"/></radialGradient><rect x="40" y="30" width="120" height="140" fill="url(#${id}sc)"/><ellipse cx="74" cy="76" rx="16" ry="9" fill="#fff" opacity=".22" transform="rotate(-25 74 76)"/></g>
    ${fuerte ? "" : `<ellipse cx="68" cy="134" rx="9" ry="5" fill="#ff7a8a" opacity=".3"/><ellipse cx="132" cy="134" rx="9" ry="5" fill="#ff7a8a" opacity=".3"/>`}
    ${pintura(p)}
    ${ojoF(76, -1)}${ojoF(124, 1)}
    ${p.mascara === "ninguna" && !CARA_TAPADA.includes(p.casco) ? `<path d="M99 128 L101 130" stroke="${pielO}" stroke-width="2" stroke-linecap="round"/>` + boca(p.expresion) : ""}
    ${marca(p)}
    ${CARA_TAPADA.includes(p.casco) ? "" : volumen(mascara(p), id)}
    ${volumen(peloFrente(p), id)}
    ${p.casco === "careta" ? "" : cejasP()}
    ${lentes(p, id)}
    ${p.casco === "careta" ? casco(p) : volumen(casco(p), id)}
    ${p.casco === "careta" ? cejasP() : ""}
    </g>
  </svg>`.replace(/<g transform="translate\(18 22\)[\s\S]*<\/g>/, (m) => unificarOrillas(m));
}

// ---------- Cosas que se desbloquean (v2.0.15) ----------
// nivel = índice de NIVELES en app-krsh.js (2 = Nivel 3 · Destructor, 3 = Nivel 4 · Demoledor, 4 = Nivel 5 · Huracán, 5 = Nivel 6 · Apocalipsis)
// Se desbloquean gratis al llegar a ese nivel, o se compran con monedas.
// IMPORTANTE: los precios también están en supabase-amigos.sql (comprar_articulo). Si cambias uno, cambia los dos.
const T1 = { nivel: 2, monedas: 40 }, T2 = { nivel: 3, monedas: 80 }, T3 = { nivel: 4, monedas: 150 }, T4 = { nivel: 5, monedas: 250 };
export const TIENDA = {
  "pelo:fleco": T1, "pelo:picos": T1, "pelo:calvo": T1, "pelo:afro": T2, "pelo:chongo": T2, "pelo:trenzas": T2, "pelo:mohicano": T3,
  "expresion:sorprendido": T1, "expresion:triste": T1, "expresion:lengua": T1, "expresion:malvado": T2, "expresion:loco": T2, "expresion:furia": T3,
  "casco:gorro": T1, "casco:gorraatras": T1, "casco:vaquero": T2, "casco:cuernos": T3, "casco:corona": T4,
  "lentes:redondos": T1, "lentes:sol": T2, "lentes:parche": T3,
  "marca:pecas": T1, "marca:rayo": T2, "marca:vidrio": T2,
  "ropa:jersey": T1, "ropa:chaleco": T1, "ropa:hawaiana": T2, "ropa:bata": T2, "ropa:cuero": T2, "ropa:traje": T3,
  "arma:batemetal": T2, "arma:martillo": T2, "arma:pala": T2, "arma:hacha": T3, "arma:guitarra": T3, "arma:extintor": T3,
};
export const nombreArticulo = (clave) => {
  const [k, v] = clave.split(":");
  return CATEGORIAS.find((c) => c[0] === k)?.[2]?.find((o) => o[0] === v)?.[1] || v;
};
