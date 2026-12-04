// =====================================================
//  KRSH · Idioma (Español / English / el del celular)
//  La app y la página se escriben en español. Si la persona elige inglés
//  (o su celular está en inglés y eligió "Automático"), este archivo cambia
//  cada texto de la pantalla por su traducción, que vive en i18n-en.js.
//  Para corregir una traducción: busca el texto en español en i18n-en.js.
// =====================================================
import { EN, REGLAS } from "./i18n-en.js";

const CLAVE = "krsh-idioma";
export const idiomaGuardado = () => { try { return localStorage.getItem(CLAVE) || "auto"; } catch { return "auto"; } };
const delCelular = () => (navigator.languages?.[0] || navigator.language || "es").toLowerCase().startsWith("es") ? "es" : "en";
export const idiomaActual = () => { const g = idiomaGuardado(); return g === "es" || g === "en" ? g : delCelular(); };
export const locale = () => (idiomaActual() === "en" ? "en-US" : "es-MX");
export const enIngles = () => idiomaActual() === "en";

// ---------- Traducir un texto ----------
const SIN_ESPACIOS = (t) => t.replace(/\s+/g, " ").trim();
export function t(s) {
  if (!enIngles() || s == null) return s;
  const txt = String(s);
  const m = txt.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const nucleo = SIN_ESPACIOS(m[2]);
  if (!nucleo || !/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ¿¡]/.test(nucleo)) return txt;
  let r = EN[nucleo];
  if (r === undefined) {
    for (const [re, f] of REGLAS) {
      const x = nucleo.match(re);
      if (!x) continue;
      const v = typeof f === "function" ? f(...x) : nucleo.replace(re, f);
      if (v !== undefined) { r = v; break; }
    }
  }
  // Textos con partes separadas por " · ": se traduce cada parte
  if (r === undefined && nucleo.includes(" · ")) {
    const partes = nucleo.split(" · ").map((p) => t(p));
    if (partes.join(" · ") !== nucleo) r = partes.join(" · ");
  }
  if (r === undefined) { faltan.add(nucleo); return txt; }
  return m[1] + r + m[3];
}
// Para revisar en la consola qué textos no tienen traducción: krshFaltan()
const faltan = new Set();
window.krshFaltan = () => [...faltan];

// ---------- Traducir la pantalla ----------
const TEXTO = new WeakMap();    // nodo de texto -> { o: original, t: traducido }
const ATR = new WeakMap();      // elemento -> { atributo: { o, t } }
const ATRIBUTOS = ["placeholder", "aria-label", "title", "alt"];
const SALTAR = new Set(["SCRIPT", "STYLE", "TEXTAREA", "NOSCRIPT", "CODE"]);
const saltar = (el) => !el || SALTAR.has(el.nodeName) || el.closest?.("[data-sin-traducir], svg");

function textoNodo(n) {
  if (saltar(n.parentElement)) return;
  let st = TEXTO.get(n);
  if (!st || (n.data !== st.t && n.data !== st.o)) { st = { o: n.data, t: null }; TEXTO.set(n, st); }
  const nuevo = enIngles() ? t(st.o) : st.o;
  st.t = nuevo;
  if (n.data !== nuevo) n.data = nuevo;
}
function atributos(el) {
  if (saltar(el)) return;
  let mapa = ATR.get(el);
  for (const a of ATRIBUTOS) {
    if (!el.hasAttribute(a)) continue;
    const v = el.getAttribute(a);
    mapa ||= {}; let st = mapa[a];
    if (!st || (v !== st.t && v !== st.o)) { st = mapa[a] = { o: v, t: null }; }
    const nuevo = enIngles() ? t(st.o) : st.o;
    st.t = nuevo;
    if (v !== nuevo) el.setAttribute(a, nuevo);
  }
  if (mapa) ATR.set(el, mapa);
}
function recorrer(raiz) {
  if (!raiz) return;
  if (raiz.nodeType === 3) return textoNodo(raiz);
  if (raiz.nodeType !== 1 && raiz.nodeType !== 9 && raiz.nodeType !== 11) return;
  if (raiz.nodeType === 1) { if (saltar(raiz)) return; atributos(raiz); }
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && (SALTAR.has(n.nodeName) || n.nodeName === "svg" || n.hasAttribute("data-sin-traducir"))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  let n;
  while ((n = w.nextNode())) { if (n.nodeType === 3) textoNodo(n); else atributos(n); }
}
const tituloOriginal = document.title;
export function traducirTodo() {
  document.documentElement.lang = idiomaActual();
  document.title = enIngles() ? t(tituloOriginal) : tituloOriginal;
  recorrer(document.body);
  document.documentElement.classList.remove("i18n-espera");
}
const obs = new MutationObserver((lista) => {
  for (const m of lista) {
    if (m.type === "characterData") textoNodo(m.target);
    else if (m.type === "attributes") atributos(m.target);
    else m.addedNodes.forEach(recorrer);
  }
});
function arrancar() {
  traducirTodo();
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
}
if (document.body) arrancar(); else document.addEventListener("DOMContentLoaded", arrancar);

// Los avisos de confirmar del navegador también
const confirmarOriginal = window.confirm.bind(window);
window.confirm = (msg) => confirmarOriginal(t(msg));

// ---------- Cambiar de idioma ----------
const oyentes = new Set();
export const alCambiarIdioma = (fn) => oyentes.add(fn);
export function ponerIdioma(pref) {
  try { localStorage.setItem(CLAVE, pref); } catch {}
  traducirTodo();
  oyentes.forEach((fn) => { try { fn(idiomaActual()); } catch (e) { console.error(e); } });
}
// Si está en "Automático" y la persona cambia el idioma del celular
window.addEventListener("languagechange", () => { if (idiomaGuardado() === "auto") ponerIdioma("auto"); });
