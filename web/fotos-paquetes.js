// =====================================================
//  KRSH · Fotos de los paquetes (página y app)
//  Para cambiar una foto: reemplaza el archivo en img/paq/
//  con el mismo nombre.
// =====================================================
const FOTOS = [
  [/blackout/i, "img/paq/blackout.jpg"],
  [/birthday|cumple/i, "img/paq/birthday.jpg"],
  [/squad/i, "img/paq/squad.jpg"],
  [/vip/i, "img/paq/vip.jpg"],
  [/date\s*night/i, "img/paq/date-night.jpg"],
  [/full\s*destruction/i, "img/paq/full.jpg"],
  [/total\s*chaos/i, "img/paq/chaos.jpg"],
  [/double\s*damage/i, "img/paq/double.jpg"],
  [/first\s*break/i, "img/paq/first-break.jpg"],
];
export const fotoPaquete = (p) => FOTOS.find(([re]) => re.test(`${p?.nombre || ""} ${p?.grupo || ""}`))?.[1] || p?.imagen || "";
export const conFotos = (lista) => (lista || []).map((p) => ({ ...p, imagen: fotoPaquete(p) }));
