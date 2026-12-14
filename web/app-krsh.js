// =====================================================
//  KRSH · App (Inicio, Reservar, Logros, Avisos, Perfil)
//  Si cambias de proyecto de Supabase, cambia estas dos líneas:
// =====================================================
const SUPABASE_URL = "https://sseazzbijktxiooytmiq.supabase.co";
const SUPABASE_KEY = "sb_publishable_ciMT_YKKRtl7eRfDZKyKcg_UE0LiFgt";

// Horarios que se pueden reservar (cada sesión dura menos de 1 hora)
// Martes a domingo de 14:00 a 21:00 (el último horario empieza a las 20:00)
const HORARIOS = ["14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"];
// Días que está CERRADO (0 = domingo, 1 = lunes … 6 = sábado)
const DIAS_CERRADOS = [1];
// Cuántos días hacia adelante se puede reservar
const DIAS_RESERVA = 14;
// Minutos que dura cada horario (para "en vivo")
const MINUTOS_SESION = 50;
// Notificaciones push: clave pública (la privada va solo en Supabase → Secrets)
const VAPID_PUBLICA = "BEVejxS7E4jBtZ4ycXTtDLxhRXfDk2VrPDn1AjoXtBHHfYL0q4qahlqGsFnrPxOteU2u3OHTr6U1iXHH7rOtcHs";
// Funciones de Supabase (notificaciones y Apple Wallet)
const WALLET_URL = SUPABASE_URL + "/functions/v1/wallet-pase";
// =====================================================

import { conFotos } from "./fotos-paquetes.js";
import { createClient } from "./vendor/supabase.js";
import { esNativo, vibrar, permisoPush, tokenPush, apagarPush, alTocarAviso, alAbrirEnlace, alVolver, walletDisponible, agregarAWallet, agregarACalendario, guardarWidget, actividadEnVivo, accionSiri, alAccionSiri } from "./vendor/nativo.js";
import { urlSitio } from "./sitio.js";
import { personajeSVG, IDEAS, CATEGORIAS, PERSONAJE_BASE, TIENDA, nombreArticulo, PIELES } from "./personaje.js";
import { TEMPORADA, PASE, DISFRACES, DISFRAZ_SEMANA, SEMANAS, MONEDAS_RETO, ITEMS_TEMPORADA, comoSeGana, LOGROS_TEMPORADA } from "./temporada.js";
import { REGLAMENTO_INTRO, REGLAMENTO_FINAL, reglamentoHTML } from "./reglamento.js";
import { icono as iconoLinea } from "./iconos.js";
import { ICONOS_LOGROS, montarIconosLogros } from "./iconos-logros.js";
import { edadDe, esMenor, muyChico, EDAD_MINIMA, campoNacimiento, montarNacimiento } from "./edad.js";
import { cargarAjustes, aplicarLogo, ajustesGuardados } from "./ajustes.js";
import { idiomaGuardado, ponerIdioma, idiomaActual, locale, alCambiarIdioma } from "./i18n.js";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// ---------- Utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dinero = (n) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n || 0);
const ic = (n) => `<svg><use href="#x-${n}"/></svg>`;
// Cada logro tiene su propio ícono (iconos-logros.js); si falta, usa el de su categoría
const icoLogro = (id, def) => (ICONOS_LOGROS[id] ? "lg-" + id : def);
montarIconosLogros();
const ICONO_EXTRA = { reloj: "reloj", persona: "persona", caja: "caja", botella: "botella", teclado: "teclado", chip: "chip", estrella: "estrella", tele: "tele", pincel: "pincel", overol: "overol", guantes: "guantes", botas: "botas", careta: "careta" };

function iso(d = new Date()) {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
}
function deIso(s) { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); }
function sumarDias(s, n) { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); }
const DIAS_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], DIAS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MESES_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"], MESES_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DIAS = new Proxy([], { get: (_, k) => (idiomaActual() === "en" ? DIAS_EN : DIAS_ES)[k] });
// "Mar 1 dic" en español, "Tue, Dec 1" en inglés
function fechaCorta(s) { const d = deIso(s); return idiomaActual() === "en" ? `${DIAS_EN[d.getDay()]}, ${MESES_EN[d.getMonth()]} ${d.getDate()}` : `${DIAS_ES[d.getDay()]} ${d.getDate()} ${MESES_ES[d.getMonth()]}`; }
function fechaLarga(s) { return deIso(s).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }); }
const minDe = (h) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const ahoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const cerrado = (s) => DIAS_CERRADOS.includes(deIso(s).getDay());
const yaPaso = (fecha, hora) => fecha < iso() || (fecha === iso() && minDe(hora) <= ahoraMin());
const terminada = (r) => r.estado !== "cancelada" && (r.fecha < iso() || (r.fecha === iso() && minDe(r.hora) + MINUTOS_SESION <= ahoraMin()));

function toast(texto, tipo = "") {
  const t = $("#toast");
  t.textContent = texto;
  t.className = "toast ver " + tipo;
  if (tipo === "mal") vibrar("error");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = "toast"), 3200);
}
function msg(el, texto, tipo = "") { el.textContent = texto; el.className = "msg " + tipo; }

function errorEnEspanol(error) {
  const m = String(error?.message || "").toLowerCase();
  if (m.includes("monedas_insuficientes")) return "Ya no te alcanzan las monedas para esas recompensas.";
  if (m.includes("recompensa_invalida")) return "Esa recompensa ya no está disponible.";
  if (m.includes("recompensa_sin_cuenta")) return "Entra a tu cuenta para canjear monedas.";
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Ese correo ya tiene cuenta. Inicia sesión.";
  if (m.includes("not confirmed")) return "Primero confirma tu correo (revisa tu bandeja o spam).";
  if (m.includes("password")) return "La contraseña debe tener al menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Demasiados intentos. Espera unos minutos.";
  if (m.includes("sending") || m.includes("not authorized") || m.includes("smtp")) return "No pudimos mandar el correo de confirmación. (Dueño: apaga \"Confirm email\" en Supabase.)";
  if (m.includes("horario_ocupado")) return "Ese horario se acaba de llenar. Elige otra hora.";
  if (m.includes("falta_nacimiento")) return "Agrega tu fecha de nacimiento en Perfil → Configuración → Mis datos.";
  if (m.includes("menor_de_15")) return "KRSH es para personas de 15 años en adelante.";
  if (m.includes("falta_talla")) return "Elige la talla de cada pieza del equipo.";
  if (m.includes("creditos_excedidos")) return "Tu selección pasa los créditos de tu paquete. Quita algún objeto.";
  if (m.includes("tope_objetos")) return "Llegaste al máximo de objetos de tu paquete.";
  if (m.includes("max_l")) return "Tu paquete permite pocas piezas L. Quita alguna.";
  if (m.includes("objeto_agotado")) return "Uno de tus objetos se acaba de agotar. Elige otro.";
  if (m.includes("objeto_invalido")) return "Uno de tus objetos ya no está disponible. Elige otro.";
  if (m.includes("seleccion_cerrada")) return "Ya no se puede cambiar: faltan menos de 2 horas. Pide el cambio en recepción.";
  if (m.includes("sin_accesos")) return "Ya usaste todos los accesos de este mes.";
  if (m.includes("acceso_fuera_de_ciclo")) return "Esa fecha ya es de tu siguiente mes. Usa un acceso de ese mes cuando se renueve.";
  if (m.includes("acceso_usado")) return "Ese acceso ya se usó en otra reserva. Intenta de nuevo.";
  if (m.includes("sin_membresia")) return "No tienes una membresía activa.";
  if (m.includes("paquete_sin_acceso")) return "Este paquete no se puede pagar con un acceso.";
  if (m.includes("ya_tienes_membresia")) return "Ya tienes una membresía. Puedes cambiarla desde Membresía.";
  if (m.includes("falta_consentimiento")) return "Acepta los términos y la renovación automática para continuar.";
  if (m.includes("custom_apagado")) return "KRSH Custom no está disponible por ahora.";
  if (m.includes("beneficios_incompatibles")) return "Solo puedes elegir un descuento.";
  if (m.includes("beneficio_requiere_accesos")) return "Ese beneficio necesita más accesos al mes.";
  if (m.includes("accesos_no_disponibles") || m.includes("fuera_de_limites") || m.includes("extra_maximo")) return "Esa cantidad de accesos no está disponible.";
  if (m.includes("plan_no_existe") || m.includes("base_no_disponible") || m.includes("beneficio_no")) return "Esa opción ya no está disponible. Vuelve a intentarlo.";
  if (m.includes("fetch") || m.includes("network")) return "Sin conexión. Revisa tu internet.";
  if (m.includes("session missing") || m.includes("jwt expired") || m.includes("refresh token") || m.includes("invalid jwt")) {
    sesionVencida();
    return "Tu sesión se cerró. Vuelve a entrar con tu correo y contraseña.";
  }
  return "Algo falló: " + (error?.message || "error desconocido");
}

// ---------- Estado ----------
const E = {
  user: null,
  paquetes: [], extras: [], salas: [], avisos: [],
  objetos: [], tamanos: [],   // catálogo para elegir qué romper (créditos S/M/L)
  mias: [],           // mis reservas
  ocup: [],           // [{fecha, hora, sala_id}]
  sel: { fecha: null, hora: null, personas: 1, sala_id: null, paquete_id: null, nombres: [], invitados: [], extras: {}, canjes: {}, tallas: [], tallasExtra: {}, objetos: { krsh: false, items: {} } },
  filtroLogros: "todos",
  catLogros: "todas",
  monedasMov: [],     // monedas que el staff dio o quitó
  mem: null,          // membresías: reglas, planes y la mía
};
const meta = () => E.user?.user_metadata || {};
const paquete = (id) => E.paquetes.find((p) => p.id === id);
const sala = (id) => E.salas.find((s) => s.id === id);
const ocupada = (fecha, hora, salaId) => E.ocup.some((o) => o.fecha === fecha && o.hora === hora && o.sala_id === salaId);
const maxSala = () => Math.max(1, ...E.salas.map((x) => x.capacidad || 4));
const porRondas = (p) => (p?.rondas || 1) > 1;
const maxPersonas = () => { const p = paquete(E.sel?.paquete_id); return porRondas(p) ? Math.max(maxSala(), p.max_personas) : maxSala(); };
// Pestañas de paquetes: Principales, Especiales y Cumpleaños (como Reservar / Mis reservas / Historial)
const TABS_PAQ = [["principales", "Principales"], ["especiales", "Especiales"], ["cumple", "Cumpleaños"]];
const tabDePaquete = (p) => (p.grupo ? "cumple" : p.seccion || "principales");
const paquetesDeTab = (t) => E.paquetes.filter((p) => tabDePaquete(p) === t);
const tabsPaqHTML = (actual, attr) => `<div class="seg seg-paq">${TABS_PAQ.filter(([id]) => paquetesDeTab(id).length)
  .map(([id, t]) => `<button type="button" class="${id === actual ? "on" : ""}" ${attr}="${id}">${t}</button>`).join("")}</div>`;
let tabPaqInicio = "principales", tabPaqElegir = null;
// Créditos para elegir objetos (2.2.0): salen de la columna "creditos", así se actualizan solos
const textoCreditos = (p) => Number(p?.creditos) > 0 ? ` · ${p.creditos} créditos${(p.rondas || 1) > 1 ? " por ronda" : ""}` : "";
const resumenPaquete = (p) => (p.resumen || `${p.max_personas > 1 ? `Hasta ${p.max_personas}` : "1 persona"} · ${p.duracion_min} min`) + textoCreditos(p);
const salasLibres = (fecha, hora) => E.salas.filter((s) => !ocupada(fecha, hora, s.id));

// =====================================================
//  CARGA DE DATOS
// =====================================================
async function cargarCatalogo() {
  const [p, x, s, a, o, t] = await Promise.all([
    sb.from("paquetes").select("*").eq("activo", true).order("orden"),
    sb.from("extras").select("*").eq("activo", true).order("orden"),
    sb.from("salas").select("*").eq("activa", true).order("orden"),
    sb.from("avisos").select("*").eq("activo", true).order("created_at", { ascending: false }).limit(20),
    sb.from("objetos_catalogo").select("*").eq("activo", true).order("orden"),
    sb.from("objetos_tamanos").select("*").order("orden"),
  ]);
  if (p.error || x.error || s.error) console.error(p.error || x.error || s.error);
  E.paquetes = conFotos(p.data);
  E.extras = x.data || [];
  E.salas = s.data || [];
  E.avisos = a.data || [];
  // Si todavía no se corre el SQL 2.2.0, estas tablas no existen y la sección no se muestra
  E.objetos = o.error ? [] : o.data || [];
  E.tamanos = t.error ? [] : t.data || [];
}
async function cargarOcupacion() {
  const { data, error } = await sb.rpc("ocupacion", { desde: iso(), hasta: sumarDias(iso(), DIAS_RESERVA + 1) });
  if (error) console.error("ocupacion:", error);
  else E.ocup = data || [];
}
async function cargarMias() {
  const { data, error } = await sb.from("reservas").select("*").order("fecha", { ascending: false }).order("hora", { ascending: false });
  if (error) console.error("mis reservas:", error);
  else E.mias = (data || []).filter((r) => !E.user || !r.user_id || r.user_id === E.user.id);
  await cargarMonedas();
  await cargarSolicitudes();
  await cargarMembresia();
}
// Solicitudes de amistad (recibidas y enviadas)
async function cargarSolicitudes() {
  if (!E.user) return;
  const { data, error } = await sb.rpc("mis_solicitudes");
  E.solicitudes = error ? E.solicitudes || [] : data || [];
}
const solicitudesNuevas = () => (E.solicitudes || []).filter((s) => s.tipo === "recibida" && s.estado === "pendiente");
// Monedas que el staff te dio o quitó (si todavía no se corre el SQL, no pasa nada)
async function cargarMonedas() {
  if (!E.user) return;
  const { data, error } = await sb.from("monedas_movimientos").select("*").eq("user_id", E.user.id).order("created_at", { ascending: false }).limit(50);
  E.monedasMov = error ? [] : data || [];
  const t = await sb.from("monedas_movimientos").select("articulo").eq("user_id", E.user.id).eq("tipo", "tienda");
  E.articulos = new Set((t.data || []).map((m) => m.articulo).filter(Boolean));
  // El staff te puede activar "Todo desbloqueado" (si todavía no se corre el SQL, no pasa nada)
  const d = await sb.from("desbloqueo_total").select("user_id").eq("user_id", E.user.id).maybeSingle();
  const antes = E.todo;
  E.todo = !d.error && !!d.data;
  if (antes !== undefined && antes !== E.todo) nivelMemo.t = 0;
  await cargarTemporada();
}
// Temporada Héroes: lo que ya ganaste (si todavía no se corre el SQL, no sale la temporada)
async function cargarTemporada() {
  if (!E.user) return;
  const { data, error } = await sb.rpc("temporada_estado");
  E.temp = error ? null : data;
  (E.temp?.premios || []).forEach((p) => (p.articulos || []).forEach((k) => E.articulos.add(k)));
}
let nivelMemo = { t: 0, n: 0 };
const nivelActual = () => { if (Date.now() - nivelMemo.t > 1500) nivelMemo = { t: Date.now(), n: calcularLogros().nivel }; return nivelMemo.n; };
// ¿Esta cosa del personaje está bloqueada? Devuelve su precio y nivel, o null si ya la puedes usar.
const nombreCosa = (k) => (k === "piel:6" ? "Piel verde" : nombreArticulo(k));
function bloqueo(clave, v) {
  if (E.todo) return null;   // el staff te activó todo
  const k = `${clave}:${v}`, t = TIENDA[k];
  if (ITEMS_TEMPORADA[k]) {   // cosas de la Temporada Héroes: no se compran, se ganan
    if ((E.articulos || new Set()).has(k) || meta().personaje?.[clave] === v) return null;
    return { k, temporada: true, nombre: nombreCosa(k), como: comoSeGana(k) };
  }
  if (!t) return null;
  if ((E.articulos || new Set()).has(k)) return null;
  if (meta().personaje?.[clave] === v) return null;        // ya la traías puesta
  if (nivelActual() >= t.nivel) return null;              // ya llegaste al nivel
  return { ...t, k, nombre: nombreArticulo(k) };
}
const monedasDelStaff = () => E.monedasMov.reduce((t, m) => t + Number(m.cantidad || 0), 0);
const regalosDelStaff = () => E.monedasMov.filter((m) => (m.tipo || "staff") === "staff").reduce((t, m) => t + Number(m.cantidad || 0), 0);
// 1 moneda por cada $20 de cada sesión terminada + lo que dio/quitó el staff - lo que canjeaste
const monedasDeSesion = (r) => Math.floor(Number(r.total || 0) / 20);
const monedasGanadas = () => E.mias.filter(terminada).reduce((t, r) => t + monedasDeSesion(r), 0);
const misMonedas = () => Math.max(0, monedasGanadas() + monedasDelStaff());
const recompensas = () => E.extras.filter((x) => Number(x.monedas) > 0);
const costoCanjes = (c = E.sel.canjes) => recompensas().reduce((t, x) => t + (c[x.id] || 0) * Number(x.monedas), 0);
const textoCanjes = (r) => (r.canjes || []).map((x) => `${x.nombre} x${x.cantidad}`).join(", ");

// =====================================================
//  NAVEGACIÓN (deslizar tipo WhatsApp)
// =====================================================
const TABS = ["inicio", "reservar", "logros", "avisos", "perfil"];
const paneles = $("#paneles");
let tabActual = "inicio", marcado = false;

// ---------- Botón / gesto de "regresar" del celular ----------
// Regresar nunca saca de la app (ni manda al panel de staff): cierra la hoja o la pantalla
// de encima, o vuelve a la pestaña anterior. Al staff solo se entra desde Perfil.
let pasos = [], regresando = false, historiaLista = false;
// En iPhone NO usamos el historial: el gesto de deslizar desde la orilla del sistema
// mostraba una "foto" vieja de la app (la intro de KRSH) y se trababa. Ahí regresar
// lo hace nuestro propio gesto (deslizar desde la orilla izquierda), igual que en una app nativa.
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function armarHistoria() {
  if (historiaLista || esIOS) return;
  historiaLista = true;
  history.replaceState({ krsh: "base" }, "", location.pathname);
  history.pushState({ krsh: "app" }, "", location.pathname);
  window.addEventListener("popstate", () => {
    if ($("#app").hidden) return;
    history.pushState({ krsh: "app" }, "", location.pathname);   // nos quedamos en la app
    regresarEnLaApp();
  });
}
function regresarEnLaApp() {
  if (hoja.classList.contains("abierta")) { cerrarHoja(); return; }
  if (pantallasAbiertas().length) { atras(); return; }
  let t = pasos.pop();
  while (t && t === tabActual) t = pasos.pop();
  if (!t) return;                       // ya estás en la primera: no pasa nada
  regresando = true;
  ir(t);
  regresando = false;
}

function ir(tab, suave = true) {
  const i = TABS.indexOf(tab);
  if (i < 0) return;
  if (pantallasAbiertas().length) cerrarTodo();
  const cambia = tab !== tabActual;
  if (cambia) vibrar("seleccion");
  lente.classList.add("salto");
  clearTimeout(ir.t); ir.t = setTimeout(() => lente.classList.remove("salto"), 420);
  paneles.scrollTo({ left: i * paneles.clientWidth, behavior: "instant" });
  moverLente();
  marcarTab(tab);
}
function marcarTab(tab) {
  if (tab === tabActual && marcado) return;
  marcado = true;
  if (tabActual && tabActual !== tab && !regresando) { pasos.push(tabActual); if (pasos.length > 30) pasos.shift(); }
  tabActual = tab;
  botonesNav.forEach((b) => b.classList.toggle("on", b.dataset.ir === tab));
  if (tab === "avisos") marcarAvisosVistos();
}
// La "burbuja" amarilla del menú sigue al dedo mientras deslizas (efecto vidrio líquido)
const lente = $("#lente"), botonesNav = $$("#nav button");
let navDedo = null;
// Medidas de los botones guardadas (leerlas en cada cuadro de animación hace que se trabe)
let medNav = null;
// La burbuja mide lo mismo que un botón (lo pone el CSS) y se mueve en "anchos de botón":
// translateX(100%) = un botón. Así nunca se sale de la barra aunque el celular mida distinto.
const medirNav = () => { medNav = { x: botonesNav.map((b) => b.offsetLeft), w: botonesNav[0]?.offsetWidth || 0, ancho: paneles.clientWidth }; };
const ponerLente = (pos, extra = "") => { const p = Math.max(0, Math.min(TABS.length - 1, pos)); lente.style.transform = `translate3d(${(p * 100).toFixed(2)}%,0,0)${extra}`; };
function moverLente() {
  if (navDedo) return;
  if (!medNav || !medNav.w || medNav.ancho !== paneles.clientWidth) medirNav();
  const x = paneles.scrollLeft / Math.max(1, medNav.ancho);
  const i = Math.max(0, Math.min(TABS.length - 1, Math.floor(x))), j = Math.min(TABS.length - 1, i + 1), t = x - i;
  if (medNav.x[i] == null) return;
  ponerLente(i + t);   // sin estirarse: siempre del tamaño de un botón
}
let rafScroll = 0;
paneles.addEventListener("scroll", () => {
  cancelAnimationFrame(rafScroll);
  rafScroll = requestAnimationFrame(() => {
    moverLente();
    const i = Math.round(paneles.scrollLeft / paneles.clientWidth);
    marcarTab(TABS[Math.max(0, Math.min(TABS.length - 1, i))]);
  });
}, { passive: true });
window.addEventListener("resize", () => { medNav = null; ir(tabActual, false); moverLente(); });
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ir]");
  if (b) ir(b.dataset.ir);
});

// Menú tipo WhatsApp (vidrio líquido): al tocar, la burbuja se levanta como lupa,
// sigue tu dedo si lo deslizas por la barra y al soltar se acomoda en la pestaña.
const nav = $("#nav");
let navRect = null;   // posición de la barra, se mide una vez al tocar (medirla en cada movimiento traba)
function botonMasCerca(x) {
  const r = navRect || nav.getBoundingClientRect();
  let mejor = botonesNav[0], dist = 1e9;
  if (!medNav || !medNav.w) medirNav();
  botonesNav.forEach((b, k) => { const d = Math.abs(r.left + medNav.x[k] + medNav.w / 2 - x); if (d < dist) { dist = d; mejor = b; } });
  return mejor;
}
const lupaPuesta = [];
function lenteEnDedo(x) {
  if (!medNav || !medNav.w) medirNav();
  const r = navRect || nav.getBoundingClientRect(), w = medNav.w;
  const pos = Math.max(0, Math.min(TABS.length - 1, (x - r.left - medNav.x[0] - w / 2) / w));
  ponerLente(pos);
  const c = medNav.x[0] + pos * w + w / 2, cerca = botonMasCerca(x);
  botonesNav.forEach((b, k) => {
    const dd = Math.abs(medNav.x[k] + w / 2 - c);
    const v = Math.round(Math.max(0, 1 - dd / w) * 10) / 10;   // solo 10 pasos: menos trabajo para el celular
    if (lupaPuesta[k] !== v) { lupaPuesta[k] = v; b.style.setProperty("--lupa", v); }
    if (b.classList.contains("cerca") !== (b === cerca)) b.classList.toggle("cerca", b === cerca);
  });
}
let rafNav = 0, xNav = 0;
const moverDedo = (x) => { xNav = x; if (!rafNav) rafNav = requestAnimationFrame(() => { rafNav = 0; if (navDedo) lenteEnDedo(xNav); }); };
function soltarNav(x) {
  if (!navDedo) return;
  navDedo = null;
  cancelAnimationFrame(rafNav); rafNav = 0;
  nav.classList.remove("flota");
  botonesNav.forEach((b, k) => { if (lupaPuesta[k]) b.style.removeProperty("--lupa"); lupaPuesta[k] = 0; b.classList.remove("cerca"); });
  const b = x == null ? null : botonMasCerca(x);
  navRect = null;
  lente.classList.add("salto");
  if (b && b.dataset.ir !== tabActual) ir(b.dataset.ir); else if (b) { moverLente(); clearTimeout(ir.t); ir.t = setTimeout(() => lente.classList.remove("salto"), 420); } else { moverLente(); clearTimeout(ir.t); ir.t = setTimeout(() => lente.classList.remove("salto"), 420); }
}
nav.addEventListener("pointerdown", (e) => {
  if (e.button > 0) return;
  navDedo = { id: e.pointerId };
  navRect = nav.getBoundingClientRect();
  try { nav.setPointerCapture(e.pointerId); } catch {}
  nav.classList.add("flota");
  lente.classList.remove("salto");
  lente.style.transition = "transform .42s cubic-bezier(.22,1,.36,1), scale .35s cubic-bezier(.22,1,.36,1)";
  lenteEnDedo(e.clientX);
  const tocado = botonMasCerca(e.clientX);
  if (tocado) ir(tocado.dataset.ir);
  setTimeout(() => { if (navDedo) lente.style.transition = "transform .09s linear, scale .35s cubic-bezier(.22,1,.36,1)"; }, 260);
});
nav.addEventListener("pointermove", (e) => { if (navDedo && e.pointerId === navDedo.id) moverDedo(e.clientX); }, { passive: true });
nav.addEventListener("pointerup", (e) => { if (navDedo) { lente.style.transition = ""; soltarNav(e.clientX); } });
nav.addEventListener("pointercancel", () => { lente.style.transition = ""; soltarNav(null); });
// El toque ya cambió de pestaña al soltar: el clic de después no hace nada extra
nav.addEventListener("click", (e) => { if (e.detail) e.stopPropagation(); }, true);
// La barra de arriba se vuelve de vidrio al hacer scroll
const appRaiz = document.querySelector(".app");
const listaPaneles = $$(".panel");
const revisarVelo = () => { const i = Math.round(paneles.scrollLeft / Math.max(1, paneles.clientWidth)); const p = listaPaneles[i]; const b = !!p && p.scrollTop > 6; if (appRaiz && appRaiz.classList.contains("bajando") !== b) appRaiz.classList.toggle("bajando", b); };
let rafVelo = 0;
const pedirVelo = () => { if (!rafVelo) rafVelo = requestAnimationFrame(() => { rafVelo = 0; revisarVelo(); }); };
listaPaneles.forEach((p) => p.addEventListener("scroll", pedirVelo, { passive: true }));
paneles.addEventListener("scroll", pedirVelo, { passive: true });

// Botones que se "hunden" al tocarlos y rebotan al soltar (como iPhone)
const PRESIONABLE = "button, .pk, .fila-opt:not(.estatica), .cta, .room, .dia, .hr";
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest(PRESIONABLE);
  if (!b || b.disabled || b.closest("#nav")) return;
  b.classList.add("apretado");
  const soltar = () => {
    setTimeout(() => b.classList.toggle("apretado", false), 60);
    window.removeEventListener("pointerup", soltar);
    window.removeEventListener("pointercancel", soltar);
  };
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);
}, { passive: true });

// =====================================================
//  INICIO
// =====================================================
function pintarInicio() {
  $("#hola-nombre").textContent = (meta().nombre || "").split(" ")[0] || "crack";
  $$(".top .avatar").forEach((a) => (a.innerHTML = avatarHTML()));
  // En el menú de abajo, Perfil es tu personaje (como en Instagram)
  // Solo se vuelve a dibujar si cambió tu personaje (antes se redibujaba en cada repintado y el menú se trababa)
  const np = $("#nav-perfil"), claveNav = JSON.stringify(meta().personaje || null);
  if (np && np.dataset.pj !== claveNav) { np.dataset.pj = claveNav; np.innerHTML = tienePersonaje() ? `<span class="nav-pj">${avatarHTML()}</span>` : ic("usuario"); }

  // Próxima reserva
  const prox = proximas()[0];
  $("#proxima").innerHTML = prox
    ? `<div class="card proxima">
        <div class="fila"><span class="tag">Tu próxima reserva</span><span class="muted">${cuantoFalta(prox.fecha)}</span></div>
        <p class="big">${fechaCorta(prox.fecha)} · ${esc(prox.hora)}</p>
        <p class="muted">${esc(paquete(prox.paquete_id)?.nombre || "Paquete")} · ${prox.personas} persona${prox.personas > 1 ? "s" : ""}</p>
      </div>`
    : `<button class="card proxima" data-ir="reservar" style="width:100%;text-align:left">
        <div class="fila"><span class="tag">Sin reservas</span></div>
        <p class="big">Aparta tu sala</p><p class="muted">Elige día, hora y paquete en Reservar.</p>
      </button>`;

  const pa = porAnotar()[0];
  if (pa) $("#proxima").insertAdjacentHTML("afterbegin", `<button type="button" class="card anotar-card" data-anotar="${pa.id}">
      <span class="an-ic">${ic("martillo")}</span>
      <span class="an-t"><b>¿Qué rompiste el ${esc(fechaCorta(pa.fecha))}?</b><small>Anota tus objetos. Cuando recepción confirme, cuentan para tus logros.</small></span>${ic("flecha")}
    </button>`);
  pintarMemInicio();
  pintarTempInicio();
  pintarHorariosHoy();

  // Paquetes
  const tarjeta = (p, n) => `
    <button class="pk ${p.etiqueta ? "premium" : ""}" data-ver-paquete="${p.id}">
      ${p.imagen ? `<img src="${esc(p.imagen)}" alt="" loading="lazy">` : ""}
      <div>
        <div class="nm">${n ? n + " · " : ""}${esc(p.nombre)} ${p.etiqueta ? `<span class="tag rojo" style="font-size:9px;padding:2px 6px">${esc(p.etiqueta)}</span>` : ""}</div>
        <div class="pr">${dinero(p.precio)}</div>
        <div class="meta">${esc(resumenPaquete(p))}</div>
      </div>
      <span class="go">${ic("flecha")}</span>
    </button>`;
  pintarPaquetesInicio = () => {
    if (!paquetesDeTab(tabPaqInicio).length) tabPaqInicio = "principales";
    const lista = paquetesDeTab(tabPaqInicio);
    const cab = tabPaqInicio === "cumple" && lista[0]
      ? `<div class="pk-cab"><b>${esc(lista[0].grupo || "Cumpleaños")}</b><span>${esc(lista[0].lema || "")}</span><small>Se vende por número total de invitados, con inventario y rondas adaptadas al grupo.</small></div>` : "";
    $("#lista-paquetes").innerHTML = E.paquetes.length
      ? tabsPaqHTML(tabPaqInicio, "data-tab-paq") + `<div class="pk-tab">${cab}${lista.map((p, i) => tarjeta(p, tabPaqInicio === "principales" ? String(i + 1).padStart(2, "0") : "")).join("")}</div>`
      : `<p class="muted">No hay paquetes disponibles.</p>`;
  };
  pintarPaquetesInicio();

  // Extras agrupados
  const grupos = {};
  E.extras.forEach((x) => (grupos[x.grupo] ||= []).push(x));
  $("#lista-extras").innerHTML = Object.entries(grupos).map(([g, xs]) => `
    <p class="grp">${esc(g)}</p>
    <div class="card" style="padding:2px 16px;margin-bottom:12px">
      ${xs.map((x) => `<div class="ex"><span class="l">${ic(ICONO_EXTRA[x.icono] || "caja")}${esc(x.nombre)}</span><b>${precioExtra(x)}</b></div>`).join("")}
    </div>`).join("");
}
const precioExtra = (x) => x.precio_max ? `${dinero(x.precio)}–${dinero(x.precio_max)}` : dinero(x.precio);
function cuantoFalta(fecha) {
  const d = Math.round((deIso(fecha) - deIso(iso())) / 864e5);
  return d === 0 ? "hoy" : d === 1 ? "mañana" : `en ${d} días`;
}

// ---------- Tarjeta de membresía (Inicio y Perfil) ----------
// Se dibuja con CSS: fondo negro raspado, franjas en diagonal y brillo del color del plan.
const colorMem = (m) => ["starter", "frequent", "max"].includes(m?.plan) ? m.plan : "custom";
const fondoMem = (marca) => `<span class="mc-fr f3"></span><span class="mc-fr f1"></span><span class="mc-fr f2"></span>
  <span class="mc-marca" style="${marca}"><img class="g" src="img/logo-grieta.png" alt=""><img src="img/logo-app-letras.png" alt=""></span><span class="mc-borde"></span>`;
const chipMem = (m) => `<span class="mc-chip ${ESTADO_MEM[m.estado]?.[1] || ""}"><i></i>${esc(ESTADO_MEM[m.estado]?.[0] || "")}</span>`;
const fechaRenueva = (m) => m.estado === "canceled" ? `Vence el ${fechaMem(m.periodo_fin)}` : m.periodo_fin ? `Se renueva el ${fechaMem(diaSig(m.periodo_fin))}` : "";
function pintarMemInicio() {
  const cont = $("#mem-inicio");
  if (!cont) return;
  const m = memViva();
  if (!m) {
    cont.innerHTML = E.mem ? `
      <button type="button" class="mc mc-starter mc-inicio mc-invita" data-abrir="suscripciones">${fondoMem("width:40%;left:54%;top:14%")}
        <span class="mc-sub">Membresías KRSH</span>
        <b class="anton mc-plan">Rompe cada mes</b>
        <span class="mc-linea">Desde ${dinero(Math.min(...E.mem.planes.map((x) => Number(x.precio)), ...E.mem.tarifas.map((t) => Number(t.precio))))} al mes · Ver planes ${ic("flecha")}</span>
      </button>` : "";
    return;
  }
  const total = Number(m.total) || m.config.accesos_total, disp = Number(m.disponibles) || 0;
  cont.innerHTML = `
    <button type="button" class="mc mc-${colorMem(m)} mc-inicio" data-abrir="suscripciones">${fondoMem("width:36%;left:52%;top:12%")}
      <span class="mc-cab"><span><span class="mc-sub">Tu membresía</span><b class="anton mc-plan">${esc(m.config.nombre)}</b></span>${chipMem(m)}</span>
      ${m.estado === "pending_payment" ? `<span class="mc-linea">Paga ${dinero(m.precio)} en recepción para activarla.</span>` : `
      <span class="mc-barras">${Array.from({ length: total }, (_, i) => `<i class="${i < disp ? "" : "v"}"></i>`).join("")}</span>
      <span class="mc-linea"><b>${disp} de ${total}</b> accesos disponibles</span>`}
      ${fechaRenueva(m) ? `<span class="mc-linea">${ic("calendario")}${esc(fechaRenueva(m))}</span>` : ""}
      ${m.estado === "canceled" ? `<span class="mc-linea mc-reactivar">Elige tu plan del próximo mes ${ic("flecha")}</span>` : ""}
    </button>`;
}

function pintarSalasVivo() {
  if (!$("#salas-vivo")) return;   // desde 2.0.18 la tarjeta de membresía ocupa su lugar
  const hoy = iso(), m = ahoraMin();
  const abierto = !cerrado(hoy) && m >= minDe(HORARIOS[0]) && m < minDe(HORARIOS.at(-1)) + 60;
  const horaActual = HORARIOS.find((h) => m >= minDe(h) && m < minDe(h) + 60);
  $("#salas-vivo").innerHTML = E.salas.map((s) => {
    if (!abierto) return `<div class="sala cerrada"><div class="n">${esc(s.nombre)}</div><div class="s">Cerrado</div><div class="t">${cerrado(hoy) ? "Hoy no abrimos" : `Abrimos a las ${HORARIOS[0]}`}</div><div class="bar"><i style="width:0"></i></div></div>`;
    const enUso = horaActual && ocupada(hoy, horaActual, s.id) && m < minDe(horaActual) + MINUTOS_SESION;
    if (enUso) {
      const ini = minDe(horaActual), fin = ini + MINUTOS_SESION;
      const pct = Math.min(100, Math.round(((m - ini) / MINUTOS_SESION) * 100));
      return `<div class="sala ocupada"><div class="n">${esc(s.nombre)}</div><div class="s">Ocupada</div><div class="t">Termina ${hhmm(fin)}</div><div class="bar"><i style="width:${pct}%"></i></div></div>`;
    }
    const siguiente = HORARIOS.find((h) => minDe(h) > m && ocupada(hoy, h, s.id));
    return `<div class="sala libre"><div class="n">${esc(s.nombre)}</div><div class="s">Libre</div><div class="t">${siguiente ? `Hasta ${siguiente}` : "Resto del día"}</div><div class="bar"><i style="width:0"></i></div></div>`;
  }).join("");
}

function pintarHorariosHoy() {
  const hoy = iso();
  const cont = $("#horarios-hoy");
  if (cerrado(hoy)) { cont.innerHTML = `<p class="muted">Hoy estamos cerrados. ¡Te esperamos mañana!</p>`; return; }
  const mias = new Set(E.mias.filter((r) => r.fecha === hoy && r.estado !== "cancelada").map((r) => `${r.hora}|${r.sala_id}`));
  const m = ahoraMin();
  let html = `<div class="tl" style="grid-template-columns:54px repeat(${HORARIOS.length},1fr)"><span></span>${HORARIOS.map((h) => `<span class="hd">${h.slice(0, 2)}</span>`).join("")}`;
  E.salas.forEach((s) => {
    html += `<span class="rn">${esc(s.nombre)}</span>`;
    HORARIOS.forEach((h) => {
      const ini = minDe(h);
      let c = "c";
      if (mias.has(`${h}|${s.id}`)) c += " me";
      else if (ocupada(hoy, h, s.id)) c += " x";
      else if (ini + MINUTOS_SESION <= m) c += " p";
      if (m >= ini && m < ini + 60) c += " ahora";
      html += `<i class="${c}" title="${esc(s.nombre)} ${h}"></i>`;
    });
  });
  html += `</div><div class="legend"><span><i class="lg-libre"></i>Libre</span><span><i class="lg-ocup"></i>Ocupado</span><span><i class="lg-sel"></i>Tuyo</span><span><i class="lg-pasado"></i>Ya pasó</span></div>`;
  cont.innerHTML = html;
}

// Al elegir un paquete se ponen las personas que incluye (y salen los campos para sus nombres)
function personasDelPaquete(p) {
  if (!p) return;
  const s = E.sel, antes = s.personas;
  s.personas = Math.max(1, Math.min(maxPersonas(), p.max_personas || 1));
  const sala = E.salas.find((x) => x.id === s.sala_id);
  if (sala && !porRondas(p) && sala.capacidad < s.personas) s.sala_id = null;
  const pa = E.extras.find((x) => x.personas > 0); if (pa) s.extras[pa.id] = 0;
  return s.personas > antes;
}
function mostrarNombresNuevos() {
  const campos = $$("#nombres .nombre");
  campos.slice(1).forEach((c, i) => c.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: i * 60, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }));
  setTimeout(() => $("#nombres").scrollIntoView({ behavior: "smooth", block: "center" }), 120);
}

let paqueteVer = null;
let pintarPaquetesInicio = () => {};
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab-paq]");
  if (t && t.dataset.tabPaq !== tabPaqInicio) {
    tabPaqInicio = t.dataset.tabPaq; pintarPaquetesInicio();
    $("#lista-paquetes .pk-tab")?.animate([{ opacity: 0, transform: "translateX(10px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "ease-out" });
  }
  const u = e.target.closest("[data-tab-elegir]");
  if (u && u.dataset.tabElegir !== tabPaqElegir) { tabPaqElegir = u.dataset.tabElegir; pintarReservar(); }
});
document.addEventListener("click", (e) => {
  const v = e.target.closest("[data-ver-paquete]");
  if (!v) return;
  paqueteVer = Number(v.dataset.verPaquete);
  abrir("paquete");
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-elegir-paquete]");
  if (!b) return;
  if (pantallasAbiertas().length) cerrarTodo();
  E.sel.paquete_id = Number(b.dataset.elegirPaquete);
  const p = paquete(E.sel.paquete_id);
  personasDelPaquete(p);
  cambiarSub("nueva");
  pintarReservar();
  ir("reservar");
  setTimeout(() => $("#paquetes-elegir").scrollIntoView({ behavior: "smooth", block: "center" }), 450);
});

// =====================================================
//  RESERVAR
// =====================================================
function diasDisponibles() {
  const out = [];
  for (let i = 0; out.length < DIAS_RESERVA && i < DIAS_RESERVA * 2; i++) {
    const f = sumarDias(iso(), i);
    if (cerrado(f)) continue;
    if (f === iso() && HORARIOS.every((h) => yaPaso(f, h))) continue;
    out.push(f);
  }
  return out;
}
const horaDisponible = (f, h) => !yaPaso(f, h) && salasLibres(f, h).length > 0;

function asegurarSeleccion() {
  const s = E.sel, dias = diasDisponibles();
  if (!dias.includes(s.fecha)) s.fecha = dias[0] || null;
  if (s.fecha && (!s.hora || !horaDisponible(s.fecha, s.hora))) s.hora = HORARIOS.find((h) => horaDisponible(s.fecha, h)) || null;
  if (s.sala_id && (!s.hora || ocupada(s.fecha, s.hora, s.sala_id) || (!porRondas(paquete(s.paquete_id)) && (sala(s.sala_id)?.capacidad || 99) < s.personas))) s.sala_id = null;
  if (s.personas > maxPersonas()) s.personas = maxPersonas();
  if (!s.paquete_id && E.paquetes.length) s.paquete_id = (E.paquetes.find((p) => p.max_personas >= s.personas) || E.paquetes[0]).id;
  // Persona adicional automática si son más que el paquete
  const pa = E.extras.find((x) => x.personas > 0);
  const p = paquete(s.paquete_id);
  if (pa && p) s.extras[pa.id] = Math.max(s.extras[pa.id] || 0, Math.max(0, s.personas - p.max_personas));
  E.extras.forEach((x) => { if (s.extras[x.id] > limiteExtra(x)) s.extras[x.id] = limiteExtra(x); });
  Object.keys(s.canjes).forEach((id) => { if (s.canjes[id] > limiteExtra(null)) s.canjes[id] = limiteExtra(null); });

  const n = Math.max(0, s.personas - 1);
  while (s.nombres.length < n) s.nombres.push("");
  s.nombres.length = n;
  s.invitados ||= [];
  while (s.invitados.length < n) s.invitados.push(null);
  s.invitados.length = n;
  asegurarTallas();
}
// Límite por extra: 1 en paquetes de 4 personas o más, 6 en los demás
function limiteExtra(x) {
  const p = paquete(E.sel.paquete_id);
  const lim = p && p.max_personas >= 4 ? 1 : 6;
  if (x?.venta) return 6;                 // equipo para llevarte: hasta 6 de cada uno
  return x && x.personas > 0 ? Math.max(6, minimoExtra(x)) : lim;
}
function minimoExtra(x) {
  const p = paquete(E.sel.paquete_id);
  return x.personas > 0 && p ? Math.max(0, E.sel.personas - p.max_personas) : 0;
}

// ---------- Tallas ----------
// Overol S–XL, guantes S–L y botas del 22 al 36 (con medios números)
const TALLAS = {
  overol: ["S", "M", "L", "XL"],
  guantes: ["S", "M", "L"],
  botas: Array.from({ length: 29 }, (_, i) => String(22 + i / 2)),
};
const EQUIPO = [["overol", "Overol"], ["guantes", "Guantes"], ["botas", "Botas"]];
function asegurarTallas() {
  const s = E.sel;
  s.tallas ||= []; s.tallasExtra ||= {};
  while (s.tallas.length < s.personas) s.tallas.push(s.tallas.length === 0 ? { ...(meta().tallas || {}) } : {});
  s.tallas.length = s.personas;
  E.extras.filter((x) => x.talla_tipo).forEach((x) => {
    const q = s.extras[x.id] || 0, a = (s.tallasExtra[x.id] ||= []);
    while (a.length < q) a.push(a.length ? a[a.length - 1] : (s.tallas[0]?.[x.talla_tipo] || ""));
    a.length = q;
  });
}
const nombrePersona = (i) => i === 0 ? `${(meta().nombre || "Tú").split(" ")[0]} (tú)` : (E.sel.nombres[i - 1] || "").trim() || `Persona ${i + 1}`;
const selectorTalla = (tipo, valor, attrs) => tipo === "botas"
  ? `<select class="sel-talla ${valor ? "" : "vacio"}" ${attrs}><option value="">Elige talla</option>${TALLAS.botas.map((t) => `<option value="${t}" ${t === valor ? "selected" : ""}>${t}</option>`).join("")}</select>`
  : `<span class="chips-talla">${TALLAS[tipo].map((t) => `<button type="button" class="${t === valor ? "on" : ""}" ${attrs} data-v="${t}">${t}</button>`).join("")}</span>`;
function tallasHTML() {
  const s = E.sel;
  return s.tallas.map((t, i) => `<div class="talla-card ${EQUIPO.every(([k]) => t[k]) ? "lista" : ""}">
      <div class="tc-nom"><span class="num">${i + 1}</span><b data-talla-nom="${i}">${esc(nombrePersona(i))}</b>${ic("check")}</div>
      ${EQUIPO.map(([k, n]) => `<div class="tc-fila"><span class="tc-l">${ic(k)}${n}</span>${selectorTalla(k, t[k] || "", `data-talla="${i}" data-tipo="${k}"`)}</div>`).join("")}
    </div>`).join("");
}
// ¿Falta alguna talla? Devuelve el mensaje o ""
function faltaTalla() {
  const s = E.sel;
  for (let i = 0; i < s.tallas.length; i++) {
    const k = EQUIPO.find(([k]) => !s.tallas[i][k]);
    if (k) return { txt: `Elige la talla de ${k[1].toLowerCase()} de ${nombrePersona(i).replace(" (tú)", "")}.`, el: $(`[data-talla="${i}"][data-tipo="${k[0]}"]`) };
  }
  for (const x of E.extras.filter((y) => y.talla_tipo && (s.extras[y.id] || 0) > 0)) {
    const k = (s.tallasExtra[x.id] || []).findIndex((v) => !v);
    if (k >= 0) return { txt: `Elige la talla de ${x.nombre.toLowerCase()} (pieza ${k + 1}).`, el: $(`[data-talla-extra="${x.id}"][data-k="${k}"]`) };
  }
  return null;
}
const textoTallas = (r) => (r.tallas || []).map((t) => `${t.nombre}: overol ${t.overol || "—"}, guantes ${t.guantes || "—"}, botas ${t.botas || "—"}`);
const tallasDeExtra = (x) => (x.tallas || []).length ? ` (${x.tallas.join(", ")})` : "";

// Lo que trae cada paquete (igual que en la página)
let ultimoPaqueteVisto = null;
function iconoIncluye(texto) {
  const t = texto.toLowerCase();
  if (t.includes("protecci")) return "escudo";
  if (t.includes("música") || t.includes("musica") || t.includes("ambienta")) return "musica";
  if (t.includes("video")) return "video";
  if (t.includes("foto")) return "camara";
  if (t.includes("cumplea")) return "pastel";
  if (t.includes("iluminaci")) return "rayo";
  if (t.includes("mobiliario") || t.includes("mueble")) return "silla";
  if (t.includes("objeto") || t.includes("vidrio") || t.includes("pieza")) return "caja";
  return "rayo";
}
function iconoEsp(t) {
  t = t.toLowerCase();
  if (t.startsWith("particip") || t.startsWith("invitad")) return "personas";
  if (t.startsWith("duraci") || t.startsWith("ronda")) return "reloj";
  if (t.startsWith("inventario") || t.startsWith("selecci")) return "caja";
  if (t.startsWith("presupuesto")) return "regalo";
  if (t.startsWith("máximo") || t.startsWith("maximo")) return "silla";
  if (t.includes("cumple")) return "pastel";
  return "rayo";
}
function incluyeHTML(p) {
  const items = [[ "reloj", porRondas(p) ? `${p.rondas} rondas de ${p.duracion_min} minutos` : `${p.duracion_min} minutos de destrucción` ], ...(p.incluye || []).map((x) => [iconoIncluye(x), x])];
  return `<span class="pk-incluye"><small>Incluye</small>${items.map(([i, t]) => `<span class="pk-li">${iconoLinea(i)}<span>${esc(t)}</span></span>`).join("")}</span>`;
}
function pintarReservar() {
  asegurarSeleccion();
  const s = E.sel;

  $("#dias").innerHTML = diasDisponibles().map((f) => {
    const d = deIso(f);
    return `<button type="button" class="dia ${f === s.fecha ? "on" : ""}" data-fecha="${f}"><small>${DIAS[d.getDay()]}</small><b>${d.getDate()}</b></button>`;
  }).join("");

  $("#horas").innerHTML = s.fecha
    ? HORARIOS.map((h) => `<button type="button" class="hr ${h === s.hora ? "on" : ""}" data-hora="${h}" ${horaDisponible(s.fecha, h) ? "" : "disabled"}>${h}</button>`).join("")
    : `<p class="muted">No hay días disponibles.</p>`;

  $("#personas-txt").textContent = `${s.personas} persona${s.personas > 1 ? "s" : ""}`;
  $('[data-personas="1"]').disabled = s.personas >= maxPersonas();
  $('[data-personas="-1"]').disabled = s.personas <= 1;

  const opcion = (p) => `
    <button type="button" class="pick ${p.id === s.paquete_id ? "on" : ""}" data-paquete="${p.id}">
      <span class="r"></span>
      <span class="t"><b>${esc(p.nombre)}</b><small>${esc(resumenPaquete(p))}${p.etiqueta ? " · " + esc(p.etiqueta) : ""}</small></span>
      <span class="p">${dinero(p.precio)}</span>
      ${p.id === s.paquete_id ? incluyeHTML(p) : ""}
    </button>`;
  const pSel = paquete(s.paquete_id);
  if (pSel && s.paquete_id !== ultimoPaqueteVisto) tabPaqElegir = tabDePaquete(pSel);
  if (!tabPaqElegir || !paquetesDeTab(tabPaqElegir).length) tabPaqElegir = "principales";
  $("#paquetes-elegir").innerHTML = tabsPaqHTML(tabPaqElegir, "data-tab-elegir") + paquetesDeTab(tabPaqElegir).map(opcion).join("");
  if (s.paquete_id !== ultimoPaqueteVisto) {
    ultimoPaqueteVisto = s.paquete_id;
    $("#paquetes-elegir .pk-incluye")?.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  const p = paquete(s.paquete_id);
  const extraP = p ? Math.max(0, s.personas - p.max_personas) : 0;
  $("#nota-personas").textContent = extraP ? `Son ${s.personas} y ${p.nombre} incluye ${p.max_personas}: se agrega${extraP > 1 ? "n" : ""} ${extraP} persona${extraP > 1 ? "s" : ""} adicional${extraP > 1 ? "es" : ""}.` : "";

  const yo = meta().nombre || E.user?.email || "Tú";
  $("#nombres").innerHTML = `<div class="nombre"><span class="num">1</span><span class="yo">${esc(yo)} (tú)</span></div>` +
    s.nombres.map((n, i) => s.invitados[i]
      ? `<div class="nombre"><span class="num">${i + 2}</span><span class="amigo-sel"><span class="am-av">${personajeSVG(s.invitados[i].personaje)}</span><span class="am-t"><b>${esc(n)}</b><small>${ic("check")}Tiene cuenta en KRSH</small></span><button type="button" class="am-x" data-quitar-amigo="${i}" aria-label="Quitar">${ic("cerrar")}</button></span></div>`
      : `<div class="nombre"><span class="num">${i + 2}</span><span class="nombre-campo"><input class="inp" data-nombre="${i}" maxlength="60" autocomplete="off" placeholder="Nombre o busca a tu amigo" value="${esc(n || "")}"><span class="sugerencias" data-sug="${i}"></span></span></div>`).join("");

  const pLim = paquete(s.paquete_id);
  $("#tallas").innerHTML = tallasHTML();
  const filaExtra = (x) => {
    const q = s.extras[x.id] || 0, min = minimoExtra(x);
    const nota = x.personas > 0 ? " · si se pasan del paquete" : x.precio_max ? " · según tamaño" : x.talla_tipo ? (x.talla_tipo === "botas" ? " · tallas 22 a 36" : ` · tallas ${TALLAS[x.talla_tipo][0]} a ${TALLAS[x.talla_tipo].at(-1)}`) : "";
    const piezas = x.talla_tipo && q ? `<div class="exr-tallas">${(s.tallasExtra[x.id] || []).map((v, k) => `<div class="tc-fila"><span class="tc-l">${q > 1 ? `Pieza ${k + 1}` : "Talla"}</span>${selectorTalla(x.talla_tipo, v, `data-talla-extra="${x.id}" data-k="${k}"`)}</div>`).join("")}</div>` : "";
    return `<div class="exr ${x.talla_tipo && q ? "con-tallas" : ""}"><span class="t2">${ic(ICONO_EXTRA[x.icono] || "caja")}<span><b>${esc(x.nombre)}</b><small>${precioExtra(x)}${nota}</small></span></span>
      <span class="mini"><button type="button" data-extra="${x.id}" data-d="-1" ${q <= min ? "disabled" : ""}>−</button><b>${q}</b><button type="button" data-extra="${x.id}" data-d="1" ${q >= limiteExtra(x) ? "disabled" : ""}>+</button></span>${piezas}</div>`;
  };
  const venta = E.extras.filter((x) => x.venta);
  $("#extras-elegir").innerHTML = `<p class="muted chico lim-extras">${pLim && pLim.max_personas >= 4 ? `En ${esc(pLim.nombre)} puedes agregar 1 de cada extra.` : "Puedes agregar hasta 6 de cada extra."}</p>`
    + E.extras.filter((x) => !x.venta).map(filaExtra).join("")
    + (venta.length ? `<div class="sub-venta"><b>Equipo para llevarte</b><small>Es tuyo: te lo llevas a casa. Elige la talla de cada pieza.</small></div>` + venta.map(filaExtra).join("") : "");

  pintarObjetos();
  pintarRecompensas();
  pintarResumen();
}

// Recompensas: objetos que puedes pagar con tus monedas
function pintarRecompensas() {
  const saldo = misMonedas(), usadas = costoCanjes(), queda = saldo - usadas;
  const lista = recompensas();
  if (!lista.length) { $("#recompensas").innerHTML = `<p class="muted chico">Pronto habrá recompensas.</p>`; $(".lbl-recomp").hidden = true; return; }
  $(".lbl-recomp").hidden = false;
  const alcanza = lista.filter((x) => (E.sel.canjes[x.id] || 0) > 0 || Number(x.monedas) <= saldo);
  const noAlcanza = lista.filter((x) => !alcanza.includes(x));
  $("#recompensas").innerHTML = `
    <div class="saldo-recomp">
      <span class="moneda">${ic("moneda")}</span>
      <span><small>Tu saldo</small><b>${saldo} monedas</b></span>
      ${usadas ? `<span class="queda"><small>Después de canjear</small><b>${queda}</b></span>` : ""}
    </div>
    ${alcanza.length ? alcanza.map((x) => {
      const q = E.sel.canjes[x.id] || 0, puede = Number(x.monedas) <= queda;
      return `<div class="exr recomp ${q ? "on" : ""}"><span class="t2">${ic(ICONO_EXTRA[x.icono] || "caja")}<span><b>${esc(x.nombre)}</b><small class="cuesta">${ic("moneda")}${x.monedas} monedas</small></span></span>
        <span class="mini"><button type="button" data-canje="${x.id}" data-d="-1" ${q <= 0 ? "disabled" : ""}>−</button><b>${q}</b><button type="button" data-canje="${x.id}" data-d="1" ${!puede || q >= limiteExtra(null) ? "disabled" : ""}>+</button></span></div>`;
    }).join("") : `<p class="muted chico" style="margin:6px 2px 10px">Todavía no te alcanza para ninguna recompensa. Sigue viniendo y junta monedas.</p>`}
    ${noAlcanza.length ? `<p class="muted chico" style="margin:12px 2px 6px">Con más monedas:</p>` + noAlcanza.map((x) =>
      `<div class="exr recomp bloq"><span class="t2">${ic(ICONO_EXTRA[x.icono] || "caja")}<span><b>${esc(x.nombre)}</b><small>${x.monedas} monedas · te faltan ${Number(x.monedas) - saldo}</small></span></span>${ic("candado")}</div>`).join("") : ""}`;
}

// El presupuesto de créditos sale de la columna "creditos" (2.2.0), así el texto nunca queda viejo
const espConCreditos = (p) => (p.especificaciones || []).map((t) => Number(p.creditos) > 0 && /^Presupuesto: \d+ créditos/.test(t)
  ? `Presupuesto: ${p.creditos} créditos${(p.rondas || 1) > 1 ? " por ronda" : ""}.` : t);

// =====================================================
//  ELIGE QUÉ ROMPER (créditos S, M y L)
//  Cada paquete trae créditos por ronda. Cada objeto cuesta según su tamaño
//  (S 1 · M 2 · L 4, se editan en el panel). El servidor vuelve a revisar todo.
// =====================================================
const CAT_OBJETOS = [
  ["vidrio", "Vidrio", "botella"],
  ["ceramica", "Cerámica", "plato"],
  ["electronicos", "Electrónicos", "teclado"],
  ["pantallas", "Pantallas", "tele"],
  ["muebles", "Muebles", "silla"],
  ["otros", "Otros", "caja"],
];
const COSTO_BASE = { S: 1, M: 2, L: 4 };
const costoTamano = (t) => Number(E.tamanos.find((x) => x.tamano === t)?.creditos ?? COSTO_BASE[t] ?? 1);
const objeto = (id) => E.objetos.find((o) => o.id === Number(id));
// La sección se muestra solo si ya existe el catálogo y el paquete tiene créditos
const seleccionActiva = (p) => !!(p && Number(p.creditos) > 0 && E.objetos.length && E.tamanos.length);
function limitesSeleccion(p) {
  const r = Math.max(1, Number(p?.rondas) || 1);
  const L = E.tamanos.find((x) => x.tamano === "L");
  return { cred: Number(p?.creditos || 0) * r, obj: Number(p?.objetos_max || 0) * r, l: L && L.max_por_ronda != null ? Number(L.max_por_ronda) * r : null, rondas: r };
}
function cuentaSeleccion(items) {
  let cred = 0, obj = 0, l = 0;
  Object.entries(items || {}).forEach(([id, q]) => {
    const o = objeto(id);
    if (!o || !q) return;
    cred += costoTamano(o.tamano) * q; obj += q; if (o.tamano === "L") l += q;
  });
  return { cred, obj, l };
}
function puedeSumar(o, items, lim) {
  if (!o?.disponible) return false;
  const c = cuentaSeleccion(items);
  if (c.cred + costoTamano(o.tamano) > lim.cred) return false;
  if (lim.obj && c.obj + 1 > lim.obj) return false;
  if (o.tamano === "L" && lim.l != null && c.l + 1 > lim.l) return false;
  return true;
}
// Devuelve el problema de la selección (o "" si está bien)
function errorSeleccion(p, st) {
  if (!seleccionActiva(p) || st.krsh) return "";
  const lim = limitesSeleccion(p), c = cuentaSeleccion(st.items);
  if (Object.entries(st.items).some(([id, q]) => q > 0 && !objeto(id)?.disponible)) return "Uno de tus objetos se agotó. Quítalo o elige otro.";
  if (c.cred > lim.cred) return `Tu selección usa ${c.cred} créditos y ${p.nombre} trae ${lim.cred}. Quita algún objeto.`;
  if (lim.obj && c.obj > lim.obj) return `${p.nombre} permite hasta ${lim.obj} objetos. Quita algunos.`;
  if (lim.l != null && c.l > lim.l) return `${p.nombre} permite ${lim.l} pieza${lim.l > 1 ? "s" : ""} L. Quita alguna.`;
  return "";
}
const seleccionParaGuardar = (st) => st.krsh || !cuentaSeleccion(st.items).obj
  ? { krsh: true, items: [] }
  : { krsh: false, items: Object.entries(st.items).filter(([, q]) => q > 0).map(([id, q]) => ({ id: Number(id), cantidad: q })) };
// De lo guardado en la reserva a lo que usa la pantalla
const seleccionDeReserva = (sel) => ({ krsh: !sel || !!sel.krsh, items: Object.fromEntries((sel?.items || []).map((x) => [x.id, x.cantidad])) });
function textoSeleccion(sel) {
  if (!sel || sel.krsh || !(sel.items || []).length) return "KRSH elige por ti";
  return sel.items.map((x) => `${x.nombre} (${x.tamano}) ×${x.cantidad}`).join(", ");
}
// ¿El cliente todavía puede cambiarla? Hasta 2 horas antes
const seleccionAbierta = (r) => r.estado !== "cancelada" && (r.fecha > iso() || (r.fecha === iso() && minDe(r.hora) - 120 > ahoraMin()));

function seleccionHTML(p, st) {
  if (!seleccionActiva(p)) return "";
  const lim = limitesSeleccion(p), c = cuentaSeleccion(st.items);
  const quedan = lim.cred - c.cred;
  const seg = `<div class="seg sel-modo"><button type="button" class="${st.krsh ? "" : "on"}" data-sel-modo="yo">Yo elijo</button><button type="button" class="${st.krsh ? "on" : ""}" data-sel-modo="krsh">Que KRSH elija</button></div>`;
  if (st.krsh) return seg + `<div class="aviso-sala sel-krsh">${ic("caja")}<span><b>El equipo de KRSH arma tu selección</b>Usamos tus ${lim.cred} créditos con una mezcla de objetos S, M y L${lim.l ? ` (máximo ${lim.l} L)` : ""}. Puedes elegir tú mismo hasta 2 horas antes.</span></div>`;
  const pct = lim.cred ? Math.min(100, (c.cred / lim.cred) * 100) : 0;
  const err = errorSeleccion(p, st);
  const barra = `<div class="sel-barra ${err ? "mal" : ""}">
      <div class="sb-top"><div><b class="anton">${c.cred}</b><small>de ${lim.cred} créditos${lim.rondas > 1 ? ` (${p.creditos} por ronda)` : ""}</small></div><span class="sb-queda">${quedan > 0 ? `Te quedan ${quedan}` : quedan === 0 ? "Completo" : `Te pasaste ${-quedan}`}</span></div>
      <div class="rot-barra"><i style="width:${pct}%"></i></div>
      <div class="sb-mini"><span>${c.obj}${lim.obj ? ` de ${lim.obj}` : ""} objetos</span>${lim.l != null ? `<span>${c.l} de ${lim.l} L</span>` : ""}</div>
    </div>`;
  const leyenda = `<div class="sel-leyenda">${E.tamanos.map((t) => `<span><i class="tam tam-${t.tamano}">${t.tamano}</i>${t.creditos} crédito${t.creditos > 1 ? "s" : ""}</span>`).join("")}</div>`;
  const fila = (o) => {
    const q = st.items[o.id] || 0, costo = costoTamano(o.tamano);
    return `<div class="exr sel-obj ${q ? "on" : ""} ${o.disponible ? "" : "agotado"}"><span class="t2"><i class="tam tam-${o.tamano}">${o.tamano}</i><span><b>${esc(o.nombre)}</b><small>${o.disponible ? `${costo} crédito${costo > 1 ? "s" : ""}${o.descripcion ? ` · ${esc(o.descripcion)}` : ""}` : "Agotado"}</small></span></span>
      <span class="mini"><button type="button" data-obj="${o.id}" data-d="-1" ${q <= 0 ? "disabled" : ""} aria-label="Quitar">−</button><b>${q}</b><button type="button" data-obj="${o.id}" data-d="1" ${puedeSumar(o, st.items, lim) ? "" : "disabled"} aria-label="Agregar">+</button></span></div>`;
  };
  // Cada categoría es un menú desplegable (cerrado al inicio) para no ocupar tanta pantalla
  const grupos = CAT_OBJETOS.map(([k, t, i]) => {
    const lista = E.objetos.filter((o) => (o.categoria || "otros") === k);
    if (!lista.length) return "";
    const n = lista.reduce((a, o) => a + (st.items[o.id] || 0), 0);
    const cr = lista.reduce((a, o) => a + (st.items[o.id] || 0) * costoTamano(o.tamano), 0);
    return `<details class="sel-cat" data-cat="${k}" ${catAbiertas.has(k) ? "open" : ""}>
      <summary class="sel-cat-t">${ic(i)}<span class="sc-n">${t}</span>${n ? `<span class="sc-cuenta">${n} obj · ${cr} cr</span>` : `<span class="sc-total">${lista.length}</span>`}<span class="sc-flecha">${ic("flecha")}</span></summary>
      <div class="sel-cat-lista">${lista.map(fila).join("")}</div></details>`;
  }).join("");
  return seg + barra + leyenda + grupos
    + (err ? `<p class="msg mal sel-err">${esc(err)}</p>` : quedan > 0 && c.obj ? `<p class="muted chico">Los créditos que no uses no se reembolsan.</p>` : "");
}
// Qué categorías dejó abiertas la persona (se conservan al volver a pintar)
const catAbiertas = new Set();
document.addEventListener("toggle", (e) => {
  const d = e.target;
  if (!d.matches?.("details[data-cat]")) return;
  if (d.open) catAbiertas.add(d.dataset.cat); else catAbiertas.delete(d.dataset.cat);
}, true);
// Un toque dentro de la sección. Devuelve true si cambió algo.
function tocarSeleccion(t, st, p) {
  if (t.dataset.selModo) { st.krsh = t.dataset.selModo === "krsh"; return true; }
  if (t.dataset.obj) {
    const o = objeto(t.dataset.obj), d = Number(t.dataset.d);
    if (!o) return false;
    if (d > 0 && !puedeSumar(o, st.items, limitesSeleccion(p))) return false;
    st.items[o.id] = Math.max(0, (st.items[o.id] || 0) + d);
    if (!st.items[o.id]) delete st.items[o.id];
    vibrar("seleccion");
    return true;
  }
  return false;
}
function pintarObjetos() {
  const p = paquete(E.sel.paquete_id), caja = $("#objetos-elegir"), lbl = $(".lbl-objetos");
  if (!caja) return;
  const activa = seleccionActiva(p);
  caja.hidden = lbl.hidden = !activa;
  if (lbl) lbl.querySelector("small").textContent = activa ? `${limitesSeleccion(p).cred} créditos en ${p.nombre}` : "";
  caja.innerHTML = activa ? seleccionHTML(p, E.sel.objetos) : "";
}
// En "Mis reservas": qué va a romper y botón para cambiarlo
function resumenSeleccionHTML(r) {
  const p = paquete(r.paquete_id);
  if (!r.seleccion || !seleccionActiva(p)) return "";
  const s = r.seleccion, abierta = seleccionAbierta(r);
  return `<div class="sel-resumen">
    <div class="sr-top"><span class="lbl-ic">${ic("caja")}<b>Qué vas a romper</b></span>${s.krsh ? "" : `<small>${s.creditos_usados} de ${s.creditos_total} créditos</small>`}</div>
    <p>${esc(textoSeleccion(s))}</p>
    ${abierta ? `<button type="button" class="cta gris" data-cambiar-sel="${r.id}">${s.krsh ? "Elegir mis objetos" : "Cambiar selección"}</button><p class="muted chico">Puedes cambiarla hasta 2 horas antes.</p>` : `<p class="muted chico">Ya no se puede cambiar desde la app. Pídelo en recepción.</p>`}
  </div>`;
}
let selEditar = null;   // { r, st }
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-cambiar-sel]");
  if (!b) return;
  const r = E.mias.find((x) => x.id === Number(b.dataset.cambiarSel));
  if (!r) return;
  selEditar = { r, st: seleccionDeReserva(r.seleccion) };
  if (selEditar.st.krsh && !Object.keys(selEditar.st.items).length) selEditar.st.krsh = false;
  abrir("objetos");
});

function calcularTotal() {
  const p = paquete(E.sel.paquete_id);
  const lineas = [];
  let total = 0, rango = false;
  if (p) { lineas.push([p.nombre, p.precio]); total += Number(p.precio); }
  E.extras.forEach((x) => {
    const q = E.sel.extras[x.id] || 0;
    if (!q) return;
    lineas.push([`${x.nombre} ×${q}`, x.precio * q]);
    total += x.precio * q;
    if (x.precio_max) rango = true;
  });
  return { lineas, total, rango };
}
function pintarResumen() {
  const { lineas, total, rango } = calcularTotal();
  const s = E.sel;
  const listo = s.fecha && s.hora && s.paquete_id;
  const canjes = recompensas().filter((x) => (s.canjes[x.id] || 0) > 0);
  const usadas = costoCanjes(), saldo = misMonedas();
  $("#resumen").innerHTML = `
    ${lineas.map(([n, v]) => `<div class="ln"><span>${esc(n)}</span><span>${dinero(v)}</span></div>`).join("")}
    ${canjes.length ? `<div class="canje-res">
      <div class="canje-tit">${ic("moneda")}Canjeas con tus monedas</div>
      ${canjes.map((x) => `<div class="ln"><span>${esc(x.nombre)} ×${s.canjes[x.id]}</span><span class="gratis">${x.monedas * s.canjes[x.id]} monedas</span></div>`).join("")}
      <div class="ln saldo"><span>Tu saldo actual</span><span>${saldo}</span></div>
      <div class="ln saldo"><span>Se descuentan</span><span>−${usadas}</span></div>
      <div class="ln saldo fin"><span>Te quedan</span><span>${saldo - usadas} monedas</span></div>
    </div>` : ""}
    ${bloqueMembresiaReserva(paquete(s.paquete_id), total)}
    <div class="tt"><span style="font-weight:700">Total${rango ? " desde" : ""}</span><b>${dinero(beneficioReserva(paquete(s.paquete_id), total)?.total ?? total)}</b></div>
    ${rango ? `<p class="muted chico">El precio final de la televisión depende del tamaño.</p>` : ""}
    ${esMenor(meta().nacimiento) ? avisoMenorHTML() : ""}
    <button type="button" class="cta" id="btn-confirmar" ${listo ? "" : "disabled"}>${listo ? "Confirmar reserva" : !s.hora ? "Elige una hora" : "Elige un paquete"}</button>`;
}

// Clics dentro de Reservar
$("#sub-nueva").addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const s = E.sel;
  if (t.dataset.fecha) { s.fecha = t.dataset.fecha; s.hora = null; s.sala_id = null; }
  else if (t.dataset.hora) { s.hora = t.dataset.hora; s.sala_id = null; }
  else if (t.dataset.personas) { s.personas = Math.max(1, Math.min(maxPersonas(), s.personas + Number(t.dataset.personas))); }
  else if (t.dataset.sala) { s.sala_id = Number(t.dataset.sala); }
  else if (t.dataset.paquete) { s.paquete_id = Number(t.dataset.paquete); if (personasDelPaquete(paquete(s.paquete_id))) { pintarReservar(); mostrarNombresNuevos(); return; } }
  else if (t.dataset.extra) { const id = Number(t.dataset.extra); const x = E.extras.find((y) => y.id === id); s.extras[id] = Math.max(minimoExtra(x), Math.min(limiteExtra(x), (s.extras[id] || 0) + Number(t.dataset.d))); }
  else if (t.dataset.canje) {
    const id = Number(t.dataset.canje), x = recompensas().find((y) => y.id === id);
    const nuevo = Math.max(0, Math.min(limiteExtra(null), (s.canjes[id] || 0) + Number(t.dataset.d)));
    if (x && costoCanjes({ ...s.canjes, [id]: nuevo }) <= misMonedas()) s.canjes[id] = nuevo;
  }
  else if (t.dataset.talla && t.dataset.v) { s.tallas[Number(t.dataset.talla)][t.dataset.tipo] = t.dataset.v; }
  else if (t.dataset.tallaExtra && t.dataset.v) { s.tallasExtra[t.dataset.tallaExtra][Number(t.dataset.k)] = t.dataset.v; }
  else if (t.hasAttribute("data-usar-acceso")) { s.usarAcceso = !s.usarAcceso; }
  else if (t.closest("#objetos-elegir")) { if (tocarSeleccion(t, s.objetos, paquete(s.paquete_id))) { pintarObjetos(); pintarResumen(); } return; }
  else if (t.id === "btn-confirmar") { confirmar(); return; }
  else return;
  if (t.dataset.personas) { const pa = E.extras.find((x) => x.personas > 0); if (pa) s.extras[pa.id] = 0; }
  pintarReservar();
});
// Botas (lista): cambia la talla sin volver a pintar todo
$("#sub-nueva").addEventListener("change", (e) => {
  const t = e.target;
  if (t.matches("select[data-talla]")) E.sel.tallas[Number(t.dataset.talla)][t.dataset.tipo] = t.value;
  else if (t.matches("select[data-talla-extra]")) E.sel.tallasExtra[t.dataset.tallaExtra][Number(t.dataset.k)] = t.value;
  else return;
  t.classList.toggle("vacio", !t.value);
  const card = t.closest(".talla-card");
  if (card) card.classList.toggle("lista", EQUIPO.every(([k]) => E.sel.tallas[Number(t.dataset.talla)]?.[k]));
});
$("#nombres").addEventListener("input", (e) => {
  const i = e.target.dataset.nombre;
  if (i === undefined) return;
  E.sel.nombres[Number(i)] = e.target.value;
  const nom = $(`[data-talla-nom="${Number(i) + 1}"]`); if (nom) nom.textContent = nombrePersona(Number(i) + 1);
  buscarAmigo(Number(i), e.target.value);
});
// Sugerencias: personas registradas en KRSH que coinciden con lo que escribes
let tBuscar = 0, ultimaBusqueda = 0;
function buscarAmigo(i, texto) {
  clearTimeout(tBuscar);
  const caja = $(`[data-sug="${i}"]`);
  if (!caja) return;
  const q = texto.trim();
  if (q.length < 2) { caja.innerHTML = ""; return; }
  tBuscar = setTimeout(async () => {
    const n = ++ultimaBusqueda;
    const { data } = await sb.rpc("buscar_personas", { q });
    if (n !== ultimaBusqueda) return;
    const ya = new Set(E.sel.invitados.filter(Boolean).map((x) => x.id));
    const lista = (data || []).filter((p) => !ya.has(p.id));
    caja.innerHTML = lista.length ? `<span class="sug-tit">En KRSH</span>` + lista.map((p) => `
      <button type="button" class="sug" data-amigo='${esc(JSON.stringify({ i, id: p.id, nombre: p.nombre, personaje: p.personaje || null }))}'>
        <span class="am-av">${personajeSVG(p.personaje)}</span><b>${esc(p.nombre)}</b>${ic("personas")}
      </button>`).join("") : "";
  }, 220);
}
$("#nombres").addEventListener("click", (e) => {
  const b = e.target.closest("[data-amigo]");
  if (b) {
    const a = JSON.parse(b.dataset.amigo);
    E.sel.nombres[a.i] = a.nombre;
    E.sel.invitados[a.i] = { id: a.id, personaje: a.personaje };
    pintarReservar();
    return;
  }
  const q = e.target.closest("[data-quitar-amigo]");
  if (q) { const i = Number(q.dataset.quitarAmigo); E.sel.invitados[i] = null; E.sel.nombres[i] = ""; pintarReservar(); $(`[data-nombre="${i}"]`)?.focus(); }
});
document.addEventListener("click", (e) => { if (!e.target.closest(".nombre-campo")) $$(".sugerencias").forEach((c) => (c.innerHTML = "")); });

async function confirmar() {
  const s = E.sel, out = $("#reserva-msg");
  const tel = meta().telefono;
  if (!tel || String(tel).length < 7) { msg(out, "Agrega tu teléfono en Perfil → Configuración → Mis datos.", "mal"); return; }
  if (!meta().nacimiento) { msg(out, "Antes de reservar agrega tu fecha de nacimiento.", "mal"); abrir("misdatos"); return; }
  if (muyChico(meta().nacimiento)) { msg(out, "KRSH es para personas de 15 años en adelante. No puedes reservar todavía.", "mal"); return; }
  if (esMenor(meta().nacimiento) && !E.avisoMenorOk) { hojaAvisoMenor(); return; }
  const nombres = s.nombres.map((n) => (n || "").trim());
  const falta = nombres.findIndex((n) => !n);
  if (falta >= 0) { msg(out, `Escribe el nombre de la persona ${falta + 2}.`, "mal"); $$("[data-nombre]")[falta]?.focus(); return; }
  const ft = faltaTalla();
  if (ft) {
    msg(out, ft.txt, "mal");
    const caja = ft.el?.closest(".talla-card, .exr");
    if (caja) { caja.scrollIntoView({ behavior: "smooth", block: "center" }); caja.classList.add("falta"); setTimeout(() => caja.classList.remove("falta"), 1600); }
    return;
  }
  const tallas = s.tallas.map((t, i) => ({ nombre: i === 0 ? (meta().nombre || E.user.email) : nombres[i - 1], overol: t.overol, guantes: t.guantes, botas: t.botas }));
  // Recordamos tus tallas para la próxima vez
  const mias = { overol: s.tallas[0].overol, guantes: s.tallas[0].guantes, botas: s.tallas[0].botas };
  if (JSON.stringify(meta().tallas || {}) !== JSON.stringify(mias)) sb.auth.updateUser({ data: { tallas: mias } }).then(({ data }) => { if (data?.user) E.user = data.user; }, () => {});

  const errSel = errorSeleccion(paquete(s.paquete_id), s.objetos);
  if (errSel) { msg(out, errSel, "mal"); $("#objetos-elegir")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }

  const btn = $("#btn-confirmar");
  btn.disabled = true; btn.textContent = "Reservando…";
  const { data: nueva, error } = await sb.from("reservas").insert({
    nombre: meta().nombre || E.user.email,
    telefono: String(tel),
    email: E.user.email,
    paquete_id: s.paquete_id,
    fecha: s.fecha,
    hora: s.hora,
    personas: s.personas,
    acompanantes: nombres,
    ...(s.invitados.some(Boolean) ? { invitados: s.invitados.filter(Boolean).map((x) => x.id) } : {}),
    tallas,
    extras: Object.entries(s.extras).filter(([, q]) => q > 0).map(([id, q]) => ({ id: Number(id), cantidad: q, ...(s.tallasExtra[id]?.length ? { tallas: s.tallasExtra[id].slice(0, q) } : {}) })),
    ...(beneficioReserva(paquete(s.paquete_id), 0)?.usar ? { usar_acceso: true } : {}),
    ...(seleccionActiva(paquete(s.paquete_id)) ? { seleccion: seleccionParaGuardar(s.objetos) } : {}),
    ...(costoCanjes() > 0 ? { canjes: Object.entries(s.canjes).filter(([, q]) => q > 0).map(([id, q]) => ({ id: Number(id), cantidad: q })) } : {}),
  }).select().single();
  if (error) {
    console.error(error);
    msg(out, errorEnEspanol(error), "mal");
    await cargarOcupacion();
    pintarReservar();
    return;
  }
  msg(out, "", "");
  const hecha = { fecha: s.fecha, hora: s.hora };
  E.sel = { fecha: s.fecha, hora: null, personas: 1, sala_id: null, paquete_id: null, nombres: [], invitados: [], extras: {}, canjes: {}, tallas: [], tallasExtra: {}, objetos: { krsh: false, items: {} } };
  await Promise.all([cargarOcupacion(), cargarMias()]);
  pintarTodo();
  cambiarSub("mis");
  $("#p-reservar").scrollTo({ top: 0 });
  // Pantalla "Listo" con el QR
  const r = (nueva?.id && E.mias.find((x) => x.id === nueva.id)) || nueva || E.mias.filter((x) => x.fecha === hecha.fecha && x.hora === hecha.hora).at(-1);
  if (r) verBoleto(r, true);
}

// Sub-pestañas de Reservar
function cambiarSub(sub) {
  $$("#sub-reservar button").forEach((b) => b.classList.toggle("on", b.dataset.sub === sub));
  $("#sub-nueva").hidden = sub !== "nueva";
  $("#sub-mis").hidden = sub !== "mis";
  $("#sub-historial").hidden = sub !== "historial";
}
$("#sub-reservar").addEventListener("click", (e) => { const b = e.target.closest("[data-sub]"); if (b) cambiarSub(b.dataset.sub); });

// =====================================================
//  MIS RESERVAS / HISTORIAL
// =====================================================
const proximas = () => E.mias.filter((r) => r.estado !== "cancelada" && !terminada(r)).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
const pasadas = () => E.mias.filter((r) => r.estado === "cancelada" || terminada(r)).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));
const codigo = (r) => `KRSH-${String(r.id).padStart(5, "0")}`;
const etiquetaEstado = (r) => r.estado === "cancelada" ? `<span class="tag rojo">Cancelada</span>` : terminada(r) ? `<span class="tag verde">Completada</span>` : r.estado === "confirmada" ? `<span class="tag">Confirmada</span>` : `<span class="tag gris">Pendiente</span>`;

function pintarMis() {
  const lista = proximas();
  const cont = $("#sub-mis");
  if (!lista.length) {
    cont.innerHTML = `<div class="vacio">${ic("boleto")}<p>No tienes reservas próximas.</p><br><button class="cta" data-sub-ir="nueva">Reservar ahora</button></div>`;
    return;
  }
  const [r, ...resto] = lista;
  const p = paquete(r.paquete_id);
  const extras = (r.extras || []).map((x) => `${esc(x.nombre)} ×${x.cantidad}${esc(tallasDeExtra(x))}`).join(", ");
  const quienes = [meta().nombre?.split(" ")[0] || "Tú", ...(r.acompanantes || [])].map(esc).join(", ");
  cont.innerHTML = `
    <div class="lbl" style="margin-top:4px">Reserva actual</div>
    <div class="ticket">
      <div class="tp">
        <div class="fila"><span class="marca">KRSH · BOLETO</span><span class="tag estado">${r.estado === "confirmada" ? "Confirmada" : "Pendiente"}</span></div>
        <div class="anton">${esc(p?.nombre || "Paquete")}</div>
        <div class="grid">
          <div><small>Día</small><b>${fechaCorta(r.fecha)}</b></div>
          <div><small>Hora</small><b>${esc(horario(r))}</b></div>
          <div><small>Duración</small><b>${textoDuracion(r)}</b></div>
          <div><small>Personas</small><b>${r.personas}</b></div>
          <div><small>Sala</small><b>Al llegar</b></div>
        </div>
      </div>
      <div class="cut"></div>
      <div class="bt bt-qr">
        <button type="button" class="qr qr-grande" id="qr-actual" data-boleto="${r.id}" aria-label="Ver QR en grande"><span class="cod">${codigo(r)}</span></button>
        <div><b style="font-size:14px">Presenta este QR al llegar</b><br><span class="ine-txt">${ic("tarjeta")}Muestra tu INE</span><br><b>Llega 15 minutos antes (${hhmm(minDe(r.hora) - 15)}).</b><br>Ahí te asignamos sala y solo te cobramos.<br>${quienes}${extras ? `<br>Extras: ${extras}` : ""}${textoCanjes(r) ? `<br>Canjeado con monedas: ${esc(textoCanjes(r))}` : ""}<br><b style="font-size:18px">Total ${dinero(r.total)}</b><br><small style="font-weight:700">${codigo(r)} · toca el QR para verlo grande</small></div>
      </div>
    </div>
    ${resumenSeleccionHTML(r)}
    ${botonWallet(r)}
    <div style="margin-top:12px"><button class="cta gris rojo-txt" data-cancelar="${r.id}">Cancelar reserva</button></div>
    ${resto.length ? `<div class="lbl" style="margin-top:24px">Próximas</div>` + resto.map(filaReserva).join("") : ""}`;
  dibujarQR($("#qr-actual"), textoQR(r));
}
function duracion(r) {
  const base = Number(paquete(r.paquete_id)?.duracion_min || 0);
  const extra = (r.extras || []).reduce((a, x) => a + Number(E.extras.find((y) => y.id === x.id)?.minutos || 0) * Number(x.cantidad || 0), 0);
  return { base, extra, total: base + extra };
}
const textoDuracion = (r) => { const d = duracion(r); return `${d.total} min${d.extra ? ` (${d.base} + ${d.extra} extra)` : ""}`; };
const horario = (r) => `${r.hora} – ${hhmm(minDe(r.hora) + duracion(r).total)}`;
// ---------- Objetos rotos (el cliente anota, recepción confirma) ----------
const TIPOS_ROTOS = [
  ["vidrio", "Vidrio", "botella", "Botellas, vasos, frascos"],
  ["ceramica", "Cerámica", "plato", "Platos, tazas, macetas"],
  ["electronicos", "Electrónicos", "teclado", "Teclados, impresoras, teléfonos"],
  ["pantallas", "Pantallas", "tele", "Televisiones y monitores"],
  ["muebles", "Muebles", "silla", "Sillas, mesas, cajones"],
  ["otros", "Otros", "caja", "Lo que no entra arriba"],
];
function topeRotos(r) {
  const p = paquete(r.paquete_id) || {};
  let t = Number(p.objetos || 0) + 3;
  [...(r.extras || []), ...(r.canjes || [])].forEach((x) => { const d = E.extras.find((y) => y.id === x.id) || x; t += Number(d.objetos || 0) * Number(x.cantidad || 0); });
  return t;
}
const sumaRotos = (o) => Object.values(o || {}).reduce((t, n) => t + Number(n || 0), 0);
// Sesiones pagadas de los últimos 30 días que todavía no anotas
const porAnotar = () => E.mias.filter((r) => terminada(r) && r.pagado && !r.rotos_estado && r.fecha >= sumarDias(iso(), -30));
function estadoRotos(r) {
  if (r.rotos_estado === "confirmado") return `<div class="hist-rotos ok">${ic("check")}<span>Rompiste <b>${r.rotos_total}</b> objetos · confirmado</span></div>`;
  if (r.rotos_estado === "pendiente") return `<div class="hist-rotos espera">${ic("reloj-arena")}<span><b>${r.rotos_total}</b> objetos anotados · recepción los está revisando</span></div>`;
  if (terminada(r) && r.pagado) return `<button type="button" class="hist-rotos anotar" data-anotar="${r.id}">${ic("martillo")}<span>Anota lo que rompiste y gana tus logros</span>${ic("flecha")}</button>`;
  return "";
}
function filaReserva(r) {
  const p = paquete(r.paquete_id);
  return `<div class="hist-caja"><div class="hist"><div><b>${esc(p?.nombre || "Paquete")}</b><small>${fechaCorta(r.fecha)} · ${esc(r.hora)} · ${duracion(r).total} min · ${r.personas} persona${r.personas > 1 ? "s" : ""} · ${dinero(r.total)}</small></div>${etiquetaEstado(r)}</div>${estadoRotos(r)}</div>`;
}
let rotosVer = null;
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-anotar]");
  if (b) { rotosVer = Number(b.dataset.anotar); abrir("rotos"); }
});
function pintarHistorial() {
  const lista = pasadas();
  $("#sub-historial").innerHTML = lista.length
    ? `<div class="lbl" style="margin-top:4px">Historial</div>` + lista.map(filaReserva).join("")
    : `<div class="vacio">${ic("reloj-arena")}<p>Aquí aparecerán tus sesiones pasadas.</p></div>`;
}
// ---------- Menores de 18: el tutor firma la carta responsiva EN PERSONA ----------
const avisoMenorHTML = () => `<div class="llega-antes menor-aviso">${ic("escudo")}<span><b>Ven con tu mamá, papá o tutor</b>Como eres menor de 18, tu mamá, papá o tutor tiene que venir contigo a firmar la carta responsiva en recepción y traer su INE. Sin su firma no puedes entrar.</span></div>`;
// Al reservar, un menor tiene que leer el aviso y tocar "Entendido" antes de confirmar
function hojaAvisoMenor() {
  abrirHoja(`<h3 class="anton hoja-tit">Eres menor de edad</h3>${avisoMenorHTML()}
    <button type="button" class="cta" id="menor-ok" style="margin-top:16px">Entendido, iré con mi tutor</button>
    <button type="button" class="cta gris" data-cerrar-hoja style="margin-top:10px">Cancelar</button>`, (h) => {
    $("#menor-ok", h).addEventListener("click", () => { E.avisoMenorOk = true; cerrarHoja(); confirmar(); });
  });
}

// Lo que ve recepción al escanear el QR (con la cámara de cualquier celular)
function textoQR(r) {
  const p = paquete(r.paquete_id);
  const extras = (r.extras || []).map((x) => `${x.nombre || "Extra"} x${x.cantidad}${tallasDeExtra(x)}`).join(", ");
  return [
    `KRSH RAGE ROOM · ${codigo(r)}`,
    `Nombre: ${r.nombre || meta().nombre || E.user?.email || ""}`,
    `Tel: ${r.telefono || meta().telefono || ""}`,
    `Día: ${fechaCorta(r.fecha)} · ${r.hora}`,
    `Paquete: ${p?.nombre || "Paquete"} · ${textoDuracion(r)} · ${r.personas} persona${r.personas > 1 ? "s" : ""}`,
    (r.acompanantes || []).length ? `Con: ${r.acompanantes.join(", ")}` : "",
    extras ? `Extras: ${extras}` : "",
    ...textoTallas(r).map((t, i) => (i ? "  " : "Tallas: ") + t),
    r.menor ? `MENOR DE EDAD (${r.menor.edad}): su tutor firma la carta responsiva en recepción` : "",
    "Pedir INE",
    textoCanjes(r) ? `Canjeado con monedas: ${textoCanjes(r)}` : "",
    `Total a cobrar: ${dinero(r.total)}`,
  ].filter(Boolean).join("\n");
}
async function dibujarQR(el, texto) {
  try {
    const mod = await import("./qr.js");
    const qrcode = mod.default || mod;
    const q = qrcode(0, "M");
    q.addData(texto);
    q.make();
    el.innerHTML = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
  } catch (e) {
    console.warn("QR no disponible", e);
  }
}
document.addEventListener("click", async (e) => {
  const sIr = e.target.closest("[data-sub-ir]");
  if (sIr) { cambiarSub(sIr.dataset.subIr); return; }
  const c = e.target.closest("[data-cancelar]");
  if (!c) return;
  if (!confirm("¿Seguro que quieres cancelar esta reserva?")) return;
  c.disabled = true;
  const { error } = await sb.from("reservas").update({ estado: "cancelada" }).eq("id", Number(c.dataset.cancelar));
  if (error) { toast(errorEnEspanol(error), "mal"); c.disabled = false; return; }
  toast("Reserva cancelada");
  await Promise.all([cargarOcupacion(), cargarMias()]);
  pintarTodo();
});

// =====================================================
//  LOGROS (estilo Xbox)
// =====================================================
const NIVELES = [[0, "Novato"], [100, "Rompeplatos"], [250, "Destructor"], [500, "Demoledor"], [1000, "Huracán"], [2000, "Apocalipsis"], [4000, "Leyenda"]];
const LOGROS = [
  // [categoría, id, ícono, nombre, descripción, puntos, función(acumulado) → valor, meta, secreto]
  // ---- Objetos rotos
  ["Objetos rotos", "obj1", "martillo", "Primer golpe", "Rompe tu primer objeto", 10, (a) => a.objetos, 1],
  ["Objetos rotos", "obj25", "botella", "Calentando el brazo", "Rompe 25 objetos", 15, (a) => a.objetos, 25],
  ["Objetos rotos", "obj50", "botella", "Rompe 50", "Rompe 50 objetos", 25, (a) => a.objetos, 50],
  ["Objetos rotos", "obj100", "diana", "Centenario", "Rompe 100 objetos", 50, (a) => a.objetos, 100],
  ["Objetos rotos", "obj250", "caja", "Demoledor", "Rompe 250 objetos", 100, (a) => a.objetos, 250],
  ["Objetos rotos", "obj500", "caja", "Bola de demolición", "Rompe 500 objetos", 150, (a) => a.objetos, 500],
  ["Objetos rotos", "obj1000", "calavera", "Leyenda de la destrucción", "Rompe 1,000 objetos", 250, (a) => a.objetos, 1000],
  ["Objetos rotos", "obj2500", "calavera", "Terremoto", "Rompe 2,500 objetos", 400, (a) => a.objetos, 2500],
  ["Objetos rotos", "obj5000", "corona", "Fin del mundo", "Rompe 5,000 objetos", 750, (a) => a.objetos, 5000],
  ["Objetos rotos", "ses30", "rayo", "Sesión explosiva", "Rompe 30 objetos o más en una sola visita", 50, (a) => a.maxObjSesion, 30],
  // ---- Horas de furia
  ["Horas de furia", "h1", "reloj-arena", "Calentando", "Acumula 1 hora destruyendo", 15, (a) => a.minutos / 60, 1],
  ["Horas de furia", "h2", "reloj-arena", "Doble hora", "Acumula 2 horas", 25, (a) => a.minutos / 60, 2],
  ["Horas de furia", "h5", "reloj-arena", "Sin parar", "Acumula 5 horas", 50, (a) => a.minutos / 60, 5],
  ["Horas de furia", "h10", "reloj-arena", "Maratón de furia", "Acumula 10 horas", 100, (a) => a.minutos / 60, 10],
  ["Horas de furia", "h25", "reloj-arena", "Inquilino", "Acumula 25 horas", 200, (a) => a.minutos / 60, 25],
  ["Horas de furia", "h50", "reloj-arena", "Vives aquí", "Acumula 50 horas", 350, (a) => a.minutos / 60, 50],
  ["Horas de furia", "h100", "corona", "Cien horas de furia", "Acumula 100 horas", 600, (a) => a.minutos / 60, 100],
  ["Horas de furia", "larga", "reloj", "Sesión larga", "Una visita de 40 minutos o más", 40, (a) => a.maxMinSesion, 40],
  // ---- Reservas
  ["Reservas", "r1", "boleto", "Bienvenido a KRSH", "Completa tu primera sesión", 10, (a) => a.reservas, 1],
  ["Reservas", "r3", "boleto", "Le agarraste el gusto", "Completa 3 sesiones", 25, (a) => a.reservas, 3],
  ["Reservas", "r5", "boleto", "Cliente frecuente", "Completa 5 sesiones", 50, (a) => a.reservas, 5],
  ["Reservas", "r10", "boleto", "Ya eres de la casa", "Completa 10 sesiones", 100, (a) => a.reservas, 10],
  ["Reservas", "r25", "corona", "Socio fundador", "Completa 25 sesiones", 250, (a) => a.reservas, 25],
  ["Reservas", "r50", "corona", "Medio centenar", "Completa 50 sesiones", 400, (a) => a.reservas, 50],
  ["Reservas", "r100", "corona", "Leyenda KRSH", "Completa 100 sesiones", 800, (a) => a.reservas, 100],
  // ---- Rachas
  ["Rachas", "s2", "fuego", "Encendido", "Ven 2 semanas seguidas", 25, (a) => a.mejorSemanas, 2],
  ["Rachas", "s3", "fuego", "Tres al hilo", "Ven 3 semanas seguidas", 40, (a) => a.mejorSemanas, 3],
  ["Rachas", "s4", "fuego", "En llamas", "Ven 4 semanas seguidas", 75, (a) => a.mejorSemanas, 4],
  ["Rachas", "s8", "fuego", "Imparable", "Ven 8 semanas seguidas", 150, (a) => a.mejorSemanas, 8],
  ["Rachas", "s12", "fuego", "Tres meses de fuego", "Ven 12 semanas seguidas", 250, (a) => a.mejorSemanas, 12],
  ["Rachas", "s26", "fuego", "Medio año sin fallar", "Ven 26 semanas seguidas", 500, (a) => a.mejorSemanas, 26],
  ["Rachas", "m3", "rayo", "Volcán", "Ven 3 meses seguidos sin faltar", 300, (a) => a.mejorMeses, 3],
  ["Rachas", "m6", "rayo", "Erupción", "Ven 6 meses seguidos sin faltar", 450, (a) => a.mejorMeses, 6],
  ["Rachas", "m12", "corona", "Todo el año", "Ven 12 meses seguidos sin faltar", 900, (a) => a.mejorMeses, 12],
  // ---- Paquetes
  ["Paquetes", "pfirst", "martillo", "Primer quiebre", "Vive First Break", 10, (a) => a.pFirst, 1],
  ["Paquetes", "pdouble", "personas", "Doble daño", "Vive Double Damage", 15, (a) => a.pDouble, 1],
  ["Paquetes", "ptotal", "rayo", "Caos total", "Vive Total Chaos", 20, (a) => a.pTotal, 1],
  ["Paquetes", "pfull", "calavera", "Destrucción completa", "Vive Full Destruction", 25, (a) => a.pFull, 1],
  ["Paquetes", "vip", "corona", "VIP", "Vive The VIP Room", 75, (a) => a.vip, 1],
  ["Paquetes", "vip3", "corona", "Cliente platino", "Vive The VIP Room 3 veces", 150, (a) => a.vipVeces, 3],
  ["Paquetes", "ptodos", "estrella", "Coleccionista", "Prueba todos los paquetes", 200, (a) => a.paqDistintos, 5],
  // ---- Extras
  ["Extras", "ex1", "caja", "Con un extra", "Agrega tu primer extra", 10, (a) => a.conExtra, 1],
  ["Extras", "ex10", "caja", "Siempre con extra", "Agrega extras en 10 visitas", 75, (a) => a.conExtra, 10],
  ["Extras", "vidrio", "botella", "Lluvia de vidrio", "Rompe objetos de vidrio extra", 15, (a) => a.vidrio, 1],
  ["Extras", "electro", "chip", "Cortocircuito", "Rompe electrónicos", 25, (a) => a.electro, 1],
  ["Extras", "especial", "estrella", "Pieza de colección", "Rompe un objeto especial", 25, (a) => a.especial, 1],
  ["Extras", "tv", "tele", "Adiós TV", "Rompe una televisión", 50, (a) => a.tv, 1],
  ["Extras", "tv5", "tele", "Apagón", "Rompe 5 televisiones", 150, (a) => a.tvTotal, 5],
  ["Extras", "pintura", "pincel", "Artista", "Haz una sesión de pintura", 25, (a) => a.pintura, 1],
  ["Extras", "tiempo", "reloj", "Cinco minutitos más", "Agrega minutos extra", 15, (a) => a.masTiempo, 1],
  ["Extras", "combo", "dados", "Con todo", "Agrega 3 extras distintos en una visita", 60, (a) => a.maxExtrasSesion, 3],
  ["Extras", "extodos", "estrella", "Probé de todo", "Prueba 6 extras distintos", 150, (a) => a.extrasDistintos, 6],
  // ---- En equipo
  ["En equipo", "solo", "persona", "Lobo solitario", "Ven solo 3 veces", 30, (a) => a.solo, 3],
  ["En equipo", "pareja", "corazon", "Pareja destructiva", "Reserva para 2 personas", 15, (a) => a.pareja, 1],
  ["En equipo", "grupo", "personas", "En equipo", "Reserva con 2 o más amigos", 25, (a) => a.grupo, 1],
  ["En equipo", "escuadron", "escudo", "Escuadrón completo", "Llena una sala con 4 personas", 50, (a) => a.escuadron, 1],
  ["En equipo", "fiesta5", "personas", "El que organiza", "Haz 5 visitas en grupo", 100, (a) => a.sesGrupo, 5],
  ["En equipo", "amigos5", "compartir", "Buena compañía", "Trae a 5 amigos distintos", 50, (a) => a.amigos, 5],
  ["En equipo", "amigos15", "compartir", "Influencer de la furia", "Trae a 15 amigos distintos", 150, (a) => a.amigos, 15],
  // ---- Horarios y días
  ["Horarios y días", "temprano", "sol", "Madrugador", "Ven en el primer horario del día", 15, (a) => a.temprano, 1],
  ["Horarios y días", "noche", "luna", "Nocturno", "Ven en el último horario del día", 15, (a) => a.noche, 1],
  ["Horarios y días", "comida", "reloj", "Hora de la comida", "Ven entre las 14:00 y las 16:00", 10, (a) => a.comida, 1],
  ["Horarios y días", "horas5", "reloj", "A cualquier hora", "Ven en 5 horarios distintos", 50, (a) => a.horarios, 5],
  ["Horarios y días", "viernes", "fuego", "Viernes de furia", "Ven un viernes", 10, (a) => a.viernes, 1],
  ["Horarios y días", "entresemana", "calendario", "Escapada entre semana", "Ven martes, miércoles o jueves", 10, (a) => a.entreSemana, 1],
  ["Horarios y días", "finde5", "calendario", "Rey del fin de semana", "Ven 5 veces en sábado o domingo", 60, (a) => a.findes, 5],
  ["Horarios y días", "semana", "calendario", "Toda la semana", "Ven en los 6 días que abrimos", 120, (a) => a.diasSemana, 6],
  // ---- Fechas especiales
  ["Fechas especiales", "cumple", "pastel", "Cumpleañero", "Ven el día de tu cumpleaños", 50, (a) => a.cumple, 1],
  ["Fechas especiales", "mescumple", "pastel", "Mes de festejo", "Ven en el mes de tu cumpleaños", 20, (a) => a.mesCumple, 1],
  ["Fechas especiales", "anio", "estrella", "Año nuevo, golpe nuevo", "Ven en la primera semana de enero", 40, (a) => a.anioNuevo, 1],
  ["Fechas especiales", "halloween", "calavera", "Noche de brujas", "Ven el 31 de octubre", 40, (a) => a.halloween, 1],
  ["Fechas especiales", "muertos", "calavera", "Día de muertos", "Ven el 1 o 2 de noviembre", 40, (a) => a.muertos, 1],
  ["Fechas especiales", "grito", "megafono", "¡Viva la furia!", "Ven el 15 o 16 de septiembre", 40, (a) => a.grito, 1],
  ["Fechas especiales", "navidad", "estrella", "Navidad furiosa", "Ven entre el 20 y el 31 de diciembre", 40, (a) => a.navidad, 1],
  ["Fechas especiales", "quincena", "moneda", "Día de quincena", "Ven un día 15 o el último del mes", 15, (a) => a.quincena, 1],
  // ---- Inversión
  ["Inversión", "g1000", "moneda", "Primeros mil", "Invierte $1,000 en sesiones", 20, (a) => a.gastado, 1000],
  ["Inversión", "g5000", "moneda", "Buen cliente", "Invierte $5,000 en sesiones", 75, (a) => a.gastado, 5000],
  ["Inversión", "g10000", "moneda", "Inversionista de la furia", "Invierte $10,000 en sesiones", 150, (a) => a.gastado, 10000],
  ["Inversión", "g25000", "corona", "Accionista KRSH", "Invierte $25,000 en sesiones", 400, (a) => a.gastado, 25000],
  // ---- Mi cuenta
  ["Mi cuenta", "cuenta", "usuario", "Ya eres parte", "Crea tu cuenta en KRSH", 5, (a) => a.cuenta, 1],
  ["Mi cuenta", "personaje", "casco", "Con estilo", "Crea tu personaje", 15, (a) => a.personaje, 1],
  ["Mi cuenta", "perfil", "lapiz", "Perfil completo", "Llena tu nombre, teléfono y cumpleaños", 15, (a) => a.perfil, 1],
  ["Mi cuenta", "reservo", "boleto", "Ya tengo lugar", "Haz tu primera reserva", 10, (a) => a.reservo, 1],
  ["Mi cuenta", "rapido", "rayo", "Sin perder tiempo", "Ven en tu primera semana de cuenta", 30, (a) => a.primeraSemana, 1],
  ["Mi cuenta", "aniv", "pastel", "Aniversario", "Ven cuando cumplas un año con nosotros", 150, (a) => a.aniversario, 1],
  // ---- Secretos
  ["Secretos", "doble", "rayo", "Doble turno", "Dos sesiones el mismo día", 50, (a) => a.doble, 1, true],
  ["Secretos", "finde", "fuego", "Fin de semana de furia", "Ven sábado y domingo del mismo fin", 50, (a) => a.finde, 1, true],
  ["Secretos", "semanaloca", "fuego", "Semana loca", "Ven 3 veces en la misma semana", 100, (a) => a.maxPorSemana, 3, true],
  ["Secretos", "v13", "calavera", "Viernes 13", "Ven un viernes 13", 75, (a) => a.viernes13, 1, true],
  ["Secretos", "antivalentin", "corazon", "Anti San Valentín", "Ven el 14 de febrero", 75, (a) => a.valentin, 1, true],
  ["Secretos", "regreso", "flecha", "El regreso", "Vuelve después de 3 meses sin venir", 60, (a) => a.regreso, 1, true],
  ["Secretos", "todo", "corona", "Todo incluido", "VIP, 4 personas y una televisión en una visita", 200, (a) => a.todoIncluido, 1, true],
  ["Secretos", "dianoche", "luna", "De sol a luna", "Ven en el primer y en el último horario del mismo día", 80, (a) => a.solALuna, 1, true],
];
function semanaDe(s) { // lunes de esa semana
  const d = deIso(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d);
}
function rachaMax(claves, paso) {
  const orden = [...claves].sort();
  let mejor = 0, cur = 0, prev = null;
  orden.forEach((k) => { cur = prev && paso(prev) === k ? cur + 1 : 1; mejor = Math.max(mejor, cur); prev = k; });
  return mejor;
}
const sigSemana = (k) => sumarDias(k, 7);
const sigMes = (k) => { const [a, m] = k.split("-").map(Number); return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`; };

// ctx = { mias, meta, user } para calcular los de un amigo; sin ctx son los tuyos
function calcularLogros(ctx = null) {
  const mias = ctx ? ctx.mias || [] : E.mias, m = ctx ? ctx.meta || {} : meta(), usr = ctx ? ctx.user : E.user;
  // Solo cuentan las sesiones que recepción marcó como pagadas (sí viniste)
  const hechas = mias.filter((r) => terminada(r) && r.pagado).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const nac = m.nacimiento ? m.nacimiento.slice(5, 10) : null;
  const ceros = ("objetos minutos reservas grupo tv vip cumple pintura temprano noche doble finde mejorSemanas mejorMeses gastado " +
    "maxObjSesion maxMinSesion pFirst pDouble pTotal pFull vipVeces paqDistintos conExtra vidrio electro especial tvTotal masTiempo " +
    "maxExtrasSesion extrasDistintos solo pareja escuadron sesGrupo amigos comida horarios viernes entreSemana findes diasSemana " +
    "mesCumple anioNuevo halloween muertos grito navidad quincena cuenta personaje perfil reservo primeraSemana aniversario " +
    "maxPorSemana viernes13 valentin regreso todoIncluido solALuna").split(" ");
  const a = Object.fromEntries(ceros.map((k) => [k, 0]));
  const semanas = new Set(), meses = new Set(), porDia = {}, porSemana = {}, horasDia = {};
  const paqs = new Set(), tiposExtra = new Set(), amigos = new Set(), horas = new Set(), dias = new Set();
  const desbloqueo = {};
  const revisar = (fecha) => LOGROS.forEach((L) => { if (!desbloqueo[L[1]] && L[6](a) >= L[7]) desbloqueo[L[1]] = fecha; });

  // Cuenta y perfil (fecha: cuando se unió)
  const alta = usr?.created_at ? iso(new Date(usr.created_at)) : iso();
  a.cuenta = usr ? 1 : 0;
  a.personaje = m.personaje ? 1 : 0;
  a.perfil = m.nombre && m.telefono && m.nacimiento ? 1 : 0;
  revisar(alta);
  const primeraReserva = mias.filter((r) => r.estado !== "cancelada").map((r) => (r.created_at ? iso(new Date(r.created_at)) : r.fecha)).sort()[0];
  if (primeraReserva) { a.reservo = 1; revisar(primeraReserva < alta ? alta : primeraReserva); }

  let anterior = null;
  hechas.forEach((r) => {
    const p = paquete(r.paquete_id) || {};
    const nom = (p.nombre || "").toLowerCase();
    const d = deIso(r.fecha), dw = d.getDay(), md = r.fecha.slice(5, 10), dia = d.getDate();
    a.reservas++;
    a.gastado += Number(r.total || 0);
    let obj = Number(p.objetos || 0), min = Number(p.duracion_min || 0), tipos = 0;
    [...(r.extras || []), ...(r.canjes || [])].forEach((x) => {
      const def = E.extras.find((y) => y.id === x.id) || x;
      const n = Number(x.cantidad || 0);
      if (!n) return;
      tipos++;
      tiposExtra.add(def.id ?? def.nombre);
      obj += (def.objetos || 0) * n;
      min += (def.minutos || 0) * n;
      if (def.icono === "tele") { a.tv = 1; a.tvTotal += n; }
      if (def.icono === "pincel") a.pintura = 1;
      if (def.icono === "botella") a.vidrio = 1;
      if (def.icono === "teclado" || def.icono === "chip") a.electro = 1;
      if (def.icono === "estrella") a.especial = 1;
      if (def.icono === "reloj" || def.minutos > 0) a.masTiempo = 1;
    });
    // Objetos: solo lo que recepción confirmó
    obj = r.rotos_estado === "confirmado" ? Number(r.rotos_total || 0) : 0;
    if (r.rotos_estado === "confirmado" && r.rotos) {
      if (r.rotos.vidrio) a.vidrio = 1;
      if (r.rotos.electronicos) a.electro = 1;
      if (r.rotos.pantallas) { a.tv = 1; a.tvTotal += Number(r.rotos.pantallas); }
    }
    a.objetos += obj; a.minutos += min;
    a.maxObjSesion = Math.max(a.maxObjSesion, obj);
    a.maxMinSesion = Math.max(a.maxMinSesion, min);
    if (tipos) a.conExtra++;
    a.maxExtrasSesion = Math.max(a.maxExtrasSesion, tipos);
    a.extrasDistintos = tiposExtra.size;
    // Paquetes
    if (r.paquete_id != null) paqs.add(r.paquete_id);
    a.paqDistintos = paqs.size;
    if (/first/.test(nom)) a.pFirst = 1;
    if (/double/.test(nom)) a.pDouble = 1;
    if (/total/.test(nom)) a.pTotal = 1;
    if (/full/.test(nom)) a.pFull = 1;
    const esVip = /vip/.test(nom);
    if (esVip) { a.vip = 1; a.vipVeces++; }
    // Equipo
    const pers = Number(r.personas || 1);
    if (pers === 1) a.solo++;
    if (pers === 2) a.pareja = 1;
    if (pers >= 3) a.grupo = 1;
    if (pers >= 4) a.escuadron = 1;
    if (pers >= 2) a.sesGrupo++;
    (r.acompanantes || []).forEach((n) => { const k = String(n || "").trim().toLowerCase(); if (k) amigos.add(k); });
    a.amigos = amigos.size;
    if (esVip && pers >= 4 && (r.extras || []).some((x) => (E.extras.find((y) => y.id === x.id) || x).icono === "tele" && x.cantidad > 0)) a.todoIncluido = 1;
    // Horarios y días
    if (r.hora === HORARIOS[0]) a.temprano = 1;
    if (r.hora === HORARIOS.at(-1)) a.noche = 1;
    if (minDe(r.hora) >= 14 * 60 && minDe(r.hora) <= 16 * 60) a.comida = 1;
    horas.add(r.hora); a.horarios = horas.size;
    dias.add(dw); a.diasSemana = dias.size;
    if (dw === 5) a.viernes = 1;
    if (dw >= 2 && dw <= 4) a.entreSemana = 1;
    if (dw === 0 || dw === 6) a.findes++;
    (horasDia[r.fecha] ||= new Set()).add(r.hora);
    if (horasDia[r.fecha].has(HORARIOS[0]) && horasDia[r.fecha].has(HORARIOS.at(-1))) a.solALuna = 1;
    // Fechas especiales
    if (nac && md === nac) a.cumple = 1;
    if (nac && md.slice(0, 2) === nac.slice(0, 2)) a.mesCumple = 1;
    if (md >= "01-01" && md <= "01-07") a.anioNuevo = 1;
    if (md === "10-31") a.halloween = 1;
    if (md === "11-01" || md === "11-02") a.muertos = 1;
    if (md === "09-15" || md === "09-16") a.grito = 1;
    if (md >= "12-20" && md <= "12-31") a.navidad = 1;
    if (md === "02-14") a.valentin = 1;
    if (dw === 5 && dia === 13) a.viernes13 = 1;
    if (dia === 15 || sumarDias(r.fecha, 1).slice(8) === "01") a.quincena = 1;
    // Cuenta
    const diasDesdeAlta = Math.round((d - deIso(alta)) / 864e5);
    if (diasDesdeAlta <= 7) a.primeraSemana = 1;
    if (diasDesdeAlta >= 365) a.aniversario = 1;
    // Secretos
    porDia[r.fecha] = (porDia[r.fecha] || 0) + 1;
    if (porDia[r.fecha] >= 2) a.doble = 1;
    if (dw === 0 && porDia[sumarDias(r.fecha, -1)]) a.finde = 1;
    const sem = semanaDe(r.fecha);
    porSemana[sem] = (porSemana[sem] || 0) + 1;
    a.maxPorSemana = Math.max(a.maxPorSemana, porSemana[sem]);
    if (anterior && (d - deIso(anterior)) / 864e5 >= 90) a.regreso = 1;
    anterior = r.fecha;
    semanas.add(sem);
    meses.add(r.fecha.slice(0, 7));
    a.mejorSemanas = rachaMax(semanas, sigSemana);
    a.mejorMeses = rachaMax(meses, sigMes);
    revisar(r.fecha);
  });
  // Racha actual (cuenta si viniste esta semana o la pasada)
  let actual = 0, k = semanaDe(iso());
  if (!semanas.has(k)) k = sumarDias(k, -7);
  while (semanas.has(k)) { actual++; k = sumarDias(k, -7); }
  const vinoEstaSemana = semanas.has(semanaDe(iso()));
  // "Todo desbloqueado" (lo activa el staff): todos tus logros cuentan, sin llenarte Avisos
  const forzados = {};
  if (!ctx && E.todo) LOGROS.forEach((L) => { if (!desbloqueo[L[1]]) { desbloqueo[L[1]] = alta; forzados[L[1]] = true; } });
  const puntos = LOGROS.filter((L) => desbloqueo[L[1]]).reduce((t, L) => t + L[5], 0);
  const xp = puntos + a.reservas * 10 + a.objetos;
  let nivel = 0;
  NIVELES.forEach(([min], i) => { if (xp >= min) nivel = i; });
  return { a, desbloqueo, forzados, puntos, xp, nivel, racha: actual, vinoEstaSemana };
}

function pintarLogros() {
  const L = calcularLogros();
  const { a } = L;
  const [minN, nombreN] = NIVELES[L.nivel];
  const sig = NIVELES[L.nivel + 1];
  const pct = sig ? Math.round(((L.xp - minN) / (sig[0] - minN)) * 100) : 100;
  const totalPts = LOGROS.reduce((t, x) => t + x[5], 0);
  const nDesb = Object.keys(L.desbloqueo).length;
  const finSemana = sumarDias(semanaDe(iso()), 6);
  const cats = [...new Set(LOGROS.map((x) => x[0]))];
  const f = E.filtroLogros;

  const rt = resumenTemp();
  let html = (E.temp ? `
    <button type="button" class="temp-mini" data-abrir="temporada" data-tp-ir="logros"><span class="tm-ic">${ic("escudo")}</span><span><b>Logros de la Temporada Héroes</b><small>${LOGROS_TEMPORADA.filter((x) => x[4](rt) >= x[5]).length} de ${LOGROS_TEMPORADA.length} desbloqueados</small></span>${ic("flecha")}</button>` : "") + `
    <div class="card lvl">
      <p class="muted">Tu nivel de furia</p>
      <span class="anton" style="font-size:30px">Nivel ${L.nivel + 1} · ${nombreN}</span>
      <div class="xp"><i style="width:${pct}%"></i></div>
      <div class="fila"><span class="muted">${L.xp} / ${sig ? sig[0] : L.xp} XP</span><span class="muted">${sig ? `Siguiente: <b style="color:var(--amarillo)">${sig[1]}</b>` : "¡Nivel máximo!"}</span></div>
      <div class="score">
        <div><small>Puntos de logro</small><b>${L.puntos}<span> / ${totalPts.toLocaleString(locale())}</span></b></div>
        <div><small>Desbloqueados</small><b>${nDesb}<span> / ${LOGROS.length}</span></b></div>
      </div>
    </div>
    <div class="stats4">
      <div class="st"><b>${(a.minutos / 60).toFixed(1).replace(".0", "")} h</b><small>Horas</small></div>
      <div class="st"><b>${a.reservas}</b><small>Sesiones</small></div>
      <div class="st"><b>${a.objetos}</b><small>Objetos</small></div>
      <div class="st"><b>${L.racha}</b><small>Semanas de racha</small></div>
    </div>
    <div class="card racha">
      <div class="fila"><span>${ic("fuego")}Racha de ${L.racha} semana${L.racha === 1 ? "" : "s"}</span><span class="muted">Mejor: ${a.mejorSemanas}</span></div>
      <div class="semanas">${Array.from({ length: 8 }, (_, i) => `<i class="${i < L.racha ? "on" : i === L.racha && !L.vinoEstaSemana ? "nx" : ""}"></i>`).join("")}</div>
      <p class="muted chico">${L.racha === 0 ? "Ven esta semana para empezar tu racha." : L.vinoEstaSemana ? "¡Ya viniste esta semana! Regresa la próxima para seguir." : `Ven antes del ${fechaCorta(finSemana)} para no perder tu racha.`}</p>
    </div>
    <div class="filt">
      <button data-filtro="todos" class="${f === "todos" ? "on" : ""}">Todos</button>
      <button data-filtro="si" class="${f === "si" ? "on" : ""}">Desbloqueados</button>
      <button data-filtro="no" class="${f === "no" ? "on" : ""}">Por lograr</button>
    </div>
    <div class="filt cats">
      <button data-cat="todas" class="${E.catLogros === "todas" ? "on" : ""}">Todas</button>
      ${cats.map((c) => `<button data-cat="${esc(c)}" class="${E.catLogros === c ? "on" : ""}">${esc(c)}</button>`).join("")}
    </div>`;

  cats.filter((c) => E.catLogros === "todas" || E.catLogros === c).forEach((cat) => {
    const items = LOGROS.filter((x) => x[0] === cat).filter((x) => f === "todos" || (f === "si") === !!L.desbloqueo[x[1]]);
    if (!items.length) return;
    const total = LOGROS.filter((x) => x[0] === cat);
    html += `<h2 class="h2">${cat}<span class="cuenta">${total.filter((x) => L.desbloqueo[x[1]]).length} / ${total.length}</span></h2>`;
    items.forEach(([, id, icono, nombre, desc, pts, fn, meta_, secreto]) => {
      const d = L.desbloqueo[id];
      if (secreto && !d) {
        html += `<div class="ach sec"><div class="ai">${ic("candado")}</div><div class="at"><b>Logro secreto</b><small>Sigue rompiendo para descubrirlo</small></div><span class="pts">?? pts</span></div>`;
        return;
      }
      if (d) {
        html += `<div class="ach on"><div class="ai">${ic(icoLogro(id, icono))}</div><div class="at"><b>${nombre}</b><small>${desc}</small><small class="dt">Desbloqueado · ${fechaCorta(d)}</small></div><span class="pts">${pts} pts</span></div>`;
      } else {
        const v = Math.min(fn(L.a), meta_);
        const vTxt = Number.isInteger(v) ? v : v.toFixed(1);
        html += `<div class="ach"><div class="ai">${ic(icoLogro(id, icono))}</div><div class="at"><b>${nombre}</b><small>${desc}</small><div class="pb"><i style="width:${Math.round((v / meta_) * 100)}%"></i></div><small class="dt">${vTxt} / ${meta_.toLocaleString(locale())}</small></div><span class="pts">${pts} pts</span></div>`;
      }
    });
  });
  html += `<p class="muted chico" style="margin-top:12px">Los logros se cuentan cuando termina cada sesión.</p>`;
  $("#logros-cont").innerHTML = html;
}
$("#logros-cont").addEventListener("click", (e) => {
  const b = e.target.closest("[data-filtro]");
  if (b) { E.filtroLogros = b.dataset.filtro; pintarLogros(); return; }
  const c = e.target.closest("[data-cat]");
  if (c) { E.catLogros = c.dataset.cat; pintarLogros(); c.scrollIntoView?.({ inline: "center", block: "nearest", behavior: "smooth" }); }
});

// =====================================================
//  AVISOS
// =====================================================
function leerVisto() { try { return localStorage.getItem("krsh-avisos-visto") || ""; } catch { return ""; } }
function marcarAvisosVistos() {
  try { localStorage.setItem("krsh-avisos-visto", new Date().toISOString()); } catch {}
  $("#nav-avisos").classList.remove("punto");
}
function listaAvisos() {
  const out = [];
  const hoy = iso();
  proximas().forEach((r) => {
    const p = paquete(r.paquete_id)?.nombre || "tu sesión";
    const cuando = `${fechaCorta(r.fecha)} · ${r.hora}`;
    if (r.estado === "confirmada") out.push({ icono: "check", titulo: "Tu reserva está confirmada", texto: `${p}: ${cuando}. Llega 15 minutos antes.`, fecha: r.created_at });
    else out.push({ icono: "boleto", titulo: "Recibimos tu reserva", texto: `${p}: ${cuando}. Te confirmamos pronto.`, fecha: r.created_at });
    if (r.fecha === hoy || r.fecha === sumarDias(hoy, 1)) out.push({ icono: "alarma", titulo: r.fecha === hoy ? "¡Hoy es tu sesión!" : "Tu sesión es mañana", texto: `${p} a las ${r.hora}.`, fecha: new Date().toISOString() });
  });
  const L = calcularLogros();
  LOGROS.forEach((x) => { const d = L.desbloqueo[x[1]]; if (d && !L.forzados?.[x[1]]) out.push({ icono: "medalla", titulo: `Nuevo logro: ${x[3]}`, texto: `${x[4]}. +${x[5]} pts`, fecha: d + "T23:00:00" }); });
  if (L.racha > 0 && !L.vinoEstaSemana) out.push({ icono: "fuego", titulo: "No pierdas tu racha", texto: `Llevas ${L.racha} semana${L.racha > 1 ? "s" : ""} seguidas. Ven antes del domingo.`, fecha: new Date().toISOString() });
  (E.solicitudes || []).forEach((s) => {
    const n = s.nombre || "Alguien";
    if (s.tipo === "recibida" && s.estado === "pendiente") out.push({ icono: "persona-mas", pj: s.personaje, titulo: `${n} te mandó solicitud de amistad`, texto: "Acéptala para que aparezcan como amigos.", fecha: s.fecha,
      acciones: `<div class="nt-acc"><button type="button" class="mini-cta" data-aceptar-sol="${s.id}">Aceptar</button><button type="button" class="mini-cta gris" data-rechazar-sol="${s.id}">Rechazar</button></div>` });
    else if (s.tipo === "enviada" && s.estado === "aceptada") out.push({ icono: "personas", pj: s.personaje, titulo: `${n} aceptó tu solicitud`, texto: "Ya son amigos en KRSH. Invítale a tu próxima reserva.", fecha: s.fecha });
    else if (s.tipo === "recibida" && s.estado === "aceptada") out.push({ icono: "personas", pj: s.personaje, titulo: `Aceptaste a ${n}`, texto: "Ya son amigos en KRSH.", fecha: s.fecha });
  });
  E.monedasMov.forEach((m) => {
    const tipo = m.tipo || "staff";
    if (tipo === "canje") out.push({ icono: "moneda", titulo: `Canjeaste ${-m.cantidad} monedas`, texto: (m.motivo || "").replace(/^Canje: /, "") || "Recompensas KRSH.", fecha: m.created_at });
    else if (tipo === "tienda") out.push({ icono: "candado", titulo: `Desbloqueaste ${(m.motivo || "").replace(/^Personaje: /, "")}`, texto: `Para tu personaje. −${-m.cantidad} monedas.`, fecha: m.created_at });
    else if (tipo === "devolucion") out.push({ icono: "moneda", titulo: `Te regresamos ${m.cantidad} monedas`, texto: m.motivo || "Por cancelar tu reserva.", fecha: m.created_at });
    else out.push(m.cantidad > 0
      ? { icono: "moneda", titulo: `Recibiste ${m.cantidad} monedas KRSH`, texto: m.motivo || "Regalo del equipo KRSH.", fecha: m.created_at }
      : { icono: "moneda", titulo: `Se ajustaron tus monedas: ${m.cantidad}`, texto: m.motivo || "Ajuste del equipo KRSH.", fecha: m.created_at });
  });
  (E.mem?.eventos || []).forEach((v) => out.push({ icono: "corona", titulo: v.titulo, texto: v.texto || "", fecha: v.created_at }));
  E.avisos.forEach((a) => out.push({ icono: "megafono", titulo: a.titulo, texto: a.texto || "", fecha: a.created_at }));
  return out.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}
function haceCuanto(f) {
  const ms = Date.now() - new Date(f).getTime();
  if (ms < 0 || ms < 6e4) return "Ahora";
  const m = Math.floor(ms / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return m < 60 ? `Hace ${m} min` : h < 24 ? `Hace ${h} h` : d < 7 ? `Hace ${d} día${d > 1 ? "s" : ""}` : new Date(f).toLocaleDateString(locale(), { day: "numeric", month: "short" });
}
const TIPO_AVISO = { check: "confirmacion", boleto: "confirmacion", alarma: "recordatorio", medalla: "logros", fuego: "racha", megafono: "promos", "persona-mas": "amigos", personas: "amigos", corona: "membresia" };
function pintarAvisos() {
  const n = notif();
  const lista = listaAvisos().filter((a) => n[TIPO_AVISO[a.icono]] !== false);
  const visto = leerVisto();
  $("#avisos-cont").innerHTML = lista.length
    ? lista.map((a) => `<div class="nt ${!visto || a.fecha > visto ? "nuevo" : ""}"><div class="ic ${a.pj ? "pj-ic" : ""}">${a.pj ? personajeSVG(a.pj) : ic(a.icono)}</div><div><b>${esc(a.titulo)}</b><p>${esc(a.texto)}</p>${a.acciones || ""}<small>${haceCuanto(a.fecha)}</small></div></div>`).join("")
    : `<div class="vacio">${ic("campana")}<p>No tienes avisos por ahora.</p></div>`;
  const hayNuevos = lista.some((a) => !visto || a.fecha > visto);
  $("#nav-avisos").classList.toggle("punto", hayNuevos && tabActual !== "avisos");
}

// =====================================================
//  PERFIL
// =====================================================
const tienePersonaje = () => !!meta().personaje;
// Avatar: el personaje si ya lo creó; si no, su inicial
function avatarHTML() {
  if (tienePersonaje()) return personajeSVG(meta().personaje);
  return `<span class="inicial">${esc((meta().nombre || E.user?.email || "?").trim()[0].toUpperCase())}</span>`;
}
const fila = (accion, icono, texto, sub = "", extra = "") =>
  `<button class="fila-opt" data-abrir="${accion}" ${extra}><span class="fo-ic">${ic(icono)}</span><span class="fo-t">${texto}${sub ? `<small>${sub}</small>` : ""}</span>${ic("flecha")}</button>`;

function pintarPerfil() {
  const m = meta(), L = calcularLogros();
  const puntos = misMonedas();
  const mv = memViva();
  $("#perfil-cont").innerHTML = (mv ? `
    <div class="mc mc-${colorMem(mv)} mc-perfil">${fondoMem("width:44%;left:48%;top:3%")}
      <div class="prof">
        <button class="avatar grande" data-abrir="personaje" aria-label="Editar personaje">${avatarHTML()}<span class="lapiz">${ic("lapiz")}</span></button>
        <div class="prof-txt"><div class="name">${esc(m.nombre || "Sin nombre")}</div>
          <div class="mc-sub" style="font-size:14px">${esc(m.personaje?.nombre || m.telefono || "")}</div>
          <span class="tag">Nivel ${L.nivel + 1} · ${NIVELES[L.nivel][1]}</span></div>
        <button class="gear" data-abrir="configuracion" aria-label="Configuración">${ic("engrane")}</button>
      </div>
      ${tienePersonaje() ? "" : `<button class="aviso-pj" data-abrir="personaje">${ic("casco")}<span><b>Crea tu personaje</b><small>Elige máscara, casco, ropa y arma.</small></span>${ic("flecha")}</button>`}
      <button type="button" class="mc-fila-plan" data-abrir="suscripciones"><b class="anton mc-plan">${esc(mv.config.nombre)}</b>${chipMem(mv)}</button>
      <span class="mc-raya"></span>
      <div class="info">${ic("pastel")}Fecha de nacimiento: <b>${m.nacimiento ? fechaLarga(m.nacimiento) : "—"}</b></div>
      <div class="info">${ic("calendario")}Te uniste el: <b>${fechaLarga(iso(new Date(E.user.created_at)))}</b></div>
      <div class="info">${ic("correo")}<b>${esc(E.user.email)}</b></div>
    </div>` : `
    <div class="card vidrio-card">
      <div class="prof">
        <button class="avatar grande" data-abrir="personaje" aria-label="Editar personaje">${avatarHTML()}<span class="lapiz">${ic("lapiz")}</span></button>
        <div class="prof-txt"><div class="name">${esc(m.nombre || "Sin nombre")}</div>
          <div class="muted" style="font-size:14px">${esc(m.personaje?.nombre || m.telefono || "")}</div>
          <span class="tag">Nivel ${L.nivel + 1} · ${NIVELES[L.nivel][1]}</span></div>
        <button class="gear" data-abrir="configuracion" aria-label="Configuración">${ic("engrane")}</button>
      </div>
      ${tienePersonaje() ? "" : `<button class="aviso-pj" data-abrir="personaje">${ic("casco")}<span><b>Crea tu personaje</b><small>Elige máscara, casco, ropa y arma.</small></span>${ic("flecha")}</button>`}
      <div class="linea"></div>
      <div class="info">${ic("pastel")}Fecha de nacimiento: <b>${m.nacimiento ? fechaLarga(m.nacimiento) : "—"}</b></div>
      <div class="info">${ic("calendario")}Te uniste el: <b>${fechaLarga(iso(new Date(E.user.created_at)))}</b></div>
      <div class="info">${ic("correo")}<b>${esc(E.user.email)}</b></div>
    </div>`) + `
    <div class="card vidrio-card monedas-card" data-abrir="monedas" role="button" tabindex="0" style="margin-top:12px">
      <div class="puntos">
        <div><p class="muted">Tus monedas KRSH</p><div class="num"><span class="moneda">${ic("moneda")}</span>${puntos}</div></div>
        <div style="text-align:right"><p class="muted">Sesiones</p><p class="anton" style="font-size:26px">${L.a.reservas}</p></div>
      </div>
      <p class="muted" style="margin-top:6px">Ganas 1 moneda por cada $20 de tus sesiones${regalosDelStaff() > 0 ? `, más ${regalosDelStaff()} de regalo del equipo` : ""}. Cámbialas por objetos al reservar.</p>
      <div class="ver-hist"><span>${ic("reloj")}Ver historial de monedas</span>${ic("flecha")}</div>
    </div>
    ${E.temp ? `<p class="grupo-tit">Temporada</p>
    <div class="grupo">${fila("temporada", "escudo", TEMPORADA.nombre, `${diasTemp()} de 30 premios · ${resumenTemp().disfraces} de ${Object.keys(DISFRACES).length} disfraces`)}</div>` : ""}
    <p class="grupo-tit">Amigos</p>
    <div class="amigos-acc">
      <button type="button" class="btn-agregar" data-abrir="encontrar">${ic("persona-mas")}Agregar amigos</button>
      <button type="button" class="btn-qr-mio" data-qr-mio aria-label="Mi código QR">${ic("qr")}</button>
    </div>
    <div class="grupo">
      ${fila("amigos", "personas", "Mis amigos", solicitudesNuevas().length ? `<span class="sol-pend">${solicitudesNuevas().length === 1 ? "1 solicitud nueva" : `${solicitudesNuevas().length} solicitudes nuevas`}</span>` : "Tus amigos y con quién has venido a romper")}
    </div>
    ${E.esAdmin && !esNativo ? `<p class="grupo-tit">Staff</p>
    <div class="grupo">
      <a class="fila-opt" href="admin.html" data-reemplazar style="text-decoration:none;color:inherit"><span class="fo-ic">${ic("qr")}</span><span class="fo-t">Panel de staff<small>Escanear QR, salas y cobros</small></span>${ic("flecha")}</a>
    </div>` : ""}
    <p class="grupo-tit">KRSH</p>
    <div class="grupo">
      ${fila("terminos", "documento", "Términos y condiciones")}
      ${fila("reglas", "escudo", "Reglamento y seguridad")}
      ${fila("conoce", "mundo", "Conoce KRSH")}
      <a class="fila-opt" href="privacidad.html" style="text-decoration:none;color:inherit"><span class="fo-ic">${ic("candado")}</span><span class="fo-t">Aviso de privacidad<small>Qué datos usamos y cómo borrarlos</small></span>${ic("flecha")}</a>
    </div>
    <button class="btn-salir" id="btn-salir">${ic("salir")}Cerrar sesión</button>`;
}

// =====================================================
//  AMIGOS: enlace personal, código QR y agregar
// =====================================================
let miCodigo = null;
let amigoPendiente = new URLSearchParams(location.search).get("amigo");
if (amigoPendiente) { try { localStorage.setItem("krsh-amigo", amigoPendiente); } catch {} }
async function codigoAmigo() {
  if (miCodigo) return miCodigo;
  const { data, error } = await sb.rpc("mi_codigo_amigo");
  if (error || !data) throw error || new Error("sin código");
  return (miCodigo = data);
}
const enlaceAmigo = (c) => urlSitio(`app.html?amigo=${c}`);
const textoInvita = () => `Agrégame como amigo en KRSH Rage Room y vamos a romper cosas juntos:`;
// QR con cuadritos redondeados (se lee bien con cualquier cámara), esquinas redondeadas y hueco al centro para el personaje
async function qrSVG(texto) {
  const qrcode = (await import("./qr.js")).default;
  const q = qrcode(0, "H"); q.addData(texto); q.make();
  const n = q.getModuleCount();
  let c = Math.round(n * 0.3); if ((n - c) % 2) c++;
  const h0 = (n - c) / 2, h1 = h0 + c;
  const ojo = (x, y) => x < 8 && y < 8 || x >= n - 8 && y < 8 || x < 8 && y >= n - 8;
  let puntos = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!q.isDark(y, x) || ojo(x, y) || (x >= h0 && x < h1 && y >= h0 && y < h1)) continue;
    puntos += `<rect x="${x + 0.05}" y="${y + 0.05}" width="0.9" height="0.9" rx="0.32"/>`;
  }
  const esquina = (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.8" style="fill:none;stroke:currentColor;stroke-width:1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9"/>`;
  return { svg: `<svg class="qr-svg" viewBox="-1 -1 ${n + 2} ${n + 2}" fill="currentColor">${puntos}${esquina(0, 0)}${esquina(n - 7, 0)}${esquina(0, n - 7)}</svg>`, centro: c / (n + 2) };
}
async function mostrarMiQR() {
  let codigo;
  try { codigo = await codigoAmigo(); } catch { toast("No se pudo crear tu código. Revisa tu conexión.", "mal"); return; }
  const url = enlaceAmigo(codigo), m = meta();
  const { svg, centro } = await qrSVG(url);
  const fondo = document.createElement("div");
  fondo.className = "qr-fondo";
  fondo.innerHTML = `<div class="qr-card" role="dialog" aria-label="Mi código QR">
    <button type="button" class="qr-x" data-cerrar-qr aria-label="Cerrar">${ic("cerrar")}</button>
    <h3>${esc(m.nombre || "Mi código")}</h3>
    <p class="muted">${esc(m.personaje?.nombre || "Escanéame para ser amigos")}</p>
    <div class="qr-caja">${svg}<span class="qr-pj" style="--t:${(centro * 100).toFixed(1)}%">${avatarHTML()}</span></div>
    <img class="qr-logo" src="img/logo-app.png" alt="KRSH Rage Room">
    <div class="qr-acc">
      <button type="button" data-compartir-amigo><span>${ic("compartir")}</span>Compartir</button>
      <button type="button" data-copiar-amigo><span>${ic("enlace")}</span>Copiar enlace</button>
      <button type="button" data-wapp-amigo><span>${ic("chat")}</span>WhatsApp</button>
    </div>
  </div>`;
  document.body.appendChild(fondo);
  requestAnimationFrame(() => fondo.classList.add("ver"));
  const cerrar = () => { fondo.classList.remove("ver"); setTimeout(() => fondo.remove(), 300); };
  fondo.addEventListener("click", (e) => { if (e.target === fondo || e.target.closest("[data-cerrar-qr]")) cerrar(); });
}
async function compartirEnlace(modo) {
  let codigo;
  try { codigo = await codigoAmigo(); } catch { toast("No se pudo crear tu enlace. Revisa tu conexión.", "mal"); return; }
  const url = enlaceAmigo(codigo), texto = textoInvita();
  const wapp = () => { location.href = `https://wa.me/?text=${encodeURIComponent(texto + " " + url)}`; };
  if (modo === "wapp") return wapp();
  if (modo === "copiar") {
    try { await navigator.clipboard.writeText(url); toast("Enlace copiado. Pégalo donde quieras."); } catch { toast(url); }
    return;
  }
  if (navigator.share) { try { await navigator.share({ title: "KRSH Rage Room", text: texto, url }); } catch {} return; }
  wapp();
}
async function agregarAmigo(args, boton) {
  if (boton) boton.disabled = true;
  const { data, error } = await sb.rpc("agregar_amigo", args);
  if (error) { if (boton) boton.disabled = false; toast(/propio/.test(error.message) ? "Ese es tu propio enlace." : "No se pudo agregar. Intenta otra vez.", "mal"); return null; }
  return data?.[0] || null;
}
// ¿Qué botón le toca a esta persona?  amigos | enviada | recibida | null
function estadoAmigo(id, amigos) {
  if (amigos?.has(id)) return "amigos";
  return (E.solicitudes || []).find((s) => s.id === id && s.estado === "pendiente")?.tipo || null;
}
function botonAmigo(id, estado) {
  if (estado === "amigos") return `<span class="ya">${ic("check")}Amigos</span>`;
  if (estado === "enviada") return `<button type="button" class="mini-cta gris" data-cancelar-sol="${id}">Solicitud enviada</button>`;
  if (estado === "recibida") return `<button type="button" class="mini-cta" data-aceptar-sol="${id}">Agregar también</button>`;
  return `<button type="button" class="mini-cta" data-agregar-id="${id}">Agregar</button>`;
}
// Solicitudes que te mandaron (con Aceptar / Rechazar) y las que tú mandaste
function bloqueSolicitudes() {
  const rec = solicitudesNuevas();
  const env = (E.solicitudes || []).filter((s) => s.tipo === "enviada" && s.estado === "pendiente");
  if (!rec.length && !env.length) return "";
  return `${rec.length ? `<p class="grupo-tit" style="margin:4px 4px 8px">Solicitudes · ${rec.length}</p>
    <div class="grupo sol-lista">${rec.map((s) => `<div class="sol-fila"><span class="am-av grande">${personajeSVG(s.personaje)}</span>
      <span class="fo-t">${esc(s.nombre || "Alguien")}<small>Quiere ser tu amigo · ${haceCuanto(s.fecha)}</small></span>
      <span class="sol-acc"><button type="button" class="mini-cta" data-aceptar-sol="${s.id}">Aceptar</button><button type="button" class="sol-no" data-rechazar-sol="${s.id}" aria-label="Rechazar">${ic("cerrar")}</button></span></div>`).join("")}</div>` : ""}
    ${env.length ? `<p class="grupo-tit" style="margin:${rec.length ? 18 : 4}px 4px 8px">Enviadas · ${env.length}</p>
    <div class="grupo sol-lista">${env.map((s) => `<div class="sol-fila"><span class="am-av grande">${personajeSVG(s.personaje)}</span>
      <span class="fo-t">${esc(s.nombre || "Alguien")}<small>Esperando que acepte</small></span>
      ${botonAmigo(s.id, "enviada")}</div>`).join("")}</div>` : ""}
    <div style="height:18px"></div>`;
}
// Vuelve a pintar lo que tenga que ver con amigos
async function refrescarAmigos() {
  await cargarSolicitudes();
  ["amigos", "encontrar"].forEach((n) => {
    const el = $(`.pant[data-pantalla="${n}"]`);
    if (!el || el.dataset.saliendo) return;
    $(".sub-cuerpo", el).innerHTML = PANTALLAS[n].html();
    PANTALLAS[n].montar?.(el);
  });
  pintarAvisos();
  pintarPerfil();
}
// App de iPhone: un enlace de KRSH (ej. invitación de amigo) abre la app directo
alAbrirEnlace((u) => {
  // krsh://reservar (widget y Actividad en Vivo)
  if (u.protocol === "krsh:") { if (E.user && TABS.includes(u.host)) ir(u.host); return; }
  const c = u.searchParams.get("amigo");
  if (!c) return;
  amigoPendiente = c;
  try { localStorage.setItem("krsh-amigo", c); } catch {}
  if (E.user) agregarPendiente();
});
// App de iPhone: al tocar una notificación, abrimos la pestaña que corresponde
alTocarAviso((d) => {
  if (!E.user) return;
  const tag = String(d.tag || "");
  ir(/^(reserva|recordatorio)/.test(tag) ? "reservar" : /^sol-/.test(tag) ? "perfil" : "avisos");
});
async function agregarPendiente() {
  let c = amigoPendiente;
  try { c = c || localStorage.getItem("krsh-amigo"); localStorage.removeItem("krsh-amigo"); } catch {}
  amigoPendiente = null;
  if (!c) return;
  const a = await agregarAmigo({ p_codigo: c });
  if (!a) return;
  await refrescarAmigos();
  const amigos = a.estado === "amigos";
  abrirHoja(`<div class="ya-amigos"><span class="am-av xl">${avatarHTML()}</span><span class="ya-ic ${amigos ? "" : "gris"}">${ic(amigos ? "personas" : "persona-mas")}</span><span class="am-av xl">${personajeSVG(a.personaje)}</span></div>
    <h3 class="anton" style="text-align:center">${amigos ? "Ya son amigos" : "Solicitud enviada"}</h3>
    <p class="muted" style="text-align:center">${amigos ? `Tú y ${esc(a.nombre || "tu amigo")} ya aparecen en Amigos. Ya pueden reservar juntos.`
      : `Cuando ${esc(a.nombre || "tu amigo")} la acepte, serán amigos. Te avisamos en Avisos.`}</p>
    <button type="button" class="cta" data-cerrar-hoja data-abrir="amigos" style="margin-top:14px">${amigos ? "Ver mis amigos" : "Listo"}</button>`);
}
document.addEventListener("click", async (e) => {
  if (e.target.closest("[data-qr-mio]")) return mostrarMiQR();
  if (e.target.closest("[data-compartir-amigo]")) return compartirEnlace("compartir");
  if (e.target.closest("[data-copiar-amigo]")) return compartirEnlace("copiar");
  if (e.target.closest("[data-wapp-amigo]")) return compartirEnlace("wapp");
  const ag = e.target.closest("[data-agregar-id]");
  if (ag) {
    const a = await agregarAmigo({ p_id: ag.dataset.agregarId }, ag);
    if (!a) return;
    if (a.estado !== "amigos") E.solicitudes = [{ id: a.id, nombre: a.nombre, personaje: a.personaje, tipo: "enviada", estado: "pendiente", fecha: new Date().toISOString() }, ...(E.solicitudes || []).filter((s) => s.id !== a.id)];
    $$(`[data-agregar-id="${a.id}"]`).forEach((b) => (b.outerHTML = botonAmigo(a.id, a.estado === "amigos" ? "amigos" : "enviada")));
    toast(a.estado === "amigos" ? `Tú y ${a.nombre || "tu amigo"} ya son amigos.` : `Solicitud enviada a ${a.nombre || "tu amigo"}.`);
    refrescarAmigos();
    return;
  }
  const ac = e.target.closest("[data-aceptar-sol], [data-rechazar-sol]");
  if (ac) {
    const si = !!ac.dataset.aceptarSol, id = ac.dataset.aceptarSol || ac.dataset.rechazarSol;
    const s = (E.solicitudes || []).find((x) => x.id === id);
    ac.disabled = true;
    const { error } = await sb.rpc("responder_solicitud", { p_de: id, p_aceptar: si });
    if (error) { ac.disabled = false; toast("No se pudo. Intenta otra vez.", "mal"); return; }
    if (navigator.vibrate) navigator.vibrate(20);
    toast(si ? `Tú y ${s?.nombre || "tu amigo"} ya son amigos.` : "Solicitud rechazada.");
    refrescarAmigos();
    return;
  }
  const cs = e.target.closest("[data-cancelar-sol]");
  if (cs) {
    const id = cs.dataset.cancelarSol, s = (E.solicitudes || []).find((x) => x.id === id);
    abrirHoja(`<h3 class="anton" style="text-align:center">¿Cancelar la solicitud?</h3>
      <p class="muted" style="text-align:center">${esc(s?.nombre || "Esta persona")} todavía no la acepta. Si la cancelas, ya no le aparece.</p>
      <button type="button" class="cta gris rojo-txt" id="si-cancelar-sol" style="margin-top:14px">Cancelar solicitud</button>
      <button type="button" class="cta gris" data-cerrar-hoja style="margin-top:10px">Dejarla</button>`, (h) => {
      $("#si-cancelar-sol", h).addEventListener("click", async () => {
        await sb.rpc("cancelar_solicitud", { p_para: id });
        cerrarHoja(); toast("Solicitud cancelada."); refrescarAmigos();
      });
    });
    return;
  }
  const ox = e.target.closest("[data-ocultar-sug]");
  if (ox) {
    const id = ox.dataset.ocultarSug;
    try { const o = JSON.parse(localStorage.getItem("krsh-sug-ocultas") || "[]"); o.push(id); localStorage.setItem("krsh-sug-ocultas", JSON.stringify(o.slice(-100))); } catch {}
    $(`[data-sug-card="${id}"]`)?.remove();
  }
});

// =====================================================
//  PANTALLAS QUE ENTRAN COMO EN iPHONE (empujar / regresar)
// =====================================================
const pila = $("#pila");
const CURVA = "cubic-bezier(.32,.72,0,1)";   // la curva que usa iOS
const DUR = 340;
const pantallasAbiertas = () => $$(".pant", pila).filter((s) => !s.dataset.saliendo);
const debajoDe = (el) => { const s = pantallasAbiertas(); const i = s.indexOf(el); return i > 0 ? s[i - 1] : $("#paneles"); };

// f = 0 → pantalla de arriba en su lugar; f = 1 → fuera, a la derecha
const velo = (arriba) => arriba.previousElementSibling?.classList.contains("velo") ? arriba.previousElementSibling : null;
function poner(arriba, abajo, f) {
  arriba.style.transform = f >= 1 ? "translateX(100%)" : `translate3d(${f * 100}%,0,0)`;
  abajo.style.transform = f >= 1 ? "" : `translate3d(${(f - 1) * 30}%,0,0)`;
  const v = velo(arriba); if (v) v.style.opacity = String(0.5 * (1 - f));
}
function animar(arriba, abajo, f0, f1, dur = DUR) {
  const k = (f) => ({ a: `translate3d(${f * 100}%,0,0)`, b: `translate3d(${(f - 1) * 30}%,0,0)`, o: 0.5 * (1 - f) });
  const A = k(f0), B = k(f1);
  poner(arriba, abajo, f1);
  const op = { duration: dur, easing: CURVA };
  abajo.animate([{ transform: A.b }, { transform: B.b }], op);
  velo(arriba)?.animate([{ opacity: A.o }, { opacity: B.o }], op);
  return arriba.animate([{ transform: A.a }, { transform: B.a }], op).finished.catch(() => {});
}

function abrir(nombre) {
  const P = PANTALLAS[nombre];
  if (!P) return;
  const abajo = pantallasAbiertas().at(-1) || $("#paneles");
  const el = document.createElement("section");
  el.className = "pant";
  const v = document.createElement("div"); v.className = "velo"; pila.appendChild(v);
  el.dataset.pantalla = nombre;
  el.innerHTML = `<header class="sub-top"><button class="atras" data-atras aria-label="Regresar">${ic("atras")}</button><h2>${P.titulo}</h2><span class="sub-der">${P.derecha || ""}</span></header>
    <div class="sub-cuerpo ${P.clase || ""}">${P.html()}</div>`;
  pila.appendChild(el);
  const cuerpo = $(".sub-cuerpo", el);
  cuerpo.addEventListener("scroll", () => el.classList.toggle("vidrio", cuerpo.scrollTop > 4), { passive: true });
  P.montar?.(el);
  animar(el, abajo, 1, 0);
}
async function atras(desde = null, dur = DUR) {
  const s = pantallasAbiertas();
  const el = s.at(-1);
  if (!el) return;
  el.dataset.saliendo = "1";
  const abajo = s.length > 1 ? s[s.length - 2] : $("#paneles");
  await animar(el, abajo, desde ?? 0, 1, dur);
  velo(el)?.remove();
  el.remove();
  if (abajo.id === "paneles") { abajo.style.transform = ""; }
}
async function cerrarTodo() {
  const s = pantallasAbiertas();
  if (!s.length) return;
  s.slice(0, -1).forEach((x) => { velo(x)?.remove(); x.remove(); });
  await atras();
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-abrir]");
  if (a) { abrir(a.dataset.abrir); return; }
  if (e.target.closest("[data-atras]")) atras();
});

// Deslizar desde la orilla izquierda para regresar (como iPhone)
let arrastre = null;
pila.addEventListener("pointerdown", (e) => {
  const el = e.target.closest(".pant");
  if (!el || el !== pantallasAbiertas().at(-1)) return;
  const r = el.getBoundingClientRect();
  if (e.clientX - r.left > 36) return;
  // Todavía no "agarramos" la pantalla: esperamos a ver si el dedo se mueve hacia la derecha
  arrastre = { el, abajo: debajoDe(el), x0: e.clientX, y0: e.clientY, w: r.width, t: performance.now(), f: 0, v: 0, id: e.pointerId, activo: false };
});
pila.addEventListener("pointermove", (e) => {
  if (!arrastre || e.pointerId !== arrastre.id) return;
  const dx = e.clientX - arrastre.x0, dy = e.clientY - arrastre.y0;
  if (!arrastre.activo) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > dx) { arrastre = null; return; }
    if (dx < 8) return;
    arrastre.activo = true;
    arrastre.el.setPointerCapture(e.pointerId);
    arrastre.el.classList.add("arrastrando");
  }
  const f = Math.max(0, Math.min(1, dx / arrastre.w));
  const ahora = performance.now();
  arrastre.v = (f - arrastre.f) / Math.max(1, ahora - arrastre.t);
  arrastre.f = f; arrastre.t = ahora;
  poner(arrastre.el, arrastre.abajo, f);
});
function soltar(e) {
  if (!arrastre || e.pointerId !== arrastre.id) return;
  const { el, abajo, f, v, activo } = arrastre;
  arrastre = null;
  if (!activo) return;
  el.classList.remove("arrastrando");
  if (f > 0.35 || v > 0.0015) atras(f, Math.max(160, DUR * (1 - f)));
  else animar(el, abajo, f, 0, 240);
}
pila.addEventListener("pointerup", soltar);
pila.addEventListener("pointercancel", soltar);

// Ir entre la app y el panel de staff sin dejar "atrás" (el gesto de regresar no salta de uno a otro)
document.addEventListener("click", (e) => { const a = e.target.closest("a[data-reemplazar]"); if (a) { e.preventDefault(); location.replace(a.href); } });
// Hoja que sube desde abajo
const hoja = $("#hoja"), hojaFondo = $("#hoja-fondo");
function abrirHoja(html, montar) {
  hoja.classList.remove("hoja-permiso");
  hoja.innerHTML = `<div class="hoja-asa"></div>${html}`;
  hoja.classList.add("abierta"); hojaFondo.classList.add("abierta");
  montar?.(hoja);
}
function cerrarHoja() { hoja.classList.remove("abierta"); hojaFondo.classList.remove("abierta"); }
hojaFondo.addEventListener("click", cerrarHoja);
document.addEventListener("click", (e) => { if (e.target.closest("[data-cerrar-hoja]")) cerrarHoja(); });

// ---------- Notificación de prueba: manda una y dice qué falta si no llega ----------
async function probarPush(btn) {
  const caja = $("#push-diag");
  const decir = (ok, titulo, texto, tecnico = "") => {
    caja.hidden = false;
    caja.className = `push-diag ${ok ? "ok" : "mal"}`;
    caja.innerHTML = `${ic(ok ? "check" : "alarma")}<div><b>${titulo}</b><p>${texto}</p>${tecnico ? `<small>${esc(tecnico)}</small>` : ""}</div>`;
  };
  btn.disabled = true; btn.lastChild.textContent = "Mandando…";
  const fin = () => { btn.disabled = false; btn.lastChild.textContent = "Mandarme una notificación de prueba"; };
  // 1) Registra este celular en tu cuenta (por si se borró o quedó en otra cuenta)
  const est = await estadoPush();
  if (est === "instalar") { fin(); return decir(false, "Primero agrega KRSH a tu inicio", "En Safari toca Compartir → Agregar a inicio, y abre la app desde ese ícono."); }
  if (est === "bloqueado") { fin(); return decir(false, "Las notificaciones están bloqueadas", "Ajustes del iPhone → Notificaciones → KRSH → Permitir notificaciones."); }
  try { await activarPush({ nueva: !!btn.dataset.nueva }); }
  catch (err) { fin(); return decir(false, "No se pudo registrar este celular", errorPush(err), String(err?.message || err)); }
  delete btn.dataset.nueva;
  $("#push-sw")?.dispatchEvent(new Event("krsh-repintar"));
  const { data, error } = await sb.rpc("probar_push");
  if (error) { fin(); return decir(false, "Falta un SQL", "Corre supabase-avisos-push.sql en Supabase (viene en la carpeta 1-correr-ahora).", error.message); }
  if (data?.problema === "sin_secreto") { fin(); return decir(false, "Falta un SQL", "Corre supabase-notificaciones.sql en Supabase."); }
  if (!data?.llamada) { fin(); return decir(false, "No se pudo llamar a la función", "Revisa que pg_net esté activado (Database → Extensions → pg_net)."); }
  let r = null;
  for (let i = 0; i < 10 && !r; i++) { await new Promise((ok) => setTimeout(ok, 1000)); r = (await sb.rpc("resultado_push", { p_llamada: data.llamada })).data; }
  fin();
  const sinCel = !data.celulares;
  if (!r) return decir(false, "La función no contestó", "Espera un minuto y vuelve a probar.");
  const txt = r.respuesta || r.error || "";
  const tec = `${r.status ?? "sin estado"} ${txt}`.slice(0, 220);
  if (r.status === 404) return decir(false, "La función enviar-push no está subida", "Supabase → Edge Functions → crea una función llamada exactamente enviar-push y pega el archivo index.ts nuevo.", tec);
  if (r.status === 401) return decir(false, "La clave secreta no coincide", "En Supabase → Edge Functions → enviar-push → apaga Verify JWT. Y revisa que el Secret KRSH_SECRETO sea igual al de las instrucciones.", tec);
  if (r.status === 400 && /tipo desconocido/.test(txt)) return decir(false, "La función enviar-push es la versión vieja", "Vuelve a pegar el index.ts nuevo en Supabase → Edge Functions → enviar-push → Deploy.", tec);
  if (/FALTAN_APNS/.test(txt)) return decir(false, "Faltan las claves de Apple Push", "Supabase → Edge Functions → Secrets: agrega APNS_KEY, APNS_KEY_ID y APNS_TEAM_ID (vienen en la guía de la App Store).", tec);
  if (/FALTAN_VAPID/.test(txt)) return decir(false, "Faltan las claves VAPID", "Supabase → Edge Functions → Secrets: agrega VAPID_PUBLICA y VAPID_PRIVADA (vienen en las instrucciones).", tec);
  if (r.status !== 200) return decir(false, "La función tuvo un error", "Mándale captura a Claude.", tec);
  let j = {}; try { j = JSON.parse(txt); } catch {}
  if (j.bd) return decir(false, "La función no puede leer tu base de datos", "Tu celular sí quedó guardado, pero la función enviar-push no lo puede ver. Sigue el paso \"Llave secreta\" de las instrucciones 2.0.21 (Supabase → Edge Functions → Secrets → KRSH_LLAVE_SECRETA).", tec);
  if (Number(j.version) < 4 && !sinCel && !j.intentadas) return decir(false, "Falta subir la función enviar-push nueva", `Tu celular sí quedó guardado (${data.celulares}), pero la función vieja no lo encuentra. Pega el index.ts de la versión 2.0.21 en Supabase → Edge Functions → enviar-push → Deploy.`, tec);
  if (j.enviadas > 0) return decir(true, "¡Listo! Se mandó la prueba", `Debe salirte en unos segundos. Si no sale, revisa que tu iPhone no esté en No molestar o Enfoque.`, tec);
  if (sinCel || !j.intentadas) { btn.dataset.nueva = "1"; return decir(false, "Este celular no quedó registrado", "Vuelve a tocar el botón de prueba: lo registramos desde cero. Si sigue saliendo esto, mándale captura a Claude.", tec); }
  if ((j.fallas || []).some((f) => /^(404|410)/.test(f))) { btn.dataset.nueva = "1"; return decir(false, "Apple dio de baja este registro", "Vuelve a tocar el botón de prueba: lo registramos desde cero.", tec); }
  if ((j.fallas || []).some((f) => /^40[03]/.test(f))) { btn.dataset.nueva = "1"; return decir(false, "Las claves no coinciden", "Vuelve a tocar el botón de prueba (registramos el celular con la clave nueva). Si sigue, revisa que VAPID_PUBLICA y VAPID_PRIVADA en Secrets sean exactas.", tec); }
  return decir(false, "Apple o Google no aceptaron la notificación", "Mándale captura a Claude.", tec);
}
document.addEventListener("click", (e) => { const b = e.target.closest("#push-prueba"); if (b && !b.disabled) probarPush(b); });

// =====================================================
//  CONTENIDO DE CADA PANTALLA
// =====================================================
// Idioma: Automático (el del celular), Español o English
const NOMBRE_IDIOMA = { auto: () => (idiomaActual() === "en" ? "Automatic (English)" : "Automático (Español)"), es: () => "Español", en: () => "English" };
const textoAuto = () => idiomaActual() === "en" ? "Same as your phone · now English" : "Como tu celular · ahora Español";
alCambiarIdioma(() => {
  if (!E.user || $("#app").hidden) return;
  pintarTodo();
  const sub = $('.pant [data-abrir="idioma"] small'); if (sub) sub.textContent = NOMBRE_IDIOMA[idiomaGuardado()]();
  const auto = $(".idi-cel"); if (auto) auto.textContent = textoAuto();
});

const NOTIF = [
  ["recordatorio", "Recordatorio de mi reserva", "Una hora antes de tu sesión."],
  ["confirmacion", "Mis reservas", "Cuando reservas y si tu reserva cambia."],
  ["logros", "Logros nuevos", "Cuando desbloqueas un logro o subes de nivel."],
  ["racha", "Racha semanal", "Te avisamos antes de perder tu racha."],
  ["promos", "Promociones", "Descuentos, paquetes nuevos y eventos."],
  ["amigos", "Amigos", "Cuando te mandan solicitud y cuando la aceptan."],
  ["membresia", "Membresía", "Pagos, renovaciones, accesos y cambios de tu membresía."],
];
const NOTIF_STAFF = ["staff", "Nuevas reservas (staff)", "Te avisamos cada vez que alguien reserva."];
const notif = () => ({ recordatorio: true, confirmacion: true, logros: true, racha: true, promos: true, staff: true, amigos: true, membresia: true, ...(meta().notif || {}) });

// =====================================================
//  NOTIFICACIONES PUSH (en iPhone: solo con la app agregada a inicio, iOS 16.4+)
// =====================================================
const esApple = esIOS || /Macintosh/.test(navigator.userAgent);
const enInicio = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
const pushPosible = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
let swReg = null;
async function registrarSW() {
  if (esNativo || !("serviceWorker" in navigator)) return null;
  try { swReg = await navigator.serviceWorker.register("sw.js"); return swReg; } catch { return null; }
}
registrarSW();
async function suscripcionActual() {
  if (!pushPosible()) return null;
  const reg = swReg || (await navigator.serviceWorker.getRegistration());
  return reg ? reg.pushManager.getSubscription() : null;
}
// "on" = activadas en este celular · "off" = no · "bloqueado" = las negó en Ajustes · "instalar" = falta agregar a inicio · "no" = este navegador no puede
// En la app de iPhone se usan las notificaciones de Apple (APNs), no las de Safari
const PUSH_NATIVO = "krsh-push-nativo";
const tokenGuardado = () => { try { return localStorage.getItem(PUSH_NATIVO) || ""; } catch { return ""; } };
async function estadoPush() {
  if (esNativo) {
    const p = await permisoPush().catch(() => "prompt");
    if (p === "denied") return "bloqueado";
    return p === "granted" && tokenGuardado() ? "on" : "off";
  }
  if (!pushPosible()) return esIOS && !enInicio() ? "instalar" : "no";
  if (Notification.permission === "denied") return "bloqueado";
  try { return (await suscripcionActual()) && Notification.permission === "granted" ? "on" : "off"; } catch { return "off"; }
}
function b64aBytes(b) {
  const s = atob((b + "=".repeat((4 - (b.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
// ¿El celular se registró con la clave de ahora? (si se registró con una vieja, Apple rechaza los avisos)
function mismaClave(sub) {
  try {
    const k = sub?.options?.applicationServerKey;
    if (!k) return true;
    const a = new Uint8Array(k), b = b64aBytes(VAPID_PUBLICA);
    return a.length === b.length && a.every((x, i) => x === b[i]);
  } catch { return true; }
}
async function activarPush({ nueva = false } = {}) {
  if (esNativo) {
    const token = await tokenPush();
    // "apns:" marca que es un iPhone con la app; la función enviar-push lo manda por Apple Push
    const { error } = await sb.rpc("guardar_suscripcion", { p_endpoint: "apns:" + token, p_p256dh: "apns", p_auth: "produccion", p_prefs: notif() });
    if (error) throw error;
    try { localStorage.setItem(PUSH_NATIVO, token); } catch {}
    return "apns:" + token;
  }
  if (!pushPosible()) throw new Error(esIOS ? "INSTALAR" : "NO_SOPORTA");
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") throw new Error("SIN_PERMISO");
  if (!swReg) await registrarSW();
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && (nueva || !mismaClave(sub))) { try { await sub.unsubscribe(); } catch {} sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aBytes(VAPID_PUBLICA) });
  const j = sub.toJSON();
  const { error } = await sb.rpc("guardar_suscripcion", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_prefs: notif() });
  if (error) throw error;
  return j.endpoint;
}
async function desactivarPush() {
  if (esNativo) {
    const t = tokenGuardado();
    if (t) await sb.rpc("quitar_suscripcion", { p_endpoint: "apns:" + t });
    try { localStorage.removeItem(PUSH_NATIVO); } catch {}
    await apagarPush();
    return;
  }
  const sub = await suscripcionActual();
  if (!sub) return;
  await sb.rpc("quitar_suscripcion", { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}
function errorPush(e) {
  const m = String(e?.message || e);
  if (m === "INSTALAR") return "Primero agrega KRSH a tu pantalla de inicio.";
  if (m === "SIN_PERMISO") return "No diste permiso. Puedes activarlo en Ajustes del iPhone → Notificaciones → KRSH.";
  if (m === "NO_SOPORTA") return "Este navegador no puede recibir notificaciones.";
  if (m === "SIN_RESPUESTA" || m === "REGISTRO") return "Apple no respondió. Revisa tu conexión e intenta de nuevo.";
  return "No se pudieron activar. Intenta de nuevo.";
}
// Si cambió de cuenta en este celular, el celular pasa a la cuenta nueva
async function sincronizarPush() {
  try {
    if (esNativo) { if (tokenGuardado() && (await permisoPush()) === "granted") await activarPush(); return; }
    if (pushPosible() && Notification.permission === "granted" && (await suscripcionActual())) await activarPush();
  } catch {}
}

// =====================================================
//  APPLE WALLET (el botón sale cuando ya está activado en Supabase)
// =====================================================
let walletListo = false;
async function revisarWallet() {
  if (!esApple) return;
  if (esNativo && !(await walletDisponible())) return;
  try {
    const r = await fetch(WALLET_URL + "?estado=1", { cache: "no-store" });
    walletListo = r.ok && (await r.json()).listo === true;
  } catch { walletListo = false; }
  if (walletListo && E.user) pintarMis();
}
const botonWallet = (r) => (walletListo && r.estado !== "cancelada"
  ? `<button type="button" class="btn-wallet" data-wallet="${r.id}">${ic("wallet")}<span><small>Agregar a</small>Apple Wallet</span></button>` : "") + botonCalendario(r);
// Agregar la reserva al Calendario del iPhone (solo en la app)
const botonCalendario = (r) => esNativo && r.estado !== "cancelada" && !terminada(r)
  ? `<button type="button" class="cta gris" data-calendario="${r.id}" style="margin-top:10px">${ic("calendario")}Agregar al calendario</button>` : "";
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-calendario]");
  if (!b) return;
  const r = E.mias.find((x) => String(x.id) === b.dataset.calendario);
  if (!r) return;
  const inicio = new Date(`${r.fecha}T${r.hora.padStart(5, "0")}:00`);
  const fin = new Date(inicio.getTime() + MINUTOS_SESION * 60000);
  try {
    await agregarACalendario({
      titulo: `KRSH · ${paquete(r.paquete_id)?.nombre || "Sesión"}`,
      inicio, fin,
      lugar: "KRSH Rage Room",
      notas: `Código ${codigo(r)}. Llega 15 minutos antes (${hhmm(minDe(r.hora) - 15)}) y presenta tu QR en recepción.`,
    });
    vibrar("exito");
  } catch (err) { if (!/CANCEL/i.test(String(err?.message || err))) toast("No se pudo agregar al calendario", "mal"); }
});
// Tarjeta de membresía en Apple Wallet (solo en la app). Si ya estaba, se reemplaza con los accesos al día.
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-wallet-mem]");
  if (!b) return;
  const { data } = await sb.auth.getSession();
  const t = data?.session?.access_token;
  if (!t) { toast("Vuelve a entrar a tu cuenta", "mal"); return; }
  b.classList.add("cargando");
  try {
    const r = await agregarAWallet(`${WALLET_URL}?membresia=1&t=${encodeURIComponent(t)}`);
    vibrar("exito");
    if (r?.yaEstaba) toast("Tu tarjeta en Wallet ya está al día");
  } catch { toast("No se pudo agregar a Wallet. Intenta de nuevo.", "mal"); }
  b.classList.remove("cargando");
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-wallet]");
  if (!b) return;
  b.classList.add("cargando");
  const { data } = await sb.auth.getSession();
  const t = data?.session?.access_token;
  b.classList.remove("cargando");
  if (!t) { toast("Vuelve a entrar a tu cuenta", "mal"); return; }
  const url = `${WALLET_URL}?id=${encodeURIComponent(b.dataset.wallet)}&t=${encodeURIComponent(t)}`;
  // En la app: se agrega sin salir (ventana de Wallet de Apple)
  if (esNativo) {
    b.classList.add("cargando");
    try { await agregarAWallet(url); vibrar("exito"); }
    catch { toast("No se pudo agregar a Wallet. Intenta de nuevo.", "mal"); }
    b.classList.remove("cargando");
    return;
  }
  // Safari abre el pase y muestra "Agregar" (Wallet)
  const a = document.createElement("a");
  a.href = `${WALLET_URL}?id=${encodeURIComponent(b.dataset.wallet)}&t=${encodeURIComponent(t)}`;
  a.target = "_blank";
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
});

// Apariencia: claro, oscuro o automático (como el celular)
const temaGuardado = () => { try { return localStorage.getItem("krsh-tema") || "auto"; } catch { return "auto"; } };
function ponerTema(t) {
  try { localStorage.setItem("krsh-tema", t); } catch {}
  document.documentElement.classList.add("cambiando-tema");
  window.krshTema?.();
  setTimeout(() => document.documentElement.classList.remove("cambiando-tema"), 450);
}

let boletoVer = null;
function verBoleto(r, nuevo = false) { boletoVer = { r, nuevo }; abrir("boleto"); }
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-boleto]");
  if (!b) return;
  const r = E.mias.find((x) => String(x.id) === b.dataset.boleto);
  if (r) verBoleto(r);
});

// =====================================================
//  KRSH MEMBERSHIPS + KRSH CUSTOM
//  Precios, accesos y beneficios vienen de Supabase (se editan en el panel de staff).
//  El precio SIEMPRE lo calcula el servidor (cotizar_membresia); aquí solo se muestra.
// =====================================================
const TERMINOS_SUS = [
  "La membresía es individual e intransferible.",
  "Las sesiones se renuevan cada mes y no se acumulan.",
  "Cada sesión corresponde a una reserva del titular.",
  "Los upgrades se pagan antes de la sesión.",
  "Los acompañantes deben cubrir su participación mediante el paquete correspondiente.",
  "Las reservaciones están sujetas a disponibilidad.",
  "Los descuentos adicionales no se acumulan con otras promociones.",
  "La renovación automática requiere autorización expresa y debe existir una política clara de cancelación.",
];
const POLITICA_CANCELAR = "Puedes cancelar cuando quieras desde aquí. Tu membresía sigue activa hasta el final del mes que ya pagaste y ya no se te vuelve a cobrar. Los accesos que no usaste no se devuelven ni pasan al siguiente mes.";
const ESTADO_MEM = { active: ["Activa", "ok"], pending_payment: ["Pago pendiente", "esp"], past_due: ["Pago atrasado", "mal"], canceled: ["Cancelada", "gris"], expired: ["Vencida", "gris"], suspended: ["En pausa", "mal"] };
const fechaMem = (f) => f ? fechaLarga(String(f).slice(0, 10)) : "—";
const diaSig = (f) => sumarDias(String(f).slice(0, 10), 1);

async function cargarMembresia() {
  if (!E.user) return;
  const [c, t, b, be, p, mia, ev] = await Promise.all([
    sb.from("membresia_config").select("*").maybeSingle(),
    sb.from("membresia_tarifas").select("*").order("accesos"),
    sb.from("membresia_bases").select("*").order("orden"),
    sb.from("membresia_beneficios").select("*").order("orden"),
    sb.from("membresia_planes").select("*").order("orden"),
    sb.rpc("mi_membresia"),
    sb.from("membresia_eventos").select("id,tipo,titulo,texto,created_at").eq("user_id", E.user.id).eq("aviso", true).order("created_at", { ascending: false }).limit(30),
  ]);
  if (c.error || !c.data) { E.mem = null; return; }   // todavía no se corre el SQL de membresías
  E.mem = { config: c.data, tarifas: (t.data || []).filter((x) => x.activo !== false), bases: (b.data || []).filter((x) => x.activo),
    beneficios: (be.data || []).filter((x) => x.activo !== false), planes: (p.data || []).filter((x) => x.activo !== false), mia: mia.data || null, eventos: ev.data || [] };
}
const miMem = () => E.mem?.mia || null;
// La que se muestra como "tu membresía" (viva o cancelada que todavía sirve)
const memViva = () => { const m = miMem(); return m && (["pending_payment", "active", "past_due", "suspended"].includes(m.estado) || (m.estado === "canceled" && m.vigente)) ? m : null; };
const beneficioDe = (id) => E.mem?.beneficios.find((b) => b.id === id);
const precioDePaquete = (nombre) => Number(E.paquetes.find((p) => p.nombre === nombre)?.precio || 0);
function puntosMem(total, extra, base, bens) {
  return [`${total} accesos mensuales${extra ? ` (incluye ${extra} adicional${extra > 1 ? "es" : ""})` : ""}.`,
    `Cada acceso equivale a una experiencia ${base}.`,
    "Usa un acceso en una experiencia superior pagando la diferencia.",
    ...bens.map((b) => b.tipo === "descuento" ? `${b.nombre} en experiencias adicionales.` : `${b.nombre}.`)];
}
const puntosPlan = (p) => puntosMem(p.accesos, 0, p.base, p.beneficios.map(beneficioDe).filter(Boolean));
const puntosConfig = (q) => puntosMem(q.accesos_total, q.extra || 0, q.base, q.beneficios || []);
const precioMes = (n, chico = "/ mes") => `<span class="pl-precio"><b class="anton">${dinero(n)}</b><small>${chico}</small></span>`;
const lista = (pts) => `<ul class="pl-lista">${pts.map((t) => `<li>${ic("check")}<span>${esc(t)}</span></li>`).join("")}</ul>`;

function tarjetaPlan(p, actual) {
  return `
  <div class="plan-card ${p.recomendado ? "reco" : ""}">
    <div class="pl-cab"><b class="pl-nom">${esc(p.nombre)}</b>${actual ? `<span class="pl-tag tuyo">Tu plan</span>` : p.recomendado ? `<span class="pl-tag">Recomendado</span>` : ""}</div>
    ${precioMes(p.precio)}
    ${lista(puntosPlan(p))}
    ${actual ? "" : `<button type="button" class="cta ${p.recomendado ? "" : "gris"}" data-elegir-plan="${esc(p.id)}">Elegir ${esc(p.nombre.replace(/^KRSH /, ""))}</button>`}
  </div>`;
}
const tarjetaCustom = () => E.mem?.config.custom_activo ? `
  <button type="button" class="custom-card" data-armar>
    <span class="cc-tag">KRSH CUSTOM</span>
    <b class="anton">Arma tu membresía</b>
    <span class="cc-txt">Elige cuántos accesos, tu experiencia base y tus beneficios. Ves el precio en vivo.</span>
    <span class="cc-desde">Desde ${dinero(Math.min(...E.mem.tarifas.map((t) => Number(t.precio))))} al mes ${ic("flecha")}</span>
  </button>` : "";

// Qué está eligiendo la persona: { plan, conf, cambio, programar }
let memSel = null;
function elegirMembresia(cambio) {
  const m = memViva();
  const programar = cambio === "programar";
  if (programar) cambio = false;
  return `
    ${programar ? `<p class="muted" style="margin:4px 4px 14px;line-height:1.5">Elige el plan que quieres a partir del ${esc(fechaMem(diaSig(m.periodo_fin)))}. Hasta entonces sigues usando los accesos que te quedan de ${esc(m.config.nombre)}.</p>`
    : cambio ? `<p class="muted" style="margin:4px 4px 14px;line-height:1.5">Elige tu nueva membresía. El cambio se aplica en tu próxima renovación (${esc(fechaMem(diaSig(m.periodo_fin)))}); hasta entonces sigues con la actual.</p>`
      : `<div class="sus-vacia vidrio-card">
          <span class="sus-ic">${ic("corona")}</span>
          <h3 class="anton">Hazte miembro KRSH</h3>
          <p>Accesos cada mes, upgrades pagando solo la diferencia, descuentos y más. Elige un plan o arma el tuyo.</p>
        </div>`}
    ${tarjetaCustom()}
    <p class="grupo-tit">Planes</p>
    ${E.mem.planes.map((x) => tarjetaPlan(x, cambio && m.plan === x.id && !m.config_siguiente)).join("")}
    <p class="muted centro chico" style="margin:14px 8px 0;line-height:1.5">Precios en pesos mexicanos con IVA. Se renueva cada mes hasta que canceles. Los accesos que no uses vencen al terminar el mes.</p>`;
}
document.addEventListener("click", (e) => {
  const pl = e.target.closest("[data-elegir-plan]");
  const enCambio = () => !!e.target.closest('[data-pantalla="cambiar"]');
  const enProgramar = () => !!e.target.closest('[data-pantalla="reactivar"]');
  if (pl) { memSel = { plan: pl.dataset.elegirPlan, conf: null, cambio: enCambio(), programar: enProgramar() }; abrir("suscribir"); return; }
  if (e.target.closest("[data-armar]")) { memSel = { plan: null, conf: null, cambio: enCambio(), programar: enProgramar() }; abrir("custom"); return; }
  if (e.target.closest("[data-cancelar-sus]")) abrirHoja(`
    <h3 class="anton hoja-tit">¿Cancelar tu membresía?</h3>
    <p class="muted" style="line-height:1.5;margin:6px 2px 16px">${POLITICA_CANCELAR}</p>
    <button type="button" class="cta gris rojo-txt" id="si-cancelar-sus">Sí, cancelar</button>
    <button type="button" class="cta" style="margin-top:10px" data-cerrar-hoja>No, seguir con mi membresía</button>`, (h) => {
      $("#si-cancelar-sus", h).addEventListener("click", async (ev) => {
        ev.currentTarget.disabled = true;
        const { error } = await sb.rpc("cancelar_membresia");
        if (error) { toast(errorEnEspanol(error), "mal"); ev.currentTarget.disabled = false; return; }
        cerrarHoja(); await cargarMembresia(); refrescarMembresia(); toast("Cancelaste tu membresía");
      });
    });
});
// Re-pinta la pantalla de membresía y cierra las de encima
async function volverAMembresia() {
  const s = pantallasAbiertas(), i = s.findIndex((x) => x.dataset.pantalla === "suscripciones");
  if (i < 0) return;
  s.slice(i + 1, -1).forEach((x) => { velo(x)?.remove(); x.remove(); });
  refrescarMembresia();
  if (s.length - 1 > i) await atras();
}
function refrescarMembresia() {
  const el = $('.pant[data-pantalla="suscripciones"] .sub-cuerpo');
  if (el) el.innerHTML = PANTALLAS.suscripciones.html();
  const sub = $('.pant [data-abrir="suscripciones"] small');
  if (sub) sub.textContent = subtituloMem();
  pintarAvisos();
  pintarMemInicio();
  pintarPerfil();
}
const subtituloMem = () => { const m = memViva(); return !E.mem ? "Muy pronto" : m ? `${m.config.nombre} · ${ESTADO_MEM[m.estado][0]}` : "Planes y KRSH Custom"; };

// ---------- Pantalla del miembro ----------
function pantallaMiembro(m) {
  const q = m.config, [txtEstado, claseEstado] = ESTADO_MEM[m.estado];
  const total = Number(m.total) || q.accesos_total, disp = Number(m.disponibles) || 0, usados = Number(m.usados) || 0;
  const aviso = {
    pending_payment: ["esp", "reloj", "Falta confirmar tu pago", `Paga ${dinero(m.precio)} en recepción y el staff la activa al momento.${esNativo ? "" : " Muy pronto también con Mercado Pago o Apple Pay."}`],
    past_due: ["mal", "alarma", "No hemos recibido tu pago", `No tienes accesos nuevos hasta que se confirme. Tus beneficios se pausan el ${fechaMem(m.gracia_hasta)}.`],
    suspended: ["mal", "alarma", "Tu membresía está en pausa", "Acércate a recepción para más información."],
    canceled: ["gris", "calendario", "Cancelaste tu membresía", `Ya no se te cobrará. Puedes usar tus accesos hasta el ${fechaMem(m.periodo_fin)}.`],
  }[m.estado];
  const usos = (m.usos || []).slice(0, 8), pagos = (m.pagos || []).slice(0, 8);
  return `
    ${aviso ? `<div class="mem-aviso ${aviso[0]}">${ic(aviso[1])}<span><b>${aviso[2]}</b>${aviso[3]}</span></div>` : ""}
    ${walletListo && esNativo ? `<button type="button" class="btn-wallet" data-wallet-mem="1" style="margin:12px 0">${ic("wallet")}<span><small>Agregar a</small>Apple Wallet</span></button>` : ""}
    ${m.estado === "canceled" ? `<div class="reactivar">
      <span class="ra-ic">${ic("corona")}</span>
      <b class="anton">¿Sigues rompiendo el próximo mes?</b>
      <p>Elige cualquier plan o arma el tuyo. Empieza el ${esc(fechaMem(diaSig(m.periodo_fin)))}, cuando termine tu membresía actual. Hoy no se te cobra nada.</p>
      <button type="button" class="cta" data-abrir="reactivar">Ver todos los planes</button>
    </div>` : ""}
    <div class="sus-actual vidrio-card">
      <div class="sa-cab"><img class="sus-logo" src="img/icono-192.png" alt=""><span class="mem-estado ${claseEstado}">${txtEstado}</span></div>
      <b class="sus-marca">${m.plan ? "KRSH" : "KRSH CUSTOM"}</b>
      <div class="sus-fila"><b class="anton">${esc(q.nombre.replace(/^KRSH /, ""))}</b>${precioMes(m.precio)}</div>
      ${m.estado === "pending_payment" ? "" : `
      <div class="acc-dots">${Array.from({ length: total }, (_, i) => `<i class="${i < total - disp ? "usado" : ""}"></i>`).join("")}</div>
      <p class="acc-txt"><b>${disp} de ${total}</b> accesos disponibles</p>
      <p class="muted chico" style="margin:2px 0 0">${usados} usado${usados === 1 ? "" : "s"} este mes · ${m.estado === "canceled" ? "vencen" : "se renuevan"} el ${esc(fechaMem(m.estado === "canceled" ? m.periodo_fin : diaSig(m.periodo_fin)))}</p>`}
      <div class="sus-datos">
        <div>${ic("boleto")}<span>Cada acceso = una experiencia ${esc(q.base)}</span></div>
        ${q.descuento ? `<div>${ic("estrella")}<span>${q.descuento}% de descuento en experiencias adicionales</span></div>` : ""}
        ${(q.beneficios || []).filter((b) => b.tipo !== "descuento").map((b) => `<div>${ic(b.tipo === "cumpleanos" ? "pastel" : b.tipo === "prioridad" ? "rayo" : "check")}<span>${esc(b.nombre)}</span></div>`).join("")}
        ${m.inicio ? `<div>${ic("calendario")}<span>Miembro desde el ${esc(fechaMem(m.inicio))}</span></div>` : ""}
        ${m.estado === "active" && m.renovacion_auto ? `<div>${ic("tarjeta")}<span>Próximo cobro: ${dinero(m.config_siguiente?.precio ?? m.precio)} el ${esc(fechaMem(diaSig(m.periodo_fin)))}</span></div>` : ""}
      </div>
    </div>
    ${m.config_siguiente ? `<div class="mem-aviso ok">${ic("check")}<span><b>Cambio programado</b>Desde el ${esc(fechaMem(diaSig(m.periodo_fin)))} tendrás ${esc(m.config_siguiente.nombre)}: ${m.config_siguiente.accesos_total} accesos por ${dinero(m.config_siguiente.precio)} al mes.</span></div>` : ""}
    ${m.estado === "active" ? `<button type="button" class="cta gris" style="margin-top:12px" data-abrir="cambiar">Cambiar mi membresía</button>` : ""}
    <p class="grupo-tit">Reservas con tu membresía</p>
    <div class="grupo mem-hist">${usos.length ? usos.map((u) => `
      <div class="mh-fila"><span class="mh-ic">${ic(u.con_acceso ? "boleto" : "estrella")}</span><span class="mh-t"><b>${esc(u.paquete)}</b><small>${esc(fechaCorta(u.fecha))} · ${esc(u.hora)}${u.estado === "cancelada" ? " · cancelada" : ""}</small></span>
        <span class="mh-m">${u.con_acceso ? `<b>1 acceso</b><small>${Number(u.upgrade) ? `+ ${dinero(u.upgrade)} upgrade` : "sin costo extra"}</small>` : `<b>−${dinero(u.descuento)}</b><small>descuento</small>`}</span></div>`).join("")
      : `<p class="muted chico" style="padding:14px">Cuando reserves con tu membresía, aquí aparece cada acceso que uses.</p>`}</div>
    <p class="grupo-tit">Pagos</p>
    <div class="grupo mem-hist">${pagos.length ? pagos.map((p) => `
      <div class="mh-fila"><span class="mh-ic">${ic("tarjeta")}</span><span class="mh-t"><b>${p.estado === "aprobado" ? (p.resultado === "renovada" ? "Renovación" : "Pago") : "Pago rechazado"}</b><small>${esc(fechaMem(p.fecha))} · ${esc(p.proveedor === "recepcion" ? "En recepción" : p.proveedor === "mercadopago" ? "Mercado Pago" : p.proveedor)}</small></span>
        <span class="mh-m"><b class="${p.estado === "aprobado" ? "" : "rojo-txt"}">${dinero(p.monto)}</b></span></div>`).join("")
      : `<p class="muted chico" style="padding:14px">Todavía no hay pagos.</p>`}</div>
    ${["pending_payment", "active", "past_due"].includes(m.estado) ? `<button type="button" class="sus-cancelar" data-cancelar-sus>Cancelar membresía</button>
    <p class="muted chico" style="margin:8px 6px 0;line-height:1.5">${POLITICA_CANCELAR}</p>` : ""}`;
}

// ---------- Configurador KRSH CUSTOM ----------
let cfg = null, cotizacion = null, tCot = 0, nCot = 0;
function cfgInicial() {
  const m = memViva(), q = m?.config;
  if (memSel?.cambio && q && !q.plan) return { accesos: q.accesos, extra: q.extra || 0, base: q.base, beneficios: new Set((q.beneficios || []).map((b) => b.id)) };
  const t = E.mem.tarifas;
  return { accesos: (t[1] || t[0]).accesos, extra: 0, base: E.mem.bases[0]?.paquete || "First Break", beneficios: new Set() };
}
const totalCfg = () => cfg.accesos + cfg.extra;
const confCfg = () => ({ accesos: cfg.accesos, extra: cfg.extra, base: cfg.base, beneficios: [...cfg.beneficios] });
// Actualiza la pantalla sin volver a pintarla (así no parpadea ni salta)
function actualizarCfg(el) {
  const C = E.mem.config, tot = totalCfg();
  cfg.beneficios.forEach((id) => { const b = beneficioDe(id); if (!b || tot < b.min_accesos) cfg.beneficios.delete(id); });
  const bens = [...cfg.beneficios].map(beneficioDe).filter(Boolean);
  $(".cp-chips", el).innerHTML = [`${tot} accesos`, cfg.base, ...bens.map((b) => b.tipo === "descuento" ? `${b.valor}%` : b.nombre)].map((c) => `<span>${esc(c)}</span>`).join("");
  $$("[data-cfg-acc]", el).forEach((b) => b.classList.toggle("on", Number(b.dataset.cfgAcc) === cfg.accesos));
  const ex = $(".cfg-extra", el);
  if (ex) {
    $(".mini b", ex).textContent = cfg.extra;
    $('[data-cfg-extra="-1"]', ex).disabled = cfg.extra <= 0;
    $('[data-cfg-extra="1"]', ex).disabled = cfg.extra >= C.extra_max || tot >= C.max_accesos;
  }
  $$("[data-cfg-base]", el).forEach((b) => b.classList.toggle("on", b.dataset.cfgBase === cfg.base));
  $$("[data-cfg-ben]", el).forEach((btn) => {
    const b = beneficioDe(btn.dataset.cfgBen), bloq = tot < b.min_accesos;
    btn.classList.toggle("on", cfg.beneficios.has(b.id));
    btn.classList.toggle("bloq", bloq);
    btn.disabled = bloq;
    $(".cb-t small", btn).textContent = bloq ? `Desde ${b.min_accesos} accesos al mes` : b.descripcion || "";
    $(".cb-p", btn).innerHTML = `${bloq ? ic("candado") : `+${dinero(b.precio)}`}<i class="sw"></i>`;
  });
  cotizarCfg(el);
}
function pintarCfg(el) {
  const C = E.mem.config, tot = totalCfg();
  // Reglas: quita beneficios que ya no aplican
  cfg.beneficios.forEach((id) => { const b = beneficioDe(id); if (!b || tot < b.min_accesos) cfg.beneficios.delete(id); });
  const bens = [...cfg.beneficios].map(beneficioDe).filter(Boolean);
  const chips = [`${tot} accesos`, cfg.base, ...bens.map((b) => b.tipo === "descuento" ? `${b.valor}%` : b.nombre)];
  $("#cfg", el).innerHTML = `
    <div class="cfg-prev">
      <div class="cp-cab"><span class="cc-tag">KRSH CUSTOM</span><span class="cp-valor" id="cfg-valor"></span></div>
      <div class="cp-precio" id="cfg-precio">${cotizacion?.precio != null ? precioMes(cotizacion.precio) : precioMes(0)}</div>
      <div class="cp-chips">${chips.map((c) => `<span>${esc(c)}</span>`).join("")}</div>
    </div>

    <p class="grupo-tit">Accesos al mes</p>
    <div class="cfg-acc">${E.mem.tarifas.map((t) => `<button type="button" class="${t.accesos === cfg.accesos ? "on" : ""}" data-cfg-acc="${t.accesos}"><b class="anton">${t.accesos}</b><small>${dinero(t.precio)}</small></button>`).join("")}</div>
    ${C.extra_activo && C.extra_max > 0 ? `
    <div class="cfg-extra">
      <span><b>Accesos adicionales</b><small>+${dinero(C.extra_precio)} cada uno al mes · hasta ${C.extra_max}</small></span>
      <span class="mini"><button type="button" data-cfg-extra="-1" ${cfg.extra <= 0 ? "disabled" : ""}>−</button><b>${cfg.extra}</b><button type="button" data-cfg-extra="1" ${cfg.extra >= C.extra_max || tot >= C.max_accesos ? "disabled" : ""}>+</button></span>
    </div>` : ""}

    <p class="grupo-tit">Experiencia base de cada acceso</p>
    <div class="cfg-bases">${E.mem.bases.map((b) => `<button type="button" class="cfg-base ${b.paquete === cfg.base ? "on" : ""}" data-cfg-base="${esc(b.paquete)}">
      <span class="r"></span><span><b>${esc(b.paquete)}</b><small>Vale ${dinero(precioDePaquete(b.paquete))} por acceso${Number(b.recargo_acceso) ? ` · +${dinero(b.recargo_acceso)} por acceso al mes` : ""}</small></span></button>`).join("")}</div>
    <p class="muted chico" style="margin:8px 6px 0">Para una experiencia más grande usas un acceso y pagas solo la diferencia.</p>

    <p class="grupo-tit">Beneficios</p>
    <div class="cfg-bens">${E.mem.beneficios.map((b) => {
      const on = cfg.beneficios.has(b.id), bloq = tot < b.min_accesos;
      return `<button type="button" class="cfg-ben ${on ? "on" : ""} ${bloq ? "bloq" : ""}" data-cfg-ben="${esc(b.id)}" ${bloq ? "disabled" : ""}>
        <span class="cb-ic">${ic(b.tipo === "descuento" ? "estrella" : b.tipo === "prioridad" ? "rayo" : b.tipo === "cumpleanos" ? "pastel" : "check")}</span>
        <span class="cb-t"><b>${esc(b.nombre)}</b><small>${bloq ? `Desde ${b.min_accesos} accesos al mes` : esc(b.descripcion || "")}</small></span>
        <span class="cb-p">${bloq ? ic("candado") : `+${dinero(b.precio)}`}<i class="sw"></i></span>
      </button>`; }).join("")}</div>
    <p class="muted chico" style="margin:8px 6px 0">Solo puedes elegir un descuento.</p>
    <div class="cfg-pie"></div>`;
  cotizarCfg(el);
}
function cotizarCfg(el) {
  clearTimeout(tCot);
  const btn = $("#cfg-seguir", el.closest(".pant"));
  tCot = setTimeout(async () => {
    const n = ++nCot;
    const { data, error } = await sb.rpc("cotizar_membresia", { p_plan: null, p_conf: confCfg() });
    if (n !== nCot) return;
    cotizacion = error || data?.error ? null : data;
    const pr = $("#cfg-precio", el), val = $("#cfg-valor", el), barra = $("#cfg-barra-precio", el.closest(".pant"));
    if (!cotizacion) { if (btn) btn.disabled = true; if (pr) pr.innerHTML = `<span class="rojo-txt">${esc(errorEnEspanol(error || { message: data?.error }))}</span>`; return; }
    if (pr) pr.innerHTML = precioMes(cotizacion.precio);
    if (val) val.textContent = `Vale ${dinero(cotizacion.valor_en_experiencias)} en experiencias`;
    if (barra) barra.innerHTML = `<small>Al mes</small><b class="anton">${dinero(cotizacion.precio)}</b>`;
    if (btn) btn.disabled = false;
  }, 120);
}

// ---------- Pago (Mercado Pago / Apple Pay pendientes; en recepción ya funciona) ----------
function hojaPago(q) {
  abrirHoja(`
    <h3 class="anton hoja-tit">¿Cómo quieres pagar?</h3>
    <p class="muted" style="margin:4px 2px 14px">${esc(q.nombre)} · ${dinero(q.precio)} al mes</p>
    ${esNativo ? "" : `<button type="button" class="pago-op" disabled><span class="pago-logo mp">mercado<br>pago</span><span><b>Mercado Pago</b><small>Tarjeta de crédito o débito</small></span><span class="pronto">Próximamente</span></button>
    <button type="button" class="pago-op" disabled><span class="pago-logo ap"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.5 1.3-2.6 0 0-2.5-1-2.5-3.8zM14.1 5.8c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2-.5 2.7-1.3z"/></svg>Pay</span><span><b>Apple Pay</b><small>Con tu iPhone</small></span><span class="pronto">Próximamente</span></button>`}
    <button type="button" class="pago-op activo" id="pagar-recepcion"><span class="pago-logo rec">${ic("tarjeta")}</span><span><b>Pagar en recepción</b><small>Efectivo, tarjeta o transferencia. Se activa al pagar.</small></span>${ic("flecha")}</button>
    <p class="muted chico" style="margin:10px 4px 0;line-height:1.5">Tu membresía se activa solo cuando el pago se confirma. No se te cobra nada desde aquí todavía.</p>`, (h) => {
    $("#pagar-recepcion", h).addEventListener("click", async (ev) => {
      const b = ev.currentTarget; b.disabled = true;
      const { error } = await sb.rpc("contratar_membresia", { p_plan: memSel.plan, p_conf: memSel.conf || {}, p_terminos: true, p_renovacion: true });
      if (error) { b.disabled = false; toast(errorEnEspanol(error), "mal"); return; }
      await cargarMembresia();
      hoja.innerHTML = `<div class="hoja-asa"></div>
        <div class="listo"><span class="listo-ic">${ic("check")}</span><h3 class="anton">¡Apartada!</h3>
        <p>Paga <b>${dinero(q.precio)}</b> en recepción y el staff activa tu ${esc(q.nombre)} en ese momento.</p></div>
        <button type="button" class="cta" data-cerrar-hoja id="ver-mi-mem">Ver mi membresía</button>`;
      $("#ver-mi-mem", hoja).addEventListener("click", volverAMembresia);
    });
  });
}

// ---------- En Reservar: usar un acceso o el descuento de miembro ----------
function beneficioReserva(p, totalNormal) {
  const m = memViva();
  if (!m || !m.vigente || !p) return null;
  const q = m.config, disp = Number(m.disponibles) || 0;
  const puedeAcceso = disp > 0 && p.acepta_acceso && m.estado !== "suspended" && (!E.sel.fecha || E.sel.fecha <= m.periodo_fin);
  const motivo = !p.acepta_acceso ? "Este paquete no se puede pagar con un acceso." : !disp ? "Ya usaste todos tus accesos de este mes." : E.sel.fecha > m.periodo_fin ? `Esa fecha ya es de tu siguiente mes (tus accesos actuales vencen el ${fechaCorta(m.periodo_fin)}).` : "";
  const usar = puedeAcceso && !!E.sel.usarAcceso;
  const valor = Math.min(precioDePaquete(q.base), Number(p.precio)), upgrade = Number(p.precio) - valor;
  const desc = !usar && q.descuento ? Math.round(totalNormal * q.descuento / 100) : 0;
  return { m, q, disp, puedeAcceso, motivo, usar, valor, upgrade, desc, total: usar ? totalNormal - valor : totalNormal - desc };
}
function bloqueMembresiaReserva(p, totalNormal) {
  const b = beneficioReserva(p, totalNormal);
  if (!b) return "";
  return `<div class="mem-res">
    <button type="button" class="mem-toggle ${b.usar ? "on" : ""}" data-usar-acceso ${b.puedeAcceso ? "" : "disabled"}>
      <span class="mt-ic">${ic("corona")}</span>
      <span class="mt-t"><b>Usar 1 acceso de tu ${esc(b.q.nombre)}</b><small>${b.puedeAcceso ? `Tienes ${b.disp} de ${b.m.total || b.q.accesos_total} disponibles` : esc(b.motivo)}</small></span>
      <i class="sw"></i>
    </button>
    ${b.usar ? `
      <div class="ln"><span>Precio normal ${esc(p.nombre)}</span><span>${dinero(p.precio)}</span></div>
      <div class="ln verde-txt"><span>Tu acceso cubre (${esc(b.q.base)})</span><span>−${dinero(b.valor)}</span></div>
      <div class="ln"><span><b>${b.upgrade ? "Upgrade a pagar" : "Sin costo extra"}</b></span><span><b>${dinero(b.upgrade)}</b></span></div>
      <p class="muted chico" style="margin:4px 0 0">Después de reservar te quedarán ${b.disp - 1} acceso${b.disp - 1 === 1 ? "" : "s"}. Se descuenta solo si la reserva se guarda.</p>`
    : b.desc ? `<div class="ln verde-txt"><span>Descuento de miembro ${b.q.descuento}%</span><span>−${dinero(b.desc)}</span></div>` : ""}
  </div>`;
}

// =====================================================
//  v2.0.24 · TEMPORADA HÉROES y PERFIL DE AMIGOS
// =====================================================
const diasTemp = () => (E.temp?.premios || []).filter((p) => p.tipo === "dia").length;
const tempAbierta = () => !!E.temp && E.temp.hoy >= E.temp.inicio && E.temp.hoy <= E.temp.fin;
const puedeReclamarHoy = () => tempAbierta() && !E.temp.hoy_reclamado && diasTemp() < TEMPORADA.dias;
const diasQuedan = () => (E.temp ? Math.max(0, Math.round((deIso(E.temp.fin) - deIso(E.temp.hoy)) / 864e5)) : 0);
const semanaTemp = () => (E.temp ? Math.min(4, Math.max(1, Math.floor((deIso(E.temp.hoy) - deIso(E.temp.inicio)) / (7 * 864e5)) + 1)) : 1);
const tieneDisfraz = (d) => !!E.todo || d.items.every((k) => (E.articulos || new Set()).has(k));
function resumenTemp() {
  if (E.todo) return { dias: TEMPORADA.dias, retos: 12, semanas: 4, cofres: 4, disfraces: Object.keys(DISFRACES).length };
  const pr = E.temp?.premios || [];
  return {
    dias: diasTemp(),
    retos: pr.filter((p) => p.tipo === "reto").length,
    semanas: pr.filter((p) => p.tipo === "semana").length,
    cofres: pr.filter((p) => p.cofre).length,
    disfraces: Object.values(DISFRACES).filter(tieneDisfraz).length,
  };
}
const quedanTxt = () => { const n = diasQuedan(); return n === 0 ? "Termina hoy" : `Termina en ${n} día${n === 1 ? "" : "s"}`; };
const lanzaDia = (k) => { const [c, v] = k.split(":"); return { [c]: c === "piel" ? Number(v) : v }; };
const miPj = () => ({ ...PERSONAJE_BASE, ...(meta().personaje || IDEAS[0].p) });
function nombrePremio(d, premio) {
  if (d.tipo === "monedas") return `${premio?.monedas || d.n} monedas`;
  if (d.tipo === "cofre") return premio?.cofre ? `Cofre raro: ${DISFRACES[premio.cofre].nombre}` : premio ? `Cofre raro: ${premio.monedas} monedas` : "Cofre raro";
  return nombreCosa(d.k);
}

// Tarjeta en Inicio
function pintarTempInicio() {
  const c = $("#temp-inicio");
  if (!c) return;
  if (!E.temp || E.temp.hoy > E.temp.fin) { c.innerHTML = ""; return; }
  const n = diasTemp(), puede = puedeReclamarHoy();
  const d = DISFRACES[DISFRAZ_SEMANA[semanaTemp() - 1]];
  c.innerHTML = `
    <button type="button" class="temp-card ${puede ? "lista" : ""}" data-abrir="temporada">
      <span class="tc-pj">${personajeSVG(d.p)}</span>
      <span class="tc-t"><small>${TEMPORADA.nombre} · ${quedanTxt()}</small>
        <b class="anton">${!tempAbierta() ? "Empieza muy pronto" : puede ? `Reclama tu premio del día ${n + 1}` : n >= TEMPORADA.dias ? "Completaste los 30 días" : "Vuelve mañana por tu premio"}</b>
        <span class="tc-barra"><i style="width:${(n / TEMPORADA.dias) * 100}%"></i></span>
        <small>${n} de ${TEMPORADA.dias} premios · Disfraz de la semana: <b>${d.nombre}</b></small></span>
      ${puede ? `<span class="tc-punto"></span>` : ""}
    </button>`;
}

// ---------- Perfil de un amigo ----------
let amigoVer = null;
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-ver-amigo]");
  if (a) { amigoVer = a.dataset.verAmigo; abrir("amigo"); }
});
const mesAnio = (ts) => new Date(ts).toLocaleDateString(locale(), { month: "long", year: "numeric" });
const diaMes = (md) => { const [m, d] = md.split("-").map(Number); return new Date(2000, m - 1, d).toLocaleDateString(locale(), { day: "numeric", month: "long" }); };
function perfilAmigoHTML(d) {
  const L = calcularLogros({
    mias: d.reservas || [],
    meta: { nombre: d.nombre, personaje: d.personaje, telefono: d.perfil_completo ? "1" : "", nacimiento: d.cumple ? `2000-${d.cumple}` : "" },
    user: { created_at: d.alta },
  });
  const [minN, nombreN] = NIVELES[L.nivel], sig = NIVELES[L.nivel + 1];
  const pct = sig ? Math.round(((L.xp - minN) / (sig[0] - minN)) * 100) : 100;
  const mem = d.membresia;
  const col = mem ? colorMem({ plan: mem.plan }) : "nada";
  const mios = LOGROS.filter((x) => L.desbloqueo[x[1]]).sort((a, b) => L.desbloqueo[b[1]].localeCompare(L.desbloqueo[a[1]]));
  const stat = (icono, n, t) => `<div class="ap-st"><span class="ap-st-ic">${ic(icono)}</span><span><b>${n}</b><small>${t}</small></span></div>`;
  return `
    <div class="ap mc-${col}">
      <div class="ap-banner">${personajeSVG(d.personaje || IDEAS[0].p)}
        ${mem ? `<span class="ap-plan"><i></i>${esc(mem.nombre)}</span>` : ""}
      </div>
      <div class="ap-cab">
        <h1 class="anton ap-nombre">${esc(d.nombre || "Amigo")}</h1>
        ${d.personaje?.nombre ? `<p class="ap-alias">${esc(d.personaje.nombre)}</p>` : ""}
        <div class="ap-datos">
          <span>${ic("calendario")}Se unió en ${esc(mesAnio(d.alta))}</span>
          ${d.cumple ? `<span>${ic("pastel")}Cumple el ${esc(diaMes(d.cumple))}</span>` : ""}
          ${d.veces_juntos ? `<span>${ic("personas")}Vinieron juntos ${d.veces_juntos} ${d.veces_juntos > 1 ? "veces" : "vez"}</span>` : ""}
        </div>
      </div>
      <div class="ap-nivel">
        <div class="ap-nv-fila"><span class="tag">Nivel ${L.nivel + 1} · ${nombreN}</span><span class="muted">${L.xp} / ${sig ? sig[0] : L.xp} XP</span></div>
        <div class="xp"><i style="width:${pct}%"></i></div>
      </div>
      <h2 class="h2">Estadísticas</h2>
      <div class="ap-stats">
        ${stat("martillo", L.a.reservas, "Visitas")}
        ${stat("moneda", d.monedas ?? 0, "Monedas")}
        ${stat("rayo", L.xp, "Experiencia")}
        ${stat("trofeo", L.nivel + 1, "Nivel")}
        ${stat("botella", L.a.objetos, "Objetos rotos")}
        ${stat("escudo", `${d.temporada_dias || 0}/30`, "Temporada")}
      </div>
      <h2 class="h2 ap-logros-tit">Logros<span class="ap-pts">${L.puntos} pts</span></h2>
      ${mios.length ? `<div class="ap-medallas">${mios.map(([, id, icono, nombre, , pts]) => `
        <div class="ap-med"><span class="ap-med-ic">${ic(icoLogro(id, icono))}</span><b>${esc(nombre)}</b><small>${pts} pts</small></div>`).join("")}</div>
        ${mios.length > 6 ? `<button type="button" class="cta gris ap-todos" data-ap-todos>Ver los ${mios.length} logros</button>` : ""}`
        : `<p class="muted ap-sin">Todavía no tiene logros. Invítalo a romper.</p>`}
    </div>`;
}

// ---------- Pantalla de la Temporada ----------
let tpTab = "pase";
document.addEventListener("click", (e) => { const t = e.target.closest("[data-tp-ir]"); if (t) tpTab = t.dataset.tpIr; }, true);
function temporadaHTML() {
  if (!E.temp) return `<div class="vacio">${ic("escudo")}<p>La Temporada Héroes llega muy pronto.</p></div>`;
  return `<div class="tp">
    <div class="tp-hero">
      <div class="tp-poster">${DISFRAZ_SEMANA.map((k, i) => `<span class="tp-p p${i}">${personajeSVG(DISFRACES[k].p, { fondo: false })}</span>`).join("")}</div>
      <div class="tp-hero-t">
        <small>Diciembre 2026 · ${quedanTxt()}</small>
        <h2 class="anton">${TEMPORADA.nombre}</h2>
        <div class="tp-barra"><i style="width:${(diasTemp() / TEMPORADA.dias) * 100}%"></i></div>
        <p>${diasTemp()} de ${TEMPORADA.dias} premios · ${resumenTemp().disfraces} de ${Object.keys(DISFRACES).length} disfraces</p>
      </div>
    </div>
    <div class="seg tp-tabs"><button type="button" data-tp="pase">Premios diarios</button><button type="button" data-tp="retos">Retos</button><button type="button" data-tp="logros">Logros</button></div>
    <div id="tp-cont"></div>
  </div>`;
}
function tpPaseHTML() {
  const n = diasTemp(), puede = puedeReclamarHoy(), yo = miPj();
  const premios = (E.temp.premios || []).filter((p) => p.tipo === "dia");
  const nodo = (d, i) => {
    const pr = premios.find((p) => p.clave === `dia-${i + 1}`);
    const est = i < n ? "ya" : i === n ? (puede ? "hoy" : "sig") : "no";
    const dentro = d.tipo === "item" ? `<span class="tp-n-pj">${personajeSVG({ ...yo, ...lanzaDia(d.k) })}</span>`
      : d.tipo === "monedas" ? `<span class="tp-n-ic moneda">${ic("moneda")}</span>`
      : pr?.cofre ? `<span class="tp-n-pj">${personajeSVG(DISFRACES[pr.cofre].p)}</span>` : `<span class="tp-n-ic cofre">${ic("caja")}</span>`;
    const lado = [0, 1, 2, 1, 0, -1, -2, -1][i % 8];
    return `<div class="tp-dia ${est} t-${d.tipo} ${d.grande ? "grande" : ""}" style="--x:${lado}">
      <span class="tp-nodo">${dentro}${est === "ya" ? `<i class="tp-ok">${ic("check")}</i>` : est === "no" ? `<i class="tp-cand">${ic("candado")}</i>` : ""}</span>
      <span class="tp-dia-t"><small>Día ${i + 1}${d.tipo === "cofre" ? " · Raro" : d.grande ? " · Gran premio" : ""}</small><b>${esc(nombrePremio(d, pr))}</b>
        ${est === "hoy" ? `<button type="button" class="tp-reclamar" data-reclamar-dia>Reclamar</button>` : est === "sig" ? `<em>Mañana</em>` : ""}</span>
    </div>`;
  };
  return `
    ${puede ? `<button type="button" class="cta tp-cta" data-reclamar-dia>${ic("estrella")}Reclamar premio del día ${n + 1}</button>`
      : `<p class="tp-nota">${!tempAbierta() ? "La temporada todavía no empieza." : n >= TEMPORADA.dias ? "Completaste los 30 días. Eres leyenda." : "Ya reclamaste el premio de hoy. Vuelve mañana por el siguiente."}</p>`}
    <p class="muted chico tp-expl">Un premio por cada día que entras a la app. Van en orden: si un día no entras, el premio te espera al día siguiente.</p>
    <div class="tp-camino">${PASE.map(nodo).join("")}</div>`;
}
function tpRetosHTML() {
  const R = E.temp.retos || {};
  return `<p class="muted chico tp-expl">Cada reto te da <b>${MONEDAS_RETO} monedas</b>. Completa los 3 de una semana y te llevas su disfraz. Los retos de una semana se pueden terminar hasta el fin de la temporada.</p>` +
    SEMANAS.map((S) => {
      const D = DISFRACES[DISFRAZ_SEMANA[S.n - 1]];
      const abierta = E.temp.hoy >= S.inicio;
      const ganado = (E.temp.premios || []).some((p) => p.clave === `semana-${S.n}`);
      const hechos = S.retos.filter(([id]) => R[id]?.reclamado).length;
      return `<div class="tp-semana ${abierta ? "" : "cerrada"} ${ganado ? "ganada" : ""}">
        <div class="tp-sem-cab">
          <span class="tp-sem-pj">${personajeSVG(D.p)}${ganado ? `<i class="tp-ok">${ic("check")}</i>` : abierta ? "" : `<i class="tp-cand">${ic("candado")}</i>`}</span>
          <span class="tp-sem-t"><small>Semana ${S.n} · Disfraz</small><b class="anton">${esc(D.nombre)}</b>
            <small>${ganado ? "Ganaste este disfraz" : abierta ? `${hechos} de 3 retos completos` : `Empieza el ${fechaCorta(S.inicio)}`}</small></span>
        </div>
        <div class="tp-retos">${S.retos.map(([id, texto, icono]) => {
          const r = R[id] || { avance: 0, meta: 1 };
          const listo = r.avance >= r.meta;
          return `<div class="tp-reto ${r.reclamado ? "hecho" : ""}">
            <span class="tp-r-ic">${ic(r.reclamado ? "check" : icono)}</span>
            <span class="tp-r-t"><b>${esc(texto)}</b><span class="pb"><i style="width:${Math.round((Math.min(r.avance, r.meta) / r.meta) * 100)}%"></i></span><small>${Math.min(r.avance, r.meta)} / ${r.meta}</small></span>
            ${r.reclamado ? `<span class="tp-r-ya">+${MONEDAS_RETO}</span>`
              : abierta && listo && tempAbierta() ? `<button type="button" class="tp-r-btn" data-reclamar-reto="${id}">${ic("moneda")}${MONEDAS_RETO}</button>`
              : `<span class="tp-r-pr">${ic("moneda")}${MONEDAS_RETO}</span>`}
          </div>`;
        }).join("")}</div>
      </div>`;
    }).join("");
}
function tpLogrosHTML() {
  const rt = resumenTemp();
  const hechos = LOGROS_TEMPORADA.filter((x) => x[4](rt) >= x[5]).length;
  return `<div class="tp-lg-res"><b class="anton">${hechos}</b><span>de ${LOGROS_TEMPORADA.length} logros de temporada</span></div>` +
    LOGROS_TEMPORADA.map(([id, icono, nombre, desc, fn, meta_]) => {
      const v = Math.min(fn(rt), meta_);
      return v >= meta_
        ? `<div class="ach on temp"><div class="ai">${ic(icono)}</div><div class="at"><b>${nombre}</b><small>${desc}</small><small class="dt">Desbloqueado</small></div></div>`
        : `<div class="ach temp"><div class="ai">${ic(icono)}</div><div class="at"><b>${nombre}</b><small>${desc}</small><div class="pb"><i style="width:${Math.round((v / meta_) * 100)}%"></i></div><small class="dt">${v} / ${meta_}</small></div></div>`;
    }).join("") + `<p class="muted chico" style="margin-top:10px">Los logros de temporada son solo de diciembre. Lo que ganes se queda en tu personaje para siempre.</p>`;
}
function montarTemporada(el) {
  if (!E.temp) return;
  const cont = $("#tp-cont", el), tabsT = $(".tp-tabs", el);
  const pintar = (animar = false) => {
    $$("button", tabsT).forEach((b) => b.classList.toggle("on", b.dataset.tp === tpTab));
    cont.innerHTML = tpTab === "retos" ? tpRetosHTML() : tpTab === "logros" ? tpLogrosHTML() : tpPaseHTML();
    if (animar) cont.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: "ease-out" });
  };
  const refrescar = () => { $(".tp-hero", el).outerHTML = $(".tp-hero", new DOMParser().parseFromString(temporadaHTML(), "text/html").body).outerHTML; pintar(); pintarTodo(); };
  tabsT.addEventListener("click", (e) => { const b = e.target.closest("[data-tp]"); if (b) { tpTab = b.dataset.tp; pintar(true); } });
  cont.addEventListener("click", async (e) => {
    const d = e.target.closest("[data-reclamar-dia]");
    if (d) {
      $$("[data-reclamar-dia]", cont).forEach((b) => (b.disabled = true));
      const { data, error } = await sb.rpc("reclamar_dia");
      if (error) { toast(errorTemporada(error), "mal"); pintar(); return; }
      await cargarMonedas();
      refrescar();
      hojaPremio(data);
      return;
    }
    const r = e.target.closest("[data-reclamar-reto]");
    if (r) {
      r.disabled = true;
      const { data, error } = await sb.rpc("reclamar_reto", { p_reto: r.dataset.reclamarReto });
      if (error) { toast(errorTemporada(error), "mal"); pintar(); return; }
      await cargarMonedas();
      refrescar();
      if (data?.disfraz) hojaPremio({ tipo: "semana", disfraz: data.disfraz, monedas: data.monedas });
      else toast(`Reto cumplido. +${data?.monedas || MONEDAS_RETO} monedas`);
    }
  });
  pintar();
}
function errorTemporada(e) {
  const m = e?.message || "";
  if (/YA_RECLAMASTE_HOY/.test(m)) return "Ya reclamaste el premio de hoy. Vuelve mañana.";
  if (/TEMPORADA_TERMINO/.test(m)) return "La temporada ya terminó.";
  if (/TEMPORADA_NO_EMPIEZA|SEMANA_NO_EMPIEZA/.test(m)) return "Todavía no empieza.";
  if (/RETO_INCOMPLETO/.test(m)) return "Todavía no completas este reto.";
  if (/YA_RECLAMADO/.test(m)) return "Ya reclamaste este reto.";
  return "No se pudo. Intenta otra vez.";
}
// Ponerte algo que ganaste (se guarda en tu personaje)
async function ponerme(cambio) {
  const { data, error } = await sb.auth.updateUser({ data: { personaje: { ...miPj(), nombre: meta().personaje?.nombre || "", ...cambio } } });
  if (error) { toast(errorEnEspanol(error), "mal"); return false; }
  E.user = data.user;
  pintarTodo();
  toast("Listo, ya lo traes puesto");
  return true;
}
// Lo que te salió: premio del día, cofre raro o disfraz de la semana
function hojaPremio(r) {
  const D = r.disfraz ? DISFRACES[r.disfraz] : r.cofre ? DISFRACES[r.cofre] : null;
  const item = r.tipo === "item" && r.articulos?.[0];
  const cambio = D ? { ...D.p } : item ? lanzaDia(item) : null;
  const titulo = r.tipo === "semana" ? `Ganaste el disfraz ${D.nombre}` : r.tipo === "cofre" ? (D ? `Cofre raro: ${D.nombre}` : "Cofre raro") : `Premio del día ${r.dia}`;
  const nombre = D ? D.desc : item ? nombreCosa(item) : `${r.monedas} monedas`;
  abrirHoja(`
    <div class="premio ${r.tipo === "cofre" ? "cofre" : ""}">
      ${r.tipo === "cofre" ? `<span class="premio-cofre">${ic("caja")}</span>` : ""}
      <span class="premio-rayos"></span>
      ${cambio ? `<span class="premio-pj">${personajeSVG({ ...miPj(), ...cambio })}</span>` : `<span class="premio-moneda">${ic("moneda")}<b class="anton">+${r.monedas}</b></span>`}
    </div>
    <p class="grupo-tit" style="text-align:center;margin:14px 0 2px">${TEMPORADA.nombre}</p>
    <h3 class="anton" style="text-align:center;margin-top:0">${esc(titulo)}</h3>
    <p class="muted" style="text-align:center">${esc(nombre)}${r.tipo === "semana" ? ` · +${r.monedas} monedas` : ""}</p>
    ${cambio ? `<button type="button" class="cta" id="premio-poner" style="margin-top:14px">Ponérmelo</button>
      <button type="button" class="cta gris" data-cerrar-hoja style="margin-top:10px">Después</button>`
      : `<button type="button" class="cta" data-cerrar-hoja style="margin-top:14px">Listo</button>`}`, (h) => {
    const b = $("#premio-poner", h);
    b?.addEventListener("click", async () => { b.disabled = true; if (await ponerme(cambio)) cerrarHoja(); else b.disabled = false; });
  });
}

const PANTALLAS = {
  suscripciones: {
    titulo: "Membresía",
    html: () => {
      if (!E.mem) return `<div class="vacio">${ic("corona")}<p>Las membresías llegan muy pronto.</p></div>`;
      const m = memViva();
      return m ? pantallaMiembro(m) : elegirMembresia(false);
    },
  },

  cambiar: {
    titulo: "Cambiar membresía",
    html: () => elegirMembresia(true),
  },

  reactivar: {
    titulo: "Tu próximo plan",
    html: () => elegirMembresia("programar"),
  },

  custom: {
    titulo: "KRSH Custom",
    clase: "cfg-cuerpo",
    html: () => `<div id="cfg"></div>`,
    montar: (el) => {
      cfg = cfgInicial(); cotizacion = null;
      el.insertAdjacentHTML("beforeend", `<div class="cfg-barra"><span id="cfg-barra-precio"><small>Al mes</small><b class="anton">—</b></span><button type="button" class="cta" id="cfg-seguir" disabled>${memSel?.cambio ? "Revisar cambio" : "Continuar"}</button></div>`);
      pintarCfg(el);
      el.addEventListener("click", (e) => {
        const t = e.target.closest("button");
        if (!t || t.disabled) return;
        const C = E.mem.config;
        if (t.dataset.cfgAcc) { cfg.accesos = Number(t.dataset.cfgAcc); cfg.extra = Math.max(0, Math.min(cfg.extra, C.max_accesos - cfg.accesos)); }
        else if (t.dataset.cfgExtra) cfg.extra = Math.max(0, Math.min(C.extra_max, cfg.extra + Number(t.dataset.cfgExtra)));
        else if (t.dataset.cfgBase) cfg.base = t.dataset.cfgBase;
        else if (t.dataset.cfgBen) {
          const b = beneficioDe(t.dataset.cfgBen);
          if (cfg.beneficios.has(b.id)) cfg.beneficios.delete(b.id);
          else { if (b.grupo) cfg.beneficios.forEach((id) => { if (beneficioDe(id)?.grupo === b.grupo) cfg.beneficios.delete(id); }); cfg.beneficios.add(b.id); }
        } else if (t.id === "cfg-seguir") { if (!cotizacion) return; memSel = { plan: null, conf: confCfg(), cambio: memSel?.cambio, programar: memSel?.programar }; abrir("suscribir"); return; }
        else return;
        actualizarCfg(el);
      });
    },
  },

  suscribir: {
    titulo: "Revisa tu membresía",
    html: () => `<div id="sus-cont"><div class="esqueleto"></div><div class="esqueleto"></div></div>`,
    montar: async (el) => {
      const cambio = !!memSel?.cambio, prog = !!memSel?.programar, fut = cambio || prog, m = memViva();
      const { data, error } = await sb.rpc("cotizar_membresia", { p_plan: memSel.plan, p_conf: memSel.conf || {} });
      const caja = $("#sus-cont", el);
      if (error || data?.error) { caja.innerHTML = `<div class="vacio">${ic("alarma")}<p>${esc(errorEnEspanol(error || { message: data.error }))}</p></div>`; return; }
      const q = data, renueva = fut ? diaSig(m.periodo_fin) : null;
      const proxRenov = new Date(new Date().setMonth(new Date().getMonth() + 1)).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" });
      caja.innerHTML = `
        <div class="sus-resumen vidrio-card">
          <div class="sr-cab"><span><small>${q.plan ? "Plan" : "Tu configuración"}</small><b>${esc(q.nombre)}</b></span>${precioMes(q.precio)}</div>
          ${lista(puntosConfig(q))}
          ${Number(q.ahorro) > 0 ? `<p class="sr-ahorro">${ic("estrella")}Ahorras ${dinero(q.ahorro)} al mes contra armarlo por partes</p>` : ""}
          <div class="sr-datos">
            <div><small>Accesos al mes</small><b>${q.accesos_total}</b></div>
            <div><small>Experiencia base</small><b>${esc(q.base)}</b></div>
            <div><small>${fut ? "Empieza el" : "Primer cobro"}</small><b>${fut ? esc(fechaMem(renueva)) : "Al pagar"}</b></div>
            <div><small>Se renueva</small><b>${esc(fut ? `Cada mes desde el ${fechaMem(renueva)}` : `Cada mes (aprox. ${proxRenov})`)}</b></div>
          </div>
          ${!q.plan ? `<details class="sr-desglose"><summary>Cómo se calcula el precio</summary>${q.desglose.map((d) => `<div class="ln"><span>${esc(d.concepto)}</span><span>${dinero(d.monto)}</span></div>`).join("")}<div class="ln"><b>Total al mes</b><b>${dinero(q.precio)}</b></div></details>` : ""}
        </div>
        ${cambio ? `<div class="mem-aviso gris">${ic("calendario")}<span><b>Hoy no cambia nada</b>Hasta el ${esc(fechaMem(m.periodo_fin))} sigues con ${esc(m.config.nombre)} (${dinero(m.precio)}). Sin cobros extra ni prorrateos.</span></div>` : ""}
        ${prog ? `<div class="mem-aviso gris">${ic("calendario")}<span><b>Hoy no se te cobra nada</b>Hasta el ${esc(fechaMem(m.periodo_fin))} sigues usando tus accesos de ${esc(m.config.nombre)}. El primer cobro de tu plan nuevo es el ${esc(fechaMem(renueva))} y lo pagas en recepción.</span></div>` : ""}
        <p class="grupo-tit">Vencimiento de los accesos</p>
        <p class="sus-politica">${esc(q.vencen)} No se pueden cambiar por dinero ni pasar a otra cuenta. Cada acceso sirve para una sola reserva tuya.</p>
        ${cambio ? "" : `<p class="grupo-tit">Términos y condiciones de la membresía</p>
        <ol class="sus-terminos vidrio-card">${TERMINOS_SUS.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`}
        <p class="grupo-tit">Cancelación</p>
        <p class="sus-politica">${POLITICA_CANCELAR}</p>
        ${cambio ? "" : `<label class="sus-check"><input type="checkbox" class="sus-ok"><span class="caja">${ic("check")}</span><span>Leí y acepto los términos y condiciones de la membresía.</span></label>`}
        <label class="sus-check"><input type="checkbox" class="sus-ok"><span class="caja">${ic("check")}</span><span>Autorizo que se cobren <b>${dinero(q.precio)}</b> automáticamente cada mes${fut ? ` desde el ${esc(fechaMem(renueva))}` : ""} hasta que cancele.</span></label>
        <button type="button" class="cta" id="sus-seguir" disabled>${cambio ? "Confirmar cambio" : prog ? `Activar desde el ${esc(fechaCorta(renueva))}` : "Continuar al pago"}</button>`;
      const oks = $$(".sus-ok", caja), b = $("#sus-seguir", caja);
      oks.forEach((x) => x.addEventListener("change", () => { b.disabled = !oks.every((y) => y.checked); }));
      b.addEventListener("click", async () => {
        if (prog) {
          b.disabled = true;
          const { error } = await sb.rpc("programar_membresia", { p_plan: memSel.plan, p_conf: memSel.conf || {}, p_terminos: true, p_renovacion: true });
          if (error) { b.disabled = false; toast(errorEnEspanol(error), "mal"); return; }
          await cargarMembresia(); toast(`Listo. Tu ${q.nombre} empieza el ${fechaMem(renueva)}.`);
          volverAMembresia();
          return;
        }
        if (!cambio) return hojaPago(q);
        b.disabled = true;
        const { error } = await sb.rpc("cambiar_membresia", { p_plan: memSel.plan, p_conf: memSel.conf || {} });
        if (error) { b.disabled = false; toast(errorEnEspanol(error), "mal"); return; }
        await cargarMembresia(); toast("Listo. El cambio se aplica en tu próxima renovación.");
        volverAMembresia();
      });
    },
  },

  objetos: {
    titulo: "Qué vas a romper",
    html: () => {
      const { r } = selEditar || {};
      const p = r && paquete(r.paquete_id);
      if (!p) return `<p class="muted">No encontramos esa reserva.</p>`;
      return `<div class="texto">
        <p class="grupo-tit" style="margin:2px 2px 8px">${esc(p.nombre)} · ${esc(fechaCorta(r.fecha))} · ${esc(r.hora)}</p>
        <div id="sel-editar"></div>
        <p id="sel-editar-msg" class="msg" role="status"></p>
        <button type="button" class="cta" id="sel-guardar">Guardar cambios</button>
        <p class="muted chico" style="text-align:center;margin-top:10px">Puedes cambiarla hasta 2 horas antes de tu sesión.</p>
      </div>`;
    },
    montar: (el) => {
      if (!selEditar) return;
      const { r, st } = selEditar, p = paquete(r.paquete_id);
      const pintar = () => { $("#sel-editar", el).innerHTML = seleccionHTML(p, st); };
      pintar();
      el.addEventListener("click", async (e) => {
        const t = e.target.closest("button");
        if (!t) return;
        if (t.closest("#sel-editar")) { if (tocarSeleccion(t, st, p)) pintar(); return; }
        if (t.id !== "sel-guardar") return;
        const out = $("#sel-editar-msg", el), err = errorSeleccion(p, st);
        if (err) { msg(out, err, "mal"); return; }
        t.disabled = true; t.textContent = "Guardando…";
        const { data, error } = await sb.rpc("cambiar_seleccion", { p_reserva: r.id, p_seleccion: seleccionParaGuardar(st) });
        t.disabled = false; t.textContent = "Guardar cambios";
        if (error) { console.error(error); msg(out, errorEnEspanol(error), "mal"); return; }
        r.seleccion = data;
        const m = E.mias.find((x) => x.id === r.id); if (m) m.seleccion = data;
        pintarMis();
        toast("Listo. Guardamos tu selección.");
        cerrarTodo();
      });
    },
  },

  boleto: {
    titulo: "Tu reserva",
    clase: "boleto-cuerpo",
    html: () => {
      const { r, nuevo } = boletoVer;
      const p = paquete(r.paquete_id);
      return `
      ${nuevo ? (vibrar("exito"), "") : ""}${nuevo ? `<div class="listo"><span class="listo-ic">${ic("check")}</span><h3 class="anton">¡Listo!</h3><p>Se ha reservado tu lugar.</p></div>` : ""}
      <div class="qr-card">
        <div class="qr qr-xl" id="qr-boleto"><span class="cod">${codigo(r)}</span></div>
        <b class="qr-cod">${codigo(r)}</b>
        <p>Al llegar presenta este QR en recepción.<br>Ahí te asignamos tu sala y solo te cobramos.</p>
      </div>
      <div class="llega-antes ine">${ic("tarjeta")}<span><b>Muestra tu INE</b>Enseña tu INE (identificación oficial) en recepción junto con este QR.</span></div>
      ${r.menor || esMenor(meta().nacimiento) ? avisoMenorHTML() : ""}
      <div class="llega-antes">${ic("reloj")}<span><b>Llega 15 minutos antes</b>Tu hora es a las ${esc(r.hora)}: llega a las ${hhmm(minDe(r.hora) - 15)} para tu registro y equipo.</span></div>
      <div class="grupo boleto-datos">
        <div><small>Día</small><b>${fechaCorta(r.fecha)}</b></div>
        <div><small>Hora</small><b>${esc(horario(r))}</b></div>
        <div><small>Paquete</small><b>${esc(p?.nombre || "Paquete")}</b></div>
        <div><small>Duración</small><b>${textoDuracion(r)}</b></div>
        <div><small>Personas</small><b>${r.personas}</b></div>
        <div><small>Sala</small><b>Al llegar</b></div>
        ${(r.tallas || []).length ? `<div class="ancho"><small>Tallas del equipo</small><b class="tallas-lista">${r.tallas.map((t) => `<span>${esc(t.nombre.split(" ")[0])}: overol ${esc(t.overol || "—")} · guantes ${esc(t.guantes || "—")} · botas ${esc(t.botas || "—")}</span>`).join("")}</b></div>` : ""}
        ${r.seleccion ? `<div class="ancho"><small>Qué vas a romper</small><b>${esc(textoSeleccion(r.seleccion))}</b></div>` : ""}
        ${(r.canjes || []).length ? `<div class="ancho"><small>Canjeado con monedas</small><b>${esc(textoCanjes(r))} · ${r.monedas_usadas} monedas</b></div>` : ""}
        <div><small>Total a pagar</small><b class="amarillo">${dinero(r.total)}</b></div>
      </div>
      ${botonWallet(r)}
      ${nuevo ? `<div class="push-invita" id="push-invita" hidden>${ic("campana")}<span><b>¿Te avisamos 1 hora antes?</b>Activa las notificaciones y te mandamos un recordatorio.</span><button type="button" class="au-btn" id="btn-push-invita">Activar</button></div>` : ""}
      <p class="muted centro" style="font-size:13px;margin:14px 0 6px">También lo encuentras en Reservar → Mis reservas.</p>
      <button type="button" class="cta" data-atras>${nuevo ? "Ver mis reservas" : "Listo"}</button>`;
    },
    montar: (el) => {
      dibujarQR($("#qr-boleto", el), textoQR(boletoVer.r));
      const inv = $("#push-invita", el);
      if (inv) estadoPush().then((s) => {
        if (s !== "off") return;
        inv.hidden = false;
        $("#btn-push-invita", el).addEventListener("click", async () => {
          try { await activarPush(); inv.innerHTML = `${ic("check")}<span><b>Notificaciones activadas</b>Te avisamos 1 hora antes de tu sesión.</span>`; }
          catch (err) { toast(errorPush(err), "mal"); }
        });
      });
      if (boletoVer.nuevo) {
        $(".listo-ic", el).animate([{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: .6 }, { transform: "scale(1)" }], { duration: 650, delay: 250, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
        $(".qr-card", el).animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 500, delay: 420, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
      }
    },
  },

  configuracion: {
    titulo: "Configuración",
    html: () => {
      const m = meta(), n = notif(), activas = NOTIF.filter(([k]) => n[k]).length;
      return `
      <div class="cfg-yo">
        <span class="avatar mediano">${avatarHTML()}</span>
        <div><b>${esc(m.nombre || "Sin nombre")}</b><small>${esc(E.user.email)}</small></div>
      </div>
      <p class="grupo-tit">Cuenta</p>
      <div class="grupo">
        ${fila("misdatos", "tarjeta", "Mis datos", m.nacimiento ? "Nombre, nacimiento, correo y teléfono" : `<span class="sol-pend">Falta tu fecha de nacimiento</span>`)}
        ${fila("suscripciones", "corona", "Membresía", esc(subtituloMem()))}
        ${fila("personaje", "casco", "Mi personaje", tienePersonaje() ? esc(m.personaje.nombre || "Editar personaje") : "Crear personaje")}
      </div>
      <p class="grupo-tit">Ajustes de la app</p>
      <div class="grupo">
        ${fila("notificaciones", "campana", "Notificaciones", activas ? `Activadas (${activas} de ${NOTIF.length})` : "Desactivadas")}
        ${fila("apariencia", "luna", "Apariencia", { auto: "Automático", claro: "Claro", oscuro: "Oscuro" }[temaGuardado()])}
        ${fila("idioma", "idioma", "Idioma", NOMBRE_IDIOMA[idiomaGuardado()]())}
      </div>
      <p class="grupo-tit">Ayuda</p>
      <div class="grupo">
        ${fila("terminos", "documento", "Términos y condiciones")}
        ${fila("reglas", "escudo", "Reglamento y seguridad")}
      </div>
      <button class="btn-borrar" id="btn-eliminar">${ic("basura")}Eliminar cuenta</button>
      <p class="muted centro" style="margin-top:10px">KRSH App · versión ${esc(versionCargada || "2.0.0")}</p>`;
    },
  },

  misdatos: {
    titulo: "Mis datos",
    html: () => {
      const m = meta();
      return `<form id="form-datos" class="form card vidrio-card" novalidate>
        <label>Nombre completo <input type="text" name="nombre" required maxlength="100" value="${esc(m.nombre || "")}" autocomplete="name"></label>
        <div class="campo-nac"><span class="lbl-ic">${ic("pastel")}Fecha de nacimiento</span>${campoNacimiento(m.nacimiento || "")}</div>
        <label>Correo <input type="email" name="email" required value="${esc(E.user.email)}" autocomplete="email"></label>
        <p class="muted chico">Si cambias tu correo te mandamos un mensaje para confirmarlo. Hasta que lo confirmes sigues entrando con el anterior.</p>
        <label>Teléfono / WhatsApp <input type="tel" name="telefono" required minlength="7" maxlength="20" value="${esc(m.telefono || "")}" autocomplete="tel"></label>
        <button type="submit" class="cta">Guardar datos</button>
        <p class="msg" id="datos-msg"></p>
      </form>`;
    },
    montar: (el) => { const nacDatos = montarNacimiento(el); $("#form-datos", el).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!nacDatos.valor()) { msg($("#datos-msg"), "Elige tu fecha de nacimiento (día, mes y año).", "mal"); return; }
      if (edadDe(nacDatos.valor()) < EDAD_MINIMA) { msg($("#datos-msg"), "KRSH es para personas de 15 años en adelante. Revisa tu fecha de nacimiento.", "mal"); return; }
      if (!f.checkValidity()) { f.reportValidity(); return; }
      msg($("#datos-msg"), "Guardando…");
      const cambios = { data: { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), nacimiento: nacDatos.valor() } };
      const nuevoCorreo = f.email.value.trim();
      if (nuevoCorreo.toLowerCase() !== E.user.email.toLowerCase()) cambios.email = nuevoCorreo;
      const { data, error } = await sb.auth.updateUser(cambios);
      if (error) { msg($("#datos-msg"), errorEnEspanol(error), "mal"); return; }
      E.user = data.user;
      pintarTodo();
      toast(cambios.email ? "Listo. Revisa tu correo nuevo para confirmarlo." : "Datos guardados");
      atras();
    }); },
  },

  idioma: {
    titulo: "Idioma",
    html: () => {
      const g = idiomaGuardado();
      const op = (k, txt, sub = "") => `<button type="button" class="idi-op ${g === k ? "on" : ""}" data-idioma="${k}"><span class="idi-t">${txt}${sub ? `<small>${sub}</small>` : ""}</span><span class="r"></span></button>`;
      return `<p class="muted" style="margin:4px 4px 14px" data-sin-traducir>Idioma / Language</p>
        <div class="grupo idiomas">
          ${op("auto", "Automático", `<span class="idi-cel">${esc(textoAuto())}</span>`)}
          ${op("es", '<span data-sin-traducir>Español</span>')}
          ${op("en", '<span data-sin-traducir>English</span>')}
        </div>
        <p class="muted" style="margin:14px 4px 0;line-height:1.5">En Automático la app usa el idioma de tu celular: español si tu celular está en español, inglés si está en cualquier otro idioma.</p>`;
    },
    montar: (el) => el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-idioma]");
      if (!b) return;
      $$(".idi-op", el).forEach((x) => x.classList.toggle("on", x === b));
      ponerIdioma(b.dataset.idioma);
      sb.auth.updateUser({ data: { idioma: b.dataset.idioma } }).then(({ data }) => { if (data?.user) E.user = data.user; }, () => {});
    }),
  },

  apariencia: {
    titulo: "Apariencia",
    html: () => {
      const t = temaGuardado();
      const op = (k, txt, cls) => `<button type="button" class="tema-op ${t === k ? "on" : ""}" data-tema="${k}"><span class="mini-tel ${cls}"><i></i><i></i><i></i><i></i></span>${txt}<span class="r"></span></button>`;
      return `<p class="muted" style="margin:4px 4px 14px">Elige cómo se ve la app en este celular.</p>
        <div class="temas">${op("claro", "Claro", "mt-claro")}${op("oscuro", "Oscuro", "mt-oscuro")}${op("auto", "Automático", "mt-auto")}</div>
        <p class="muted" style="margin:14px 4px 0;line-height:1.5">En Automático la app cambia sola entre claro y oscuro, igual que tu celular.</p>`;
    },
    montar: (el) => el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tema]");
      if (!b) return;
      ponerTema(b.dataset.tema);
      $$(".tema-op", el).forEach((x) => x.classList.toggle("on", x === b));
      const sub = $('.pant [data-abrir="apariencia"] small');
      if (sub) sub.textContent = { auto: "Automático", claro: "Claro", oscuro: "Oscuro" }[b.dataset.tema];
    }),
  },

  notificaciones: {
    titulo: "Notificaciones",
    html: () => {
      const n = notif();
      const lista = E.esAdmin ? [...NOTIF, NOTIF_STAFF] : NOTIF;
      return `<p class="grupo-tit" style="margin-top:4px">En este celular</p>
        <div class="grupo" id="push-grupo">
          <label class="fila-sw"><span class="fo-t">Notificaciones en el celular<small id="push-sub">Revisando…</small></span>
            <input type="checkbox" class="sw" id="push-sw" disabled><i class="sw-ui"></i></label>
        </div>
        <div class="push-ayuda" id="push-ayuda" hidden></div>
        <button type="button" class="cta gris push-prueba" id="push-prueba">${ic("campana")}Mandarme una notificación de prueba</button>
        <div class="push-diag" id="push-diag" hidden></div>
        <p class="grupo-tit">Qué te avisamos</p>
        <div class="grupo">${lista.map(([k, t, s]) => `
          <label class="fila-sw"><span class="fo-t">${t}<small>${s}</small></span>
            <input type="checkbox" class="sw" data-notif="${k}" ${n[k] ? "checked" : ""}><i class="sw-ui"></i></label>`).join("")}
        </div>`;
    },
    montar: (el) => {
      const sw = $("#push-sw", el), sub = $("#push-sub", el), ayuda = $("#push-ayuda", el);
      const pintarPush = async () => {
        const s = await estadoPush();
        sw.checked = s === "on";
        sw.disabled = s === "instalar" || s === "no" || s === "bloqueado";
        sub.textContent = { on: "Activadas. Te llegan aunque la app esté cerrada.", off: "Desactivadas", bloqueado: "Bloqueadas en Ajustes del celular", instalar: "Primero agrega KRSH a tu inicio", no: "Este navegador no las permite" }[s];
        ayuda.hidden = !(s === "instalar" || s === "bloqueado");
        if (s === "instalar") ayuda.innerHTML = `<b>Para recibir notificaciones en iPhone</b>
          <ol><li>Abre esta página en <b>Safari</b>.</li><li>Toca ${ic("compartir")} <b>Compartir</b>.</li><li>Elige <b>Agregar a inicio</b>.</li><li>Abre KRSH desde el ícono y vuelve aquí.</li></ol>`;
        if (s === "bloqueado") ayuda.innerHTML = `<b>Las notificaciones están bloqueadas</b><p>Ve a Ajustes del iPhone → Notificaciones → KRSH y activa Permitir notificaciones.</p>`;
      };
      pintarPush();
      sw.addEventListener("krsh-repintar", pintarPush);
      // Al abrir esta pantalla, si ya estaban activadas, volvemos a guardar este celular en tu cuenta
      estadoPush().then((s) => { if (s === "on") activarPush().catch(() => {}); });
      el.addEventListener("change", async (e) => {
        if (e.target === sw) {
          sw.disabled = true;
          try {
            if (sw.checked) { await activarPush(); toast("Notificaciones activadas"); }
            else { await desactivarPush(); toast("Notificaciones desactivadas"); }
          } catch (err) { toast(errorPush(err), "mal"); }
          await pintarPush();
          return;
        }
        const c = e.target.closest("[data-notif]");
        if (!c) return;
        const n = { ...notif(), [c.dataset.notif]: c.checked };
        const { data, error } = await sb.auth.updateUser({ data: { notif: n } });
        if (error) { toast(errorEnEspanol(error), "mal"); c.checked = !c.checked; return; }
        E.user = data.user;
        sb.rpc("prefs_suscripcion", { p_prefs: n }).then(() => {}, () => {});
        pintarAvisos();
      });
    },
  },

  monedas: {
    titulo: "Mis monedas",
    html: () => {
      const saldo = misMonedas(), ganadas = monedasGanadas();
      const movs = E.monedasMov;
      const canjes = movs.filter((m) => m.tipo === "canje" || m.tipo === "devolucion" || m.tipo === "tienda");
      const canjeadas = -canjes.reduce((t, m) => t + Number(m.cantidad), 0);
      const regalos = regalosDelStaff();
      const cod = (id) => id ? ` · ${codigo({ id })}` : "";
      const fechaMov = (ts) => new Date(ts).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
      const fila = (signo, n, titulo, sub, clase = "") => `<div class="mov-m ${clase}"><span class="mm-n ${signo > 0 ? "mas" : "menos"}">${signo > 0 ? "+" : "−"}${Math.abs(n)}</span><span class="mm-t"><b>${esc(titulo)}</b><small>${esc(sub)}</small></span></div>`;
      const ganadasLista = [
        ...E.mias.filter(terminada).map((r) => ({ f: r.fecha + "T" + r.hora, h: fila(1, monedasDeSesion(r), `Sesión ${paquete(r.paquete_id)?.nombre || ""}`.trim(), `${fechaCorta(r.fecha)} · ${dinero(r.total)}`) })),
        ...movs.filter((m) => (m.tipo || "staff") === "staff").map((m) => ({ f: m.created_at, h: fila(m.cantidad, m.cantidad, m.motivo || (m.cantidad > 0 ? "Regalo del equipo KRSH" : "Ajuste del equipo KRSH"), fechaMov(m.created_at)) })),
      ].filter((x) => !x.h.includes(">+0<")).sort((a, b) => String(b.f).localeCompare(String(a.f)));
      return `
      <div class="mon-hero">
        <span class="moneda grande">${ic("moneda")}</span>
        <b class="anton">${saldo}</b>
        <small>monedas disponibles</small>
      </div>
      <div class="mon-stats">
        <div><b>${ganadas}</b><small>Ganadas en sesiones</small></div>
        <div><b>${regalos}</b><small>Regalo del equipo</small></div>
        <div><b>${canjeadas}</b><small>Canjeadas</small></div>
      </div>
      <p class="grupo-tit">Historial de canjes</p>
      <div class="grupo mov-lista">${canjes.length ? canjes.map((m) => m.tipo === "devolucion"
        ? fila(1, m.cantidad, "Te regresamos monedas", `${m.motivo || "Reserva cancelada"}${cod(m.reserva_id)} · ${fechaMov(m.created_at)}`, "dev")
        : m.tipo === "tienda" ? fila(-1, m.cantidad, (m.motivo || "Personaje").replace(/^Personaje: /, ""), `Tienda del personaje · ${fechaMov(m.created_at)}`)
        : fila(-1, m.cantidad, (m.motivo || "Canje").replace(/^Canje: /, ""), `Canje${cod(m.reserva_id)} · ${fechaMov(m.created_at)}`)).join("")
        : `<p class="muted vacio-mov">Todavía no has canjeado monedas. Al reservar, baja hasta <b>Recompensas</b> para cambiarlas por objetos.</p>`}</div>
      <p class="grupo-tit">Cómo las ganaste</p>
      <div class="grupo mov-lista">${ganadasLista.length ? ganadasLista.map((x) => x.h).join("") : `<p class="muted vacio-mov">Ganas 1 moneda por cada $20 de cada sesión terminada.</p>`}</div>
      <p class="muted chico" style="margin:14px 6px 30px">Si cancelas una reserva donde canjeaste monedas, te las regresamos.</p>`;
    },
  },

  terminos: {
    titulo: "Términos",
    html: () => `<div class="texto">
      <h3 class="anton">Términos y condiciones</h3>
      <p class="muted">Última actualización: noviembre 2026</p>
      <h4>1. Reservas</h4><p>Las reservas se hacen en la app. Llega 15 minutos antes para tu registro y equipo. Si llegas tarde, el tiempo perdido se descuenta de tu sesión.</p>
      <h4>2. Precios y pago</h4><p>El total que ves en la app es el precio de tu sesión con extras. El pago se realiza en recepción antes de entrar.</p>
      <h4>3. Cancelaciones</h4><p>Puedes cancelar desde Reservar → Mis reservas hasta 24 horas antes sin costo.</p>
      <h4>4. Edad</h4><p>KRSH es para mayores de 18 años. De 15 a 17 años, tu mamá, papá o tutor tiene que venir contigo a firmar la carta responsiva en recepción y mostrar su INE. Menores de 15 no pueden entrar.</p>
      <h4>5. Seguridad</h4><p>Debes seguir las reglas de seguridad y las indicaciones del staff. Si no, la sesión puede terminar sin reembolso.</p>
      <h4>6. Daños</h4><p>Solo se rompen los objetos del cuarto. Los daños a paredes, puertas, cámaras o equipo se cobran aparte.</p>
      <h4>7. Fotos y video</h4><p>Solo tomamos fotos o video de tu sesión si tú lo pides o das permiso.</p>
      <h4>8. Tus datos</h4><p>Usamos tus datos solo para tus reservas y avisos de la app. Puedes borrar tu cuenta cuando quieras en Configuración → Eliminar cuenta.</p> <p><a href="privacidad.html" style="color:inherit;text-decoration:underline">Lee el aviso de privacidad completo</a>.</p>
    </div>`,
  },

  reglas: {
    titulo: "Reglamento",
    html: () => `<div class="texto">
      <p class="grupo-tit" style="margin:4px 0 6px">KRSH · Rage Room</p>
      <h3 class="anton">Reglamento general y normas de seguridad</h3>
      <p class="muted" style="font-size:14px;line-height:1.5">${REGLAMENTO_INTRO}</p>
      <div class="reglamento">${reglamentoHTML(ic)}</div>
      <p class="rg-final anton">${REGLAMENTO_FINAL}</p>
    </div>`,
  },

  amigos: {
    titulo: "Amigos",
    derecha: `<button type="button" class="btn-redondo" data-abrir="encontrar" aria-label="Agregar amigos">${ic("persona-mas")}</button>`,
    html: () => `<div class="texto"><div id="sol-amigos">${bloqueSolicitudes()}</div><div id="lista-amigos"><p class="muted">Cargando…</p></div>
      <div class="aviso-sala" style="margin-top:18px">${ic("personas")}<span><b>¿Cómo agrego amigos?</b>Comparte tu enlace o tu código QR, búscalos por nombre, o invítalos en "¿Quiénes vienen?" al reservar.</span></div></div>`,
    montar: async (el) => {
      const { data, error } = await sb.rpc("mis_amigos");
      const cont = $("#lista-amigos", el);
      if (error) { cont.innerHTML = `<p class="muted">No se pudieron cargar tus amigos.</p>`; return; }
      cont.innerHTML = (data || []).length ? `<p class="grupo-tit" style="margin:4px 4px 8px">${data.length} amigo${data.length > 1 ? "s" : ""}</p><div class="grupo">${data.map((a) => `
        <button type="button" class="fila-opt amigo" data-ver-amigo="${a.id}"><span class="am-av grande">${personajeSVG(a.personaje)}</span><span class="fo-t">${esc(a.nombre || "Amigo")}<small>${a.veces > 0 ? `Vinieron juntos ${a.veces} ${a.veces > 1 ? "veces" : "vez"} · última: ${fechaCorta(a.ultima)}` : "Amigos en KRSH · todavía no vienen juntos"}</small></span>${ic("flecha")}</button>`).join("")}</div>`
        : `<div class="vacio-amigos">${ic("personas")}<b>Todavía no tienes amigos aquí</b><p class="muted">Comparte tu enlace o tu QR para que te agreguen.</p><button type="button" class="cta" data-abrir="encontrar" style="margin-top:8px">Agregar amigos</button></div>`;
    },
  },

  rotos: {
    titulo: "Objetos rotos",
    html: () => {
      const r = E.mias.find((x) => x.id === rotosVer);
      if (!r) return `<p class="muted">No encontramos esa sesión.</p>`;
      return `<div class="texto rotos">
        <p class="grupo-tit" style="margin:2px 2px 4px">${esc(paquete(r.paquete_id)?.nombre || "Sesión")} · ${esc(fechaCorta(r.fecha))}</p>
        <h3 class="anton" style="margin-top:0">¿Qué rompieron?</h3>
        <p class="muted">Cuenta lo que rompieron entre todos. Recepción lo revisa y, cuando lo confirme, se suma a tus logros.</p>
        <div class="grupo rotos-lista">${TIPOS_ROTOS.map(([k, t, i, d]) => `
          <div class="rot-fila"><span class="rot-ic">${ic(i)}</span><span class="rot-t"><b>${t}</b><small>${d}</small></span>
            <span class="stepper"><button type="button" data-rot="${k}" data-d="-1" disabled>−</button><b data-rot-n="${k}">0</b><button type="button" data-rot="${k}" data-d="1">+</button></span></div>`).join("")}
        </div>
        <div class="rot-total"><div><b id="rot-total">0</b><small>de ${topeRotos(r)} objetos como máximo</small></div><div class="rot-barra"><i id="rot-barra"></i></div></div>
        <button type="button" class="cta" id="rot-enviar" disabled>Mandar a recepción</button>
        <p class="muted chico" style="text-align:center;margin-top:10px">Solo se puede mandar una vez por sesión.</p>
      </div>`;
    },
    montar: (el) => {
      const r = E.mias.find((x) => x.id === rotosVer);
      if (!r) return;
      const tope = topeRotos(r), val = {};
      const pintar = () => {
        const tot = sumaRotos(val);
        TIPOS_ROTOS.forEach(([k]) => {
          $(`[data-rot-n="${k}"]`, el).textContent = val[k] || 0;
          $(`[data-rot="${k}"][data-d="-1"]`, el).disabled = !val[k];
          $(`[data-rot="${k}"][data-d="1"]`, el).disabled = tot >= tope;
        });
        $("#rot-total", el).textContent = tot;
        $("#rot-barra", el).style.width = `${Math.min(100, (tot / tope) * 100)}%`;
        $("#rot-enviar", el).disabled = !tot;
        $("#rot-enviar", el).textContent = tot ? `Mandar ${tot} objeto${tot > 1 ? "s" : ""} a recepción` : "Mandar a recepción";
      };
      el.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-rot]");
        if (b) { const k = b.dataset.rot; val[k] = Math.max(0, (val[k] || 0) + Number(b.dataset.d)); pintar(); return; }
        const env = e.target.closest("#rot-enviar");
        if (!env) return;
        env.disabled = true; env.textContent = "Mandando…";
        const { data, error } = await sb.rpc("reportar_objetos", { p_reserva: r.id, p_detalle: val });
        if (error) { pintar(); toast(/pagada|anotaste|trae hasta/.test(error.message) ? error.message : "No se pudo mandar. Intenta otra vez.", "mal"); return; }
        Object.assign(r, { rotos: { ...val }, rotos_total: data ?? sumaRotos(val), rotos_estado: "pendiente" });
        pintarTodo();
        toast("Listo. Recepción va a confirmar tus objetos.");
        atras();
      });
      pintar();
    },
  },

  encontrar: {
    titulo: "Agregar amigos",
    html: () => `<div class="texto enc">
      ${solicitudesNuevas().length ? `<button type="button" class="enc-aviso" data-abrir="amigos"><span class="sol-n">${solicitudesNuevas().length}</span><b>Tienes ${solicitudesNuevas().length === 1 ? "1 solicitud" : `${solicitudesNuevas().length} solicitudes`} de amistad</b>${ic("flecha")}</button>` : ""}
      <h3 class="anton enc-tit">Encuentra a tus amigos</h3>
      <button type="button" class="enc-btn" data-enc-buscar><span class="enc-ic">${ic("lupa")}</span><b>Buscar por nombre</b>${ic("flecha")}</button>
      <div class="enc-busca" hidden><input class="inp" id="enc-q" placeholder="Escribe su nombre" autocomplete="off" maxlength="40"><div id="enc-res"></div></div>
      <button type="button" class="enc-btn" data-compartir-amigo><span class="enc-ic av">${avatarHTML()}<i>${ic("compartir")}</i></span><b>Compartir enlace para agregarte</b>${ic("flecha")}</button>
      <button type="button" class="enc-btn" data-wapp-amigo><span class="enc-ic">${ic("chat")}</span><b>Enviar mi enlace por WhatsApp</b>${ic("flecha")}</button>
      <button type="button" class="enc-btn" data-qr-mio><span class="enc-ic">${ic("qr")}</span><b>Mostrar mi código QR</b>${ic("flecha")}</button>
      <h3 class="anton enc-sub">Sugerencias de amigos</h3>
      <div class="sug-carrusel" id="sug-amigos"><p class="muted">Cargando…</p></div>
    </div>`,
    montar: async (el) => {
      const ya = new Set();
      const fila = (p) => `<div class="enc-fila"><span class="am-av grande">${personajeSVG(p.personaje)}</span><b>${esc(p.nombre)}</b>${botonAmigo(p.id, estadoAmigo(p.id, ya))}</div>`;
      $("[data-enc-buscar]", el).addEventListener("click", () => { const b = $(".enc-busca", el); b.hidden = !b.hidden; if (!b.hidden) $("#enc-q", el).focus(); });
      let t = 0, n = 0;
      $("#enc-q", el).addEventListener("input", (e) => {
        clearTimeout(t); const q = e.target.value.trim(); const res = $("#enc-res", el);
        if (q.length < 2) { res.innerHTML = ""; return; }
        t = setTimeout(async () => {
          const k = ++n; const { data } = await sb.rpc("buscar_personas", { q }); if (k !== n) return;
          res.innerHTML = (data || []).length ? data.map(fila).join("") : `<p class="muted chico" style="padding:10px 4px">Nadie con ese nombre todavía. Mándale tu enlace para que se registre.</p>`;
        }, 220);
      });
      const [{ data: mios }, { data: sug }] = await Promise.all([sb.rpc("mis_amigos"), sb.rpc("sugerencias_amigos")]);
      (mios || []).forEach((a) => ya.add(a.id));
      let ocultas = []; try { ocultas = JSON.parse(localStorage.getItem("krsh-sug-ocultas") || "[]"); } catch {}
      const lista = (sug || []).filter((s) => !ocultas.includes(s.id) && !ya.has(s.id));
      $("#sug-amigos", el).innerHTML = lista.length ? lista.map((s) => `
        <div class="sug-card" data-sug-card="${s.id}">
          <button type="button" class="sug-x" data-ocultar-sug="${s.id}" aria-label="Quitar sugerencia">${ic("cerrar")}</button>
          <span class="am-av xl">${personajeSVG(s.personaje)}</span>
          <b>${esc(s.nombre)}</b><small>Amigo de ${esc((s.por || "").split(" ")[0])}</small>
          ${botonAmigo(s.id, estadoAmigo(s.id, ya))}
        </div>`).join("")
        : `<p class="muted chico sug-vacio">Cuando tengas más amigos aquí, te sugerimos a quién más conoces.</p>`;
    },
  },

  paquete: {
    titulo: "Paquete",
    html: () => {
      const p = paquete(paqueteVer);
      if (!p) return `<p class="muted">Este paquete ya no está disponible.</p>`;
      const lista = (arr, icono) => `<div class="grupo pq-lista">${arr.map((x) => `<div class="pq-li">${iconoLinea(icono === "auto" ? iconoIncluye(x) : iconoEsp(x))}<span>${esc(x)}</span></div>`).join("")}</div>`;
      return `<div class="texto pq">
        ${p.imagen ? `<img class="pq-img" src="${esc(p.imagen)}" alt="">` : ""}
        <p class="grupo-tit" style="margin:14px 2px 4px">${esc(p.grupo || (p.seccion === "especiales" ? "Experiencia especial" : "Paquete principal"))}</p>
        <h3 class="anton pq-nombre">${esc(p.nombre)}</h3>
        <div class="pq-precio anton">${dinero(p.precio)}</div>
        <p class="pq-resumen">${esc(resumenPaquete(p))}</p>
        ${p.lema ? `<p class="pq-lema">${esc(p.lema)}</p>` : ""}
        ${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ""}
        ${(p.especificaciones || []).length ? `<h3 class="anton">Especificaciones</h3>${lista(espConCreditos(p), "esp")}` : ""}
        ${(p.incluye || []).length ? `<h3 class="anton">Incluye</h3>${lista(p.incluye, "auto")}` : ""}
        ${p.ideal_para ? `<h3 class="anton">Ideal para</h3><p>${esc(p.ideal_para)}</p>` : ""}
        <button type="button" class="cta pq-cta" data-elegir-paquete="${p.id}">Reservar ${esc(p.nombre)} · ${dinero(p.precio)}</button>
      </div>`;
    },
  },

  conoce: {
    titulo: "Conoce KRSH",
    html: () => `<div class="texto">
      <div class="conoce-hero"><span class="logo-krsh grande" role="img" aria-label="KRSH Rage Room"><img class="lk-claro" src="img/logo-app.png" alt=""><i class="lk-letras"></i><i class="lk-sub"></i></span></div>
      <h3 class="anton">¿De qué se trata?</h3>
      <p>Un rage room es un cuarto cerrado y seguro donde puedes romper cosas a propósito: platos, botellas, monitores, impresoras… En KRSH te damos el equipo, las armas y las cosas para destruir. Tú entras, pones tu música y te desahogas.</p>
      <h3 class="anton">Cómo funciona</h3>
      <div class="pasos">${[["01", "Reserva", "Aparta tu sala en la app."], ["02", "Equípate", "Overol, casco con careta, guantes y botas."], ["03", "Destruye", "Pon tu música y rompe todo."], ["04", "Sal nuevo", "Te vas ligero. El desorden es nuestro."]]
        .map(([n, t, d]) => `<div class="paso"><b class="anton">${n}</b><div><b>${t}</b><p>${d}</p></div></div>`).join("")}</div>
      <h3 class="anton">Lo que ofrecemos</h3>
      <div class="grupo">${[["botella", "Cosas para romper", "Platos, vasos, botellas y loza."], ["teclado", "Electrónicos", "Teclados, monitores e impresoras."], ["martillo", "Armas", "Bates, mazos, tubos y sartenes."], ["casco", "Equipo de protección", "Todo incluido."], ["pastel", "Fiestas y grupos", "Cumpleaños y eventos de empresa."]]
        .map(([i, t, d]) => `<div class="fila-opt estatica"><span class="fo-ic">${ic(i)}</span><span class="fo-t">${t}<small>${d}</small></span></div>`).join("")}</div>
      <h3 class="anton">Visítanos</h3>
      <div class="grupo">
        <div class="fila-opt estatica"><span class="fo-ic">${ic("casa")}</span><span class="fo-t">Calle Ejemplo 123, Col. Centro<small>Tu ciudad, México</small></span></div>
        <div class="fila-opt estatica"><span class="fo-ic">${ic("reloj")}</span><span class="fo-t">Martes a domingo<small>14:00 a 21:00</small></span></div>
      </div>
    </div>`,
  },

  amigo: {
    titulo: "Perfil",
    clase: "ap-cuerpo",
    html: () => `<div id="am-perfil"><div class="ap-cargando"><span class="ap-banner"></span><p class="muted">Cargando…</p></div></div>`,
    montar: async (el) => {
      const { data, error } = await sb.rpc("perfil_amigo", { p_id: amigoVer });
      const cont = $("#am-perfil", el);
      if (error || !data) { cont.innerHTML = `<div class="vacio">${ic("personas")}<p>No se pudo abrir este perfil.</p></div>`; return; }
      cont.innerHTML = perfilAmigoHTML(data);
      cont.addEventListener("click", (e) => {
        if (!e.target.closest("[data-ap-todos]")) return;
        $(".ap-medallas", cont).classList.add("todas");
        e.target.closest("[data-ap-todos]").remove();
      });
    },
  },

  temporada: {
    titulo: "Temporada",
    clase: "tp-cuerpo",
    html: () => temporadaHTML(),
    montar: montarTemporada,
  },

  personaje: {
    titulo: "Mi personaje",
    derecha: `<button class="pill-guardar" id="pj-guardar">Guardar</button>`,
    clase: "pj-cuerpo",
    html: () => `<div class="pj-escenario">
        <button class="pj-azar" id="pj-azar" aria-label="Al azar">${ic("dados")}</button>
        <div class="pj-grande" id="pj-vista"></div>
        <input class="pj-nombre" id="pj-nombre" maxlength="24" placeholder="Nombre de tu personaje"></div>
      <div class="seg pj-modo" id="pj-modo"><button type="button" data-modo="disfraces" class="on">${ic("casco")}Disfraces</button><button type="button" data-modo="personalizar">${ic("pincel")}Personalizar</button></div>
      <div class="pj-tabs" id="pj-tabs" hidden></div>
      <div id="pj-opciones" class="pj-opciones"></div>`,
    montar: montarEditor,
  },
};

// ---------- Editor de personaje ----------
function montarEditor(el) {
  let p = { ...PERSONAJE_BASE, ...(meta().personaje || IDEAS[0].p) };
  let cat = CATEGORIAS[0][0], modo = "disfraces";
  const vista = $("#pj-vista", el), opciones = $("#pj-opciones", el), tabs = $("#pj-tabs", el), nombre = $("#pj-nombre", el), modos = $("#pj-modo", el);
  nombre.value = meta().personaje?.nombre || "";
  const pintarVista = (rebote = true) => {
    vista.innerHTML = personajeSVG(p);
    if (rebote) vista.animate([{ transform: "scale(.92)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" });
  };
  const muestra = (cambio) => personajeSVG({ ...p, ...cambio });
  tabs.innerHTML = CATEGORIAS.map((c) => [c[0], c[1]]).map(([k, t]) => `<button data-cat="${k}" class="${k === cat ? "on" : ""}">${t}</button>`).join("");
  function pintarOpciones() {
    if (modo === "disfraces") {
      const verTemp = Object.entries(DISFRACES).filter(([, d]) => E.temp && (E.temp.hoy <= E.temp.fin || tieneDisfraz(d)));
      const origen = (d) => d.origen === "semana" ? `Semana ${d.semana}` : d.origen === "cofre" ? "Cofre raro" : "Pase de 30 días";
      opciones.innerHTML = (verTemp.length ? `
        <button type="button" class="pj-sec temp" data-abrir="temporada"><span><b class="anton">Temporada Héroes</b><small>Gánalos en diciembre con premios diarios, retos y cofres</small></span>${ic("flecha")}</button>
        <div class="pj-disfraces">${verTemp.map(([id, d]) => {
          const tiene = tieneDisfraz(d);
          return `<button type="button" class="pj-disf ${tiene ? "" : "bloq"} o-${d.origen}" data-disfraz="${id}"><span class="pj-mini">${personajeSVG(d.p)}${tiene ? "" : `<i class="pj-candado">${ic("candado")}</i>`}</span><b>${d.nombre}</b><small class="pj-orig">${tiene ? "Ya es tuyo" : origen(d)}</small></button>`;
        }).join("")}</div>` : "") + `
        <div class="pj-sec"><span><b class="anton">Para empezar</b><small>Gratis. Después cambia lo que quieras en Personalizar.</small></span></div>
        <div class="pj-ideas">${IDEAS.map((i, n) => `<button class="pj-idea" data-idea="${n}"><span class="pj-mini">${personajeSVG(i.p)}</span><b>${i.nombre}</b><small>${i.desc}</small></button>`).join("")}</div>`;
      return;
    }
    const [clave, , lista, colorClave, paleta, colorNombre] = CATEGORIAS.find((c) => c[0] === cat);
    let html = "";
    if (lista) html += `<div class="pj-grid">${lista.map(([v, t]) => {
      const b = bloqueo(clave, v);
      return `<button class="pj-op ${p[clave] === v ? "on" : ""} ${b ? "bloq" : ""} ${b?.temporada ? "temp" : ""}" data-k="${clave}" data-v="${v}"><span class="pj-mini">${muestra({ [clave]: v })}${b ? `<i class="pj-candado">${ic(b.temporada ? "escudo" : "candado")}</i>` : ""}</span><small>${t}</small>${b ? (b.temporada ? `<em class="pj-precio temp">Temporada</em>` : `<em class="pj-precio">${ic("moneda")}${b.monedas}</em>`) : ""}</button>`;
    }).join("")}</div>`;
    const nBloq = lista ? lista.filter(([v]) => bloqueo(clave, v)).length : 0;
    const nTemp = lista ? lista.filter(([v]) => bloqueo(clave, v)?.temporada).length : 0;
    if (nBloq > nTemp) html = `<div class="pj-tienda-nota">${ic("candado")}<span>Las cosas con candado se desbloquean al subir de nivel con tus logros, o cómpralas ya con tus monedas. Tienes <b>${misMonedas()}</b>.</span></div>` + html;
    if (nTemp) html = `<div class="pj-tienda-nota temp">${ic("escudo")}<span>Las cosas con escudo son de la <b>Temporada Héroes</b>. Se ganan con premios diarios, retos y cofres.</span></div>` + html;
    if (paleta) {
      html += `<p class="grupo-tit">${colorNombre}</p><div class="pj-colores">${paleta.map((c, i) => {
        const v = colorClave === "piel" ? i : c;
        const b = colorClave === "piel" ? bloqueo("piel", i) : null;
        return `<button class="pj-color ${p[colorClave] === v ? "on" : ""} ${b ? "bloq" : ""}" style="--c:${c}" data-k="${colorClave}" data-v="${v}" aria-label="Color">${b ? ic("escudo") : ""}</button>`;
      }).join("")}</div>`;
    }
    opciones.innerHTML = html;
  }
  modos.addEventListener("click", (e) => {
    const b = e.target.closest("[data-modo]");
    if (!b || b.dataset.modo === modo) return;
    modo = b.dataset.modo;
    $$("button", modos).forEach((x) => x.classList.toggle("on", x === b));
    tabs.hidden = modo !== "personalizar";
    opciones.scrollTop = 0;
    pintarOpciones();
    opciones.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
  });
  tabs.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    cat = b.dataset.cat;
    $$("button", tabs).forEach((x) => x.classList.toggle("on", x === b));
    tabs.scrollTo({ left: b.offsetLeft - tabs.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" });
    opciones.scrollTop = 0;
    pintarOpciones();
    opciones.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
  });
  opciones.addEventListener("click", (e) => {
    const idea = e.target.closest("[data-idea]");
    if (idea) {
      const I = IDEAS[+idea.dataset.idea];
      p = { ...PERSONAJE_BASE, ...I.p };
      if (!nombre.value.trim() || IDEAS.some((x) => x.nombre === nombre.value.trim())) nombre.value = I.nombre;
      pintarVista();
      return;
    }
    const df = e.target.closest("[data-disfraz]");
    if (df) {
      const D = DISFRACES[df.dataset.disfraz];
      p = { ...PERSONAJE_BASE, ...D.p };
      pintarVista();
      const bl = CATEGORIAS.map(([clave]) => bloqueo(clave, p[clave])).find(Boolean);
      if (bl) hojaComprar(bl, D);
      return;
    }
    const b = e.target.closest("[data-k]");
    if (!b) return;
    const k = b.dataset.k, v = k === "piel" ? +b.dataset.v : b.dataset.v;
    p[k] = v;
    pintarVista();
    pintarOpciones();
    const bl = bloqueo(k, v);
    if (bl) hojaComprar(bl);
  });
  // Hoja para comprar una cosa bloqueada (mientras, ya la ves puesta para probarla)
  function hojaComprar(bl, disfraz = null) {
    if (bl.temporada) {
      abrirHoja(`
        <div class="tienda-pj"><span class="pj-mini">${personajeSVG(p)}</span><i class="temp">${ic("escudo")}</i></div>
        <h3 class="anton" style="text-align:center">${esc(disfraz ? disfraz.nombre : bl.nombre)}</h3>
        <p class="muted" style="text-align:center">${esc(disfraz ? (disfraz.origen === "semana" ? `Disfraz de la semana ${disfraz.semana}: completa los 3 retos de esa semana.` : disfraz.origen === "cofre" ? "Sale en un cofre raro de la Temporada Héroes." : disfraz.desc) : bl.como)}</p>
        <p class="muted chico" style="text-align:center;margin-top:6px">Ya lo ves puesto para que lo pruebes. Para guardarlo, primero hay que ganarlo.</p>
        <button type="button" class="cta" data-cerrar-hoja data-abrir="temporada" style="margin-top:14px">Ver la Temporada Héroes</button>
        <button type="button" class="cta gris" data-cerrar-hoja style="margin-top:10px">Ahora no</button>`);
      return;
    }
    const L = calcularLogros(), saldo = misMonedas(), falta = bl.monedas - saldo;
    const nv = NIVELES[bl.nivel];
    abrirHoja(`
      <div class="tienda-pj"><span class="pj-mini">${personajeSVG(p)}</span><i>${ic("candado")}</i></div>
      <h3 class="anton" style="text-align:center">${esc(bl.nombre)}</h3>
      <p class="muted" style="text-align:center">Se desbloquea gratis en <b>Nivel ${bl.nivel + 1} · ${nv[1]}</b>. Te faltan ${Math.max(0, nv[0] - L.puntos)} puntos de logros.</p>
      <div class="tienda-saldo"><span class="moneda">${ic("moneda")}</span><span>Tienes <b>${saldo}</b> monedas</span></div>
      <button type="button" class="cta" id="btn-comprar" ${falta > 0 ? "disabled" : ""}>${falta > 0 ? `Te faltan ${falta} monedas` : `Comprar por ${bl.monedas} monedas`}</button>
      <button type="button" class="cta gris" data-cerrar-hoja style="margin-top:10px">Ahora no</button>`, (h) => {
      $("#btn-comprar", h).addEventListener("click", async (e) => {
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = "Comprando…";
        const { error } = await sb.rpc("comprar_articulo", { p_articulo: bl.k });
        if (error) { btn.disabled = false; btn.textContent = `Comprar por ${bl.monedas} monedas`; toast(/alcanzan/.test(error.message) ? "No te alcanzan las monedas." : "No se pudo comprar. Intenta otra vez.", "mal"); return; }
        await cargarMonedas();
        E.articulos.add(bl.k);
        cerrarHoja();
        pintarOpciones();
        pintarPerfil();
        toast(`Desbloqueaste ${bl.nombre}. −${bl.monedas} monedas`);
      });
    });
  }
  $("#pj-azar", el).addEventListener("click", () => {
    const azar = (a) => a[Math.floor(Math.random() * a.length)];
    CATEGORIAS.forEach(([clave, , lista, colorClave, paleta]) => {
      if (lista) p[clave] = azar(lista.filter(([v]) => !bloqueo(clave, v)))[0];
      if (paleta) p[colorClave] = colorClave === "piel" ? azar(paleta.map((_, i) => i).filter((i) => !bloqueo("piel", i))) : azar(paleta);
    });
    pintarVista(); pintarOpciones();
  });
  $("#pj-guardar", el).addEventListener("click", async (e) => {
    const b = e.currentTarget;
    const pendiente = CATEGORIAS.map(([clave]) => bloqueo(clave, p[clave])).find(Boolean);
    if (pendiente) { toast(pendiente.temporada ? `${pendiente.nombre} es de la Temporada Héroes. Gánalo o quítalo para guardar.` : `${pendiente.nombre} está bloqueado. Cómpralo o quítalo para guardar.`, "mal"); hojaComprar(pendiente); return; }
    b.disabled = true; b.textContent = "…";
    const { data, error } = await sb.auth.updateUser({ data: { personaje: { ...p, nombre: nombre.value.trim() } } });
    b.disabled = false; b.textContent = "Guardar";
    if (error) { toast(errorEnEspanol(error), "mal"); return; }
    E.user = data.user;
    pintarTodo();
    toast("Personaje guardado");
    atras();
  });
  pintarVista(false);
  pintarOpciones();
}

// ---------- Cerrar sesión y eliminar cuenta ----------
document.addEventListener("click", async (e) => {
  if (e.target.closest("#btn-salir")) { await sb.auth.signOut(); return; }
  if (e.target.closest("#btn-eliminar")) {
    abrirHoja(`
      <div class="hoja-ic rojo">${ic("basura")}</div>
      <h3 class="anton">¿Eliminar tu cuenta?</h3>
      <p class="muted">Se borran tus datos, tu personaje, tus logros y tus monedas. Tus reservas próximas se cancelan. Esto no se puede deshacer.</p>
      <label class="form" style="margin-top:14px"><span style="font-weight:600;font-size:14px">Escribe <b>ELIMINAR</b> para confirmar</span><input id="confirmar-borrar" class="inp" autocomplete="off"></label>
      <button class="btn-borrar lleno" id="si-eliminar" disabled>Eliminar mi cuenta</button>
      <button class="cta gris" data-cerrar-hoja style="margin-top:10px">Cancelar</button>
      <p class="msg" id="borrar-msg"></p>`, (h) => {
      const inp = $("#confirmar-borrar", h), si = $("#si-eliminar", h);
      inp.addEventListener("input", () => (si.disabled = inp.value.trim().toUpperCase() !== "ELIMINAR"));
      si.addEventListener("click", async () => {
        si.disabled = true;
        msg($("#borrar-msg"), "Eliminando…");
        const { error } = await sb.rpc("eliminar_mi_cuenta");
        if (error) { msg($("#borrar-msg"), errorEnEspanol(error), "mal"); si.disabled = false; return; }
        cerrarHoja();
        await sb.auth.signOut();
      });
    });
  }
});

// =====================================================
//  ACTUALIZACIONES
//  Cuando subas una versión nueva a Netlify, cambia el número en version.json.
//  La app lo revisa al abrirse, al regresar a ella y cada 5 minutos.
//  Si cambió, sale el aviso "Nueva actualización disponible".
// =====================================================
let versionCargada = null;
async function versionEnServidor() {
  try {
    const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()).version || null;
  } catch { return null; }
}
async function revisarActualizacion() {
  if (esNativo) return; // en la app de iPhone las versiones llegan por la App Store
  const v = await versionEnServidor();
  if (!v) return;
  if (!versionCargada) { versionCargada = v; return; }
  if (v !== versionCargada) mostrarAvisoActualizacion(v);
}
function mostrarAvisoActualizacion(v) {
  if ($("#aviso-update")) return;
  const a = document.createElement("div");
  a.id = "aviso-update";
  a.className = "aviso-update";
  a.innerHTML = `<span class="au-ic">${ic("rayo")}</span><span class="au-t"><b>Nueva actualización disponible</b><small>Versión ${esc(v)}</small></span><button class="au-btn" id="btn-actualizar">Actualizar</button>`;
  ($("#app").hidden ? document.body : $("#app")).appendChild(a);
  requestAnimationFrame(() => a.classList.add("ver"));
  $("#btn-actualizar").addEventListener("click", () => {
    a.classList.add("cargando");
    $("#btn-actualizar").textContent = "Reiniciando…";
    // Recarga la app desde el servidor (sin borrar el ícono ni la sesión)
    setTimeout(() => location.replace(location.pathname + "?v=" + encodeURIComponent(v)), 350);
  });
}
revisarActualizacion();
setInterval(revisarActualizacion, 5 * 60 * 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) revisarActualizacion(); });

// =====================================================
//  PINTAR TODO + EN VIVO
// =====================================================
function pintarTodo() {
  pintarInicio();
  pintarReservar();
  pintarMis();
  pintarHistorial();
  pintarLogros();
  pintarAvisos();
  pintarPerfil();
  actualizarNativo();
}

// =====================================================
//  APP DE IPHONE: widget, Siri y Actividad en Vivo
//  Le pasa al iPhone la próxima reserva, el nivel y la racha.
// =====================================================
const inicioDe = (r) => new Date(`${r.fecha}T${r.hora.padStart(5, "0")}:00`);
// v2.1.1 · Widget "Mi personaje": foto PNG del personaje (240 px).
// Solo se dibuja y se manda cuando cambias tu personaje.
const NIVELES_EN = ["Rookie", "Plate smasher", "Destroyer", "Demolisher", "Hurricane", "Apocalypse", "Legend"];
let fotoWidget = { clave: null, png: null, enviada: null };
async function fotoPersonaje() {
  const pj = meta().personaje;
  if (!pj) return null;
  const clave = JSON.stringify(pj);
  if (fotoWidget.clave === clave) return fotoWidget.png;
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(personajeSVG(pj).replace("<svg ", '<svg width="240" height="240" '));
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = 240;
  c.getContext("2d").drawImage(img, 0, 0, 240, 240);
  fotoWidget = { ...fotoWidget, clave, png: c.toDataURL("image/png") };
  return fotoWidget.png;
}
function actualizarNativo() {
  if (!esNativo || !E.user) return;
  clearTimeout(actualizarNativo.t);
  actualizarNativo.t = setTimeout(async () => {
    try {
      const png = await fotoPersonaje().catch(() => null);
      const mandarFoto = png && fotoWidget.enviada !== fotoWidget.clave;
      const r = proximas()[0];
      const L = calcularLogros();
      const ini = r ? inicioDe(r) : null;
      const fin = r ? new Date(ini.getTime() + Math.max(15, Number(duracion(r).total) || MINUTOS_SESION) * 60000) : null;
      const nombrePaq = r ? paquete(r.paquete_id)?.nombre || "Sesión" : "";
      guardarWidget({
        nombre: meta().nombre?.split(" ")[0] || "",
        idioma: idiomaActual(),
        proxima: r ? { codigo: codigo(r), paquete: nombrePaq, inicio: ini.getTime() / 1000, fin: fin.getTime() / 1000, personas: Number(r.personas) || 1 } : null,
        nivel: L.nivel,
        nombreNivel: NIVELES[L.nivel]?.[1] || null,
        racha: L.racha || 0,
        monedas: misMonedas(),
        actualizado: Date.now() / 1000,
        nombreNivelEn: NIVELES_EN[L.nivel] || null,
        xp: L.xp,
        xpMin: NIVELES[L.nivel]?.[0] ?? 0,
        xpSig: NIVELES[L.nivel + 1]?.[0] ?? null,
        ...(mandarFoto ? { avatar: png } : {}),
      });
      if (mandarFoto) fotoWidget.enviada = fotoWidget.clave;
      // Actividad en Vivo: desde 4 horas antes hasta que termina la sesión
      const ahora = Date.now();
      if (r && ini.getTime() - ahora < 4 * 3600000 && fin.getTime() > ahora) {
        actividadEnVivo({ codigo: codigo(r), paquete: nombrePaq, personas: Number(r.personas) || 1, inicio: ini.getTime(), fin: fin.getTime(), enIngles: idiomaActual() === "en" });
      } else {
        actividadEnVivo(null);
      }
    } catch (e) { console.warn("nativo", e); }
  }, 300);
}
// Siri: "Reservar en KRSH" / "Mis logros en KRSH"
function hacerAccionSiri(a) {
  if (!E.user || !a) return;
  if (a === "reservar" || a === "logros") ir(a);
}
alAccionSiri(hacerAccionSiri);
alVolver(async () => { actualizarNativo(); hacerAccionSiri(await accionSiri()); });
let timerVivo = null;
function arrancarEnVivo() {
  clearInterval(timerVivo);
  timerVivo = setInterval(async () => {
    if (document.hidden) return;
    await cargarOcupacion();
    pintarSalasVivo();
    pintarHorariosHoy();
    if (tabActual === "reservar") pintarReservar();
  }, 30000);
}
document.addEventListener("visibilitychange", async () => {
  if (!document.hidden && E.user) { await Promise.all([cargarOcupacion(), cargarMias()]); pintarTodo(); }
});

// =====================================================
//  ENTRAR / CREAR CUENTA
// =====================================================
const authMsg = $("#auth-msg");
$$("[data-auth-tab]").forEach((b) => b.addEventListener("click", () => {
  $$("[data-auth-tab]").forEach((x) => x.classList.toggle("on", x === b));
  $("#form-entrar").hidden = b.dataset.authTab !== "entrar";
  $("#form-registro").hidden = b.dataset.authTab !== "registro";
  msg(authMsg, "");
}));
$("#form-entrar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (!f.checkValidity()) { f.reportValidity(); return; }
  msg(authMsg, "Entrando…");
  const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
  if (error) msg(authMsg, errorEnEspanol(error), "mal");
});
// Fecha de nacimiento (obligatoria). De 15 a 17 años el tutor firma en recepción.
$("#reg-nac").innerHTML = campoNacimiento("");
const nacRegistro = montarNacimiento($("#reg-nac"));
$("#form-registro").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const nac = nacRegistro.valor();
  if (!f.nombre.value.trim()) { f.reportValidity(); return; }
  if (!nac) { msg(authMsg, "Elige tu fecha de nacimiento (día, mes y año).", "mal"); $("#reg-nac select").focus(); return; }
  const edad = edadDe(nac);
  if (edad < 5 || edad > 110) { msg(authMsg, "Revisa tu fecha de nacimiento.", "mal"); return; }
  if (edad < EDAD_MINIMA) { msg(authMsg, "KRSH es para personas de 15 años en adelante. No podemos crear tu cuenta.", "mal"); return; }
  if (!f.checkValidity()) { f.reportValidity(); return; }
  msg(authMsg, "Creando tu cuenta…");
  const datos = { nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), nacimiento: nac, idioma: idiomaGuardado() };
  const { data, error } = await sb.auth.signUp({
    email: f.email.value.trim(),
    password: f.password.value,
    options: { data: datos, emailRedirectTo: urlSitio("app.html") },
  });
  if (error) { console.error(error); msg(authMsg, errorEnEspanol(error), "mal"); return; }
  if (!data.session) msg(authMsg, "¡Cuenta creada! Revisa tu correo para confirmarla y luego entra.", "ok");
});

// La animación del logo dura ~1.7 s: no quitamos la pantalla de carga antes
const splashListo = new Promise((ok) => setTimeout(ok, matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : 1900));
function ocultarCarga() {
  const c = $("#cargando");
  if (c.hidden) return;
  c.classList.add("fuera");
  setTimeout(() => { c.hidden = true; c.classList.remove("fuera"); }, 360);
}
async function entrarALaApp(user) {
  E.user = user;
  // ¿Es del staff? (para mostrar "Panel de staff" en Perfil)
  sb.rpc("es_admin").then(({ data }) => { E.esAdmin = data === true; if (E.esAdmin && !$("#app").hidden) pintarPerfil(); }, () => {});
  // Si la pantalla de carga ya se había quitado (venía de "Entrar"), la animación se repite
  const espera = $("#cargando").hidden ? new Promise((ok) => setTimeout(ok, 1900)) : splashListo;
  $("#pantalla-entrar").hidden = true;
  $("#cargando").hidden = false;
  await cargarCatalogo();
  await Promise.all([cargarOcupacion(), cargarMias(), espera]);
  $("#app").hidden = false;
  ocultarCarga();
  pintarTodo();
  ir("inicio", false);
  marcarTab("inicio");
  pasos = [];
  requestAnimationFrame(moverLente);
  abrirDesdeLaPagina();
  armarHistoria();
  agregarPendiente();
  arrancarEnVivo();
  sincronizarPush();
  revisarWallet();
  accionSiri().then((a) => setTimeout(() => hacerAccionSiri(a), 400));
}
// Si vienen de la página (tocaron Reservar en un plan o en un horario), abrimos Reservar con eso elegido
function abrirDesdeLaPagina() {
  const q = new URLSearchParams(location.search);
  q.delete("v");
  q.delete("amigo");
  if (![...q.keys()].length) { if (location.search) history.replaceState(null, "", location.pathname); return; }
  // Desde la página: "Elegir Starter / Frequent / MAX" o "Armar mi membresía"
  const mem = q.get("membresia");
  if (mem) {
    history.replaceState(null, "", location.pathname);
    setTimeout(() => {
      ir("perfil");
      abrir("suscripciones");
      if (!E.mem || memViva()) return;              // si ya tienes una, ves la tuya
      if (mem === "custom" && E.mem.config.custom_activo) { memSel = { plan: null, conf: null, cambio: false }; setTimeout(() => abrir("custom"), 380); }
      else if (E.mem.planes.some((x) => x.id === mem)) { memSel = { plan: mem, conf: null, cambio: false }; setTimeout(() => abrir("suscribir"), 380); }
    }, 250);
    return;
  }
  const paq = Number(q.get("paquete")), fecha = q.get("fecha"), hora = q.get("hora");
  if (paq && paquete(paq)) { E.sel.paquete_id = paq; personasDelPaquete(paquete(paq)); }
  if (fecha && diasDisponibles().includes(fecha)) { E.sel.fecha = fecha; if (hora && HORARIOS.includes(hora)) E.sel.hora = hora; }
  history.replaceState(null, "", location.pathname);
  cambiarSub("nueva");
  pintarReservar();
  setTimeout(() => ir("reservar"), 250);
  toast(paq && paquete(paq) ? `Elegiste ${paquete(paq).nombre}. Termina tu reserva.` : "Termina tu reserva aquí.");
}
// La sesión guardada en este celular ya no sirve: la cerramos y mostramos "Entrar"
function sesionVencida() {
  clearTimeout(sesionVencida.t);
  sesionVencida.t = setTimeout(async () => {
    try { await sb.auth.signOut({ scope: "local" }); } catch {}
    usuarioId = null;
    location.replace(location.pathname);
  }, 1800);
}
function salirDeLaApp() {
  E.user = null; E.mias = [];
  clearInterval(timerVivo);
  $("#app").hidden = true;
  $("#pantalla-entrar").hidden = false;
  splashListo.then(ocultarCarga);
  if (amigoPendiente) setTimeout(() => toast("Entra o crea tu cuenta para agregar a tu amigo."), 1200);
}

// Logo que el staff puso en el panel (sección Página)
aplicarLogo(ajustesGuardados().logo_url);
cargarAjustes(sb).then((a) => aplicarLogo(a?.logo_url));

let usuarioId = "sin-revisar";
sb.auth.onAuthStateChange((_ev, sesion) => {
  const u = sesion?.user || null;
  if (u?.id === usuarioId) { if (u) E.user = u; return; }
  usuarioId = u?.id;
  setTimeout(() => (u ? entrarALaApp(u) : salirDeLaApp()), 0);
});
