// =====================================================
//  KRSH · Fecha de nacimiento
//  Lo usan la app (crear cuenta, Mis datos, reservar) y la página.
//  KRSH es para mayores de 18. De 15 a 17 años, su mamá, papá o tutor
//  viene EN PERSONA a firmar la carta responsiva en recepción.
//  Menores de 15 no pueden reservar.
// =====================================================

const MESES_NAC = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Años cumplidos
export function edadDe(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  const hoy = new Date();
  let e = hoy.getFullYear() - a;
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) e--;
  return e;
}
export const EDAD_MINIMA = 15;   // Hanul, 30/11/2026: menores de 15 no pueden entrar
export const esMenor = (iso) => { const e = edadDe(iso); return e != null && e < 18; };
export const muyChico = (iso) => { const e = edadDe(iso); return e != null && e < EDAD_MINIMA; };

// Día / Mes / Año en tres listas (más fácil que la rueda del iPhone para fechas de hace años)
export function campoNacimiento(valor = "", nombre = "nacimiento") {
  const [a, m, d] = /^\d{4}-\d{2}-\d{2}/.test(valor || "") ? valor.slice(0, 10).split("-").map(Number) : [0, 0, 0];
  const anioHoy = new Date().getFullYear();
  const op = (v, t, sel) => `<option value="${v}" ${sel ? "selected" : ""}>${t}</option>`;
  return `<span class="nac" data-nac>
      <select data-nac-d aria-label="Día" required>${op("", "Día", !d)}${Array.from({ length: 31 }, (_, i) => op(i + 1, i + 1, d === i + 1)).join("")}</select>
      <select data-nac-m aria-label="Mes" required>${op("", "Mes", !m)}${MESES_NAC.map((t, i) => op(i + 1, t, m === i + 1)).join("")}</select>
      <select data-nac-a aria-label="Año" required>${op("", "Año", !a)}${Array.from({ length: 96 }, (_, i) => anioHoy - 5 - i).map((y) => op(y, y, a === y)).join("")}</select>
      <input type="hidden" name="${nombre}" value="${esc(valor ? valor.slice(0, 10) : "")}">
    </span>`;
}
// Conecta las tres listas: guarda la fecha en el campo escondido y avisa cuando cambia
export function montarNacimiento(raiz, alCambiar) {
  const caja = raiz.matches?.("[data-nac]") ? raiz : raiz.querySelector("[data-nac]");
  if (!caja) return null;
  const d = caja.querySelector("[data-nac-d]"), m = caja.querySelector("[data-nac-m]"), a = caja.querySelector("[data-nac-a]");
  const oculto = caja.querySelector('input[type="hidden"]');
  const leer = () => {
    if (!d.value || !m.value || !a.value) return "";
    const dias = new Date(Number(a.value), Number(m.value), 0).getDate();
    if (Number(d.value) > dias) d.value = String(dias);
    return `${a.value}-${String(m.value).padStart(2, "0")}-${String(d.value).padStart(2, "0")}`;
  };
  const cambio = () => { oculto.value = leer(); caja.classList.toggle("lleno", !!oculto.value); alCambiar?.(oculto.value); };
  [d, m, a].forEach((s) => s.addEventListener("change", cambio));
  caja.classList.toggle("lleno", !!oculto.value);
  return { valor: () => oculto.value, revisar: cambio };
}
