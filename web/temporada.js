// =====================================================
//  KRSH · Temporada Héroes (diciembre 2026)
//  Lo que se gana cada día, los retos de cada semana y los disfraces.
//  IMPORTANTE: los premios y retos también están en supabase-temporada.sql.
//  Si cambias uno aquí, cámbialo allá también.
// =====================================================

export const TEMPORADA = { id: "heroes-2026", nombre: "Temporada Héroes", inicio: "2026-12-01", fin: "2026-12-31", dias: 30 };

// Premio de cada día (del 1 al 30). Uno por día que entras.
export const PASE = [
  { tipo: "item", k: "lentes:antifaz" }, { tipo: "item", k: "fondo:ciudad" }, { tipo: "item", k: "pelo:heroe" }, { tipo: "cofre" },
  { tipo: "item", k: "marca:energia" }, { tipo: "item", k: "arma:arco" }, { tipo: "monedas", n: 20 },
  { tipo: "item", k: "fondo:telarana" }, { tipo: "item", k: "expresion:determinado" }, { tipo: "item", k: "lentes:hud" }, { tipo: "cofre" },
  { tipo: "item", k: "pelo:melena" }, { tipo: "item", k: "fondo:tormenta" }, { tipo: "monedas", n: 20 },
  { tipo: "item", k: "casco:alado" }, { tipo: "item", k: "arma:martillo_trueno" }, { tipo: "item", k: "ropa:capa" }, { tipo: "cofre" },
  { tipo: "item", k: "marca:hollin" }, { tipo: "item", k: "fondo:cosmos" }, { tipo: "monedas", n: 30 },
  { tipo: "item", k: "pelo:largo_villano" }, { tipo: "item", k: "arma:cetro" }, { tipo: "item", k: "fondo:portal" }, { tipo: "cofre" },
  { tipo: "item", k: "casco:cuernos_caos" }, { tipo: "item", k: "fondo:multiverso" }, { tipo: "monedas", n: 30 },
  { tipo: "item", k: "fondo:laboratorio" }, { tipo: "item", k: "ropa:caos", grande: true },
];

const B = { piel: 1, pelo: "corto", peloColor: "#5b3a29", ojos: "#6b3f22", expresion: "serio", marca: "ninguna", mascara: "ninguna", casco: "ninguno", lentes: "ninguno", equipoColor: "#ffe600", ropa: "playera", ropaColor: "#2a2a30", arma: "ninguna", fondo: "degradado", fondoColor: "#2a2a30" };

// Disfraces completos. "items" = lo que se desbloquea; "p" = cómo se ve puesto.
export const DISFRACES = {
  armadura: { nombre: "Armadura KRSH", desc: "Armadura roja y dorada con reactor en el pecho.", origen: "semana", semana: 1,
    items: ["casco:armadura", "ropa:armadura"], p: { ...B, rasgos: "fuerte", casco: "armadura", ropa: "armadura", fondo: "rayos", fondoColor: "#ff2e3a" } },
  centinela: { nombre: "Centinela Estelar", desc: "Casco con alas, traje con estrella y escudo.", origen: "semana", semana: 2,
    items: ["casco:centinela", "ropa:estelar", "arma:escudo"], p: { ...B, rasgos: "fuerte", pelo: "corto", peloColor: "#e8c25a", ojos: "#3a8fd6", casco: "centinela", ropa: "estelar", arma: "escudo", fondo: "degradado", fondoColor: "#3d7bff" } },
  tejedor: { nombre: "Tejedor", desc: "Máscara completa con telaraña y ojos grandes.", origen: "semana", semana: 3,
    items: ["casco:tejedor", "ropa:tejedor"], p: { ...B, rasgos: "fuerte", pelo: "rapado", casco: "tejedor", ropa: "tejedor", fondo: "rayas", fondoColor: "#3d7bff" } },
  destino: { nombre: "El Destino", desc: "Máscara de metal y capucha verde. El villano del mes.", origen: "semana", semana: 4,
    items: ["casco:destino", "ropa:destino"], p: { ...B, rasgos: "fuerte", casco: "destino", ropa: "destino", fondo: "fuego", fondoColor: "#2a2a30" } },
  furia: { nombre: "Furia Verde", desc: "Piel verde y la camisa hecha pedazos.", origen: "cofre",
    items: ["piel:6", "ropa:rota"], p: { ...B, rasgos: "fuerte", piel: 6, pelo: "despeinado", peloColor: "#1f1b1e", ojos: "#3a8fd6", expresion: "serio", ropa: "rota", fondo: "grietas", fondoColor: "#8a5ad6" } },
  cosmica: { nombre: "Cósmica", desc: "Traje azul y rojo con estrella dorada.", origen: "cofre",
    items: ["ropa:cosmica"], p: { ...B, pelo: "bob", peloColor: "#e8c25a", ojos: "#3a8fd6", ropa: "cosmica", fondo: "degradado", fondoColor: "#7a3dff" } },
  sigilo: { nombre: "Sigilo", desc: "Traje negro de espía con cinturón rojo.", origen: "cofre",
    items: ["ropa:sigilo"], p: { ...B, piel: 0, pelo: "largo", peloColor: "#c23a3a", ojos: "#3fae7a", expresion: "serio", ropa: "sigilo", fondo: "liso", fondoColor: "#2a2a30" } },
  hechicero: { nombre: "Hechicero", desc: "Túnica azul, capa roja y amuleto.", origen: "cofre",
    items: ["ropa:hechicero"], p: { ...B, rasgos: "fuerte", ojos: "#3a8fd6", pelo: "corto", peloColor: "#1f1b1e", marca: "ninguna", ropa: "hechicero", fondo: "degradado", fondoColor: "#ff8a1f" } },
  trueno: { nombre: "Dios del Trueno", desc: "Se arma con los premios de los días 12 a 17.", origen: "pase",
    items: ["pelo:melena", "fondo:tormenta", "casco:alado", "arma:martillo_trueno", "ropa:capa"], p: { ...B, rasgos: "fuerte", pelo: "melena", peloColor: "#e8c25a", ojos: "#3a8fd6", casco: "alado", ropa: "capa", arma: "martillo_trueno", fondo: "tormenta", fondoColor: "#3d7bff" } },
  caos: { nombre: "Dios del Caos", desc: "Se arma con los premios de los días 22 a 30.", origen: "pase",
    items: ["pelo:largo_villano", "arma:cetro", "fondo:portal", "casco:cuernos_caos", "ropa:caos"], p: { ...B, rasgos: "fuerte", piel: 0, pelo: "largo_villano", peloColor: "#1f1b1e", ojos: "#3a8fd6", expresion: "serio", casco: "cuernos_caos", ropa: "caos", arma: "cetro", fondo: "portal", fondoColor: "#3ddc84" } },
};
export const DISFRAZ_SEMANA = ["armadura", "centinela", "tejedor", "destino"];
export const COFRE = ["furia", "cosmica", "sigilo", "hechicero"];

// Retos de cada semana. Cada uno da 20 monedas; los 3 juntos te dan el disfraz de esa semana.
export const SEMANAS = [
  { n: 1, inicio: "2026-12-01", retos: [["s1_dias", "Reclama 3 premios diarios", "calendario"], ["s1_amigo", "Agrega a 1 amigo en KRSH", "persona-mas"], ["s1_reserva", "Haz una reserva", "boleto"]] },
  { n: 2, inicio: "2026-12-08", retos: [["s2_dias", "Reclama 7 premios diarios", "calendario"], ["s2_cofre", "Abre un cofre raro", "caja"], ["s2_visita", "Ven a KRSH a romper", "martillo"]] },
  { n: 3, inicio: "2026-12-15", retos: [["s3_dias", "Reclama 12 premios diarios", "calendario"], ["s3_tienda", "Compra algo para tu personaje con monedas", "moneda"], ["s3_equipo", "Ven a KRSH con al menos 1 amigo", "personas"]] },
  { n: 4, inicio: "2026-12-22", retos: [["s4_dias", "Reclama 20 premios diarios", "calendario"], ["s4_amigos", "Ten 3 amigos en KRSH", "personas"], ["s4_navidad", "Ven a KRSH entre el 20 y el 31 de diciembre", "estrella"]] },
];
export const MONEDAS_RETO = 20;

// Cada cosa de la temporada → de dónde sale (para el candado del editor)
export const ITEMS_TEMPORADA = {};
PASE.forEach((d, i) => { if (d.k) ITEMS_TEMPORADA[d.k] = { como: "dia", dia: i + 1 }; });
Object.entries(DISFRACES).forEach(([id, d]) => { if (d.origen !== "pase") d.items.forEach((k) => (ITEMS_TEMPORADA[k] = { como: d.origen, disfraz: id, semana: d.semana })); });

export function comoSeGana(k) {
  const o = ITEMS_TEMPORADA[k];
  if (!o) return "";
  if (o.como === "dia") return `Premio del día ${o.dia} de la Temporada Héroes.`;
  if (o.como === "semana") return `Disfraz de la semana ${o.semana}: completa los 3 retos de esa semana.`;
  return "Sale en un cofre raro de la Temporada Héroes.";
}

// Logros de temporada (se calculan con lo que ganaste en la temporada)
// [id, ícono, nombre, descripción, función(estado) → avance, meta]
export const LOGROS_TEMPORADA = [
  ["t_dia1", "calendario", "Primer día", "Reclama tu primer premio diario", (s) => s.dias, 1],
  ["t_dia7", "fuego", "Una semana entera", "Reclama 7 premios diarios", (s) => s.dias, 7],
  ["t_dia15", "rayo", "Medio camino", "Reclama 15 premios diarios", (s) => s.dias, 15],
  ["t_dia30", "corona", "30 de 30", "Reclama los 30 premios de la temporada", (s) => s.dias, 30],
  ["t_reto1", "check", "Primer reto", "Completa tu primer reto semanal", (s) => s.retos, 1],
  ["t_retos", "trofeo", "Sin pendientes", "Completa los 12 retos de la temporada", (s) => s.retos, 12],
  ["t_cofre1", "caja", "Cofre raro", "Abre tu primer cofre raro", (s) => s.cofres, 1],
  ["t_cofre4", "estrella", "Coleccionista", "Abre los 4 cofres raros", (s) => s.cofres, 4],
  ["t_traje1", "escudo", "Primer disfraz", "Gana el disfraz de una semana", (s) => s.semanas, 1],
  ["t_traje4", "medalla", "Los 4 de diciembre", "Gana los 4 disfraces semanales", (s) => s.semanas, 4],
  ["t_todos", "corona", "Equipo completo", "Ten los 10 disfraces de la temporada", (s) => s.disfraces, 10],
];
