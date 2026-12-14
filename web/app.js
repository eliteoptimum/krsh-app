// =====================================================
//  KRSH Rage Room - conexión con Supabase
//  Si algún día cambias de proyecto en Supabase,
//  solo cambia estas dos líneas:
// =====================================================
const SUPABASE_URL = "https://sseazzbijktxiooytmiq.supabase.co";
const SUPABASE_KEY = "sb_publishable_ciMT_YKKRtl7eRfDZKyKcg_UE0LiFgt";

// Horarios en los que se puede reservar: martes a domingo de 14:00 a 21:00 (el último empieza a las 20:00)
const HORARIOS = ["14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"];

// Días que está CERRADO (0 = domingo, 1 = lunes, 2 = martes … 6 = sábado)
const DIAS_CERRADOS = [1];

// =====================================================
import { conFotos } from "./fotos-paquetes.js";
import { createClient } from "./vendor/supabase.js";
import { icono } from "./iconos.js";
import { REGLAMENTO_INTRO, REGLAMENTO_FINAL, reglamentoHTML } from "./reglamento.js";
import { idiomaGuardado, idiomaActual, ponerIdioma, locale, alCambiarIdioma } from "./i18n.js";
import { edadDe, campoNacimiento, montarNacimiento } from "./edad.js";
import { cargarAjustes, aplicarLogo, ajustesGuardados } from "./ajustes.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (sel) => document.querySelector(sel);
const dinero = (n) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);
const escapar = (txt) =>
  String(txt ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Fechas en hora local (YYYY-MM-DD)
function fechaLocal(d = new Date()) {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
}
const HOY = fechaLocal();
function fechaBonita(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
}
function diaCerrado(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return DIAS_CERRADOS.includes(new Date(a, m - 1, d).getDay());
}
function horaYaPaso(iso, hora) {
  if (iso !== HOY) return false;
  const [h, min] = hora.split(":").map(Number);
  const ahora = new Date();
  return h * 60 + min <= ahora.getHours() * 60 + ahora.getMinutes();
}

// ---------- Menú en celular ----------
const toggle = $(".nav-toggle");
const links = $(".nav-links");
toggle.addEventListener("click", () => {
  const abierto = links.classList.toggle("abierto");
  toggle.setAttribute("aria-expanded", abierto);
});
links.addEventListener("click", (e) => {
  if (e.target.closest("a, button")) links.classList.remove("abierto");
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".nav-links, .nav-toggle")) {
    links.classList.remove("abierto");
    toggle.setAttribute("aria-expanded", false);
  }
});

$("#anio").textContent = new Date().getFullYear();

// =====================================================
//  PLANES
// =====================================================
// Íconos de las tarjetas de planes (se eligen por palabras del texto)
function iconoPara(texto) {
  const t = texto.toLowerCase();
  if (t.includes("protecci")) return "escudo";
  if (t.includes("música") || t.includes("musica") || t.includes("ambienta")) return "musica";
  if (t.includes("video")) return "video";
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
  return "rayo";
}
const resumenPlan = (p) => (p.resumen || `${p.max_personas > 1 ? `Hasta ${p.max_personas} personas` : "1 persona"} · ${p.duracion_min} min`) + (Number(p.creditos) > 0 ? ` · ${p.creditos} créditos${(p.rondas || 1) > 1 ? " por ronda" : ""}` : "");
const listaPlan = (arr, fn) => `<ul class="plan-list">${arr.map((x) => `<li>${icono(fn(x))}<span>${escapar(x)}</span></li>`).join("")}</ul>`;
// El presupuesto de créditos sale de la columna "creditos" (2.2.0), así el texto nunca queda viejo
const espConCreditos = (p) => (p.especificaciones || []).map((t) => Number(p.creditos) > 0 && /^Presupuesto: \d+ créditos/.test(t)
  ? `Presupuesto: ${p.creditos} créditos${(p.rondas || 1) > 1 ? " por ronda" : ""}.` : t);
const especificaciones = (p) => (p.especificaciones || []).length
  ? `<details class="plan-esp"><summary>Ver especificaciones</summary>${listaPlan(espConCreditos(p), iconoEsp)}</details>` : "";

function tarjetaPlan(p, n) {
  return `
    <article class="plan ${p.destacado ? "destacado" : ""}">
      ${p.imagen ? `<img class="plan-img" src="${escapar(p.imagen)}" alt="${escapar(p.nombre)}" loading="lazy">` : ""}
      <div class="plan-body">
        <p class="plan-name">${n ? n + " · " : ""}${escapar(p.nombre)}</p>
        <p class="plan-price">${dinero(p.precio)} <small>/ sesión</small></p>
        <div class="chips">
          <span class="chip">${icono("personas")}${escapar(resumenPlan(p))}</span>
          ${p.etiqueta ? `<span class="chip chip-accent">${escapar(p.etiqueta)}</span>` : ""}
        </div>
        ${p.lema ? `<p class="plan-lema">${escapar(p.lema)}</p>` : ""}
        ${p.descripcion ? `<p class="plan-desc">${escapar(p.descripcion)}</p>` : ""}
        <p class="plan-sub">Incluye</p>
        ${listaPlan(p.incluye || [], iconoPara)}
        ${p.ideal_para ? `<p class="plan-total"><b>Ideal para:</b> ${escapar(p.ideal_para)}</p>` : ""}
        ${especificaciones(p)}
        <a href="app.html" class="btn btn-block" data-paquete="${escapar(p.id)}">Reservar</a>
      </div>
    </article>`;
}
// Un grupo (por ejemplo Birthday Mayhem): una tarjeta con sus opciones por tamaño
function tarjetaGrupo(nombre, items) {
  const p = items[0];
  return `
    <article class="plan plan-grupo">
      ${p.imagen ? `<img class="plan-img" src="${escapar(p.imagen)}" alt="${escapar(nombre)}" loading="lazy">` : ""}
      <div class="plan-body">
        <p class="plan-name">${escapar(nombre)}</p>
        ${p.lema ? `<p class="plan-lema">${escapar(p.lema)}</p>` : ""}
        ${p.descripcion ? `<p class="plan-desc">${escapar(p.descripcion)}</p>` : ""}
        <div class="plan-opciones">${items.map((x) => `
          <a href="app.html" class="plan-opcion" data-paquete="${escapar(x.id)}">
            <span><b>${escapar(x.nombre)}</b><small>${escapar(resumenPlan(x))}</small></span>
            <span class="plan-opcion-precio">${dinero(x.precio)}</span>
          </a>`).join("")}</div>
        <p class="plan-sub">Incluye</p>
        ${listaPlan(p.incluye || [], iconoPara)}
        ${p.ideal_para ? `<p class="plan-total"><b>Ideal para:</b> ${escapar(p.ideal_para)}</p>` : ""}
        ${especificaciones(p)}
      </div>
    </article>`;
}
const TABS_WEB = [["principales", "Principales"], ["especiales", "Especiales"], ["cumple", "Cumpleaños"], ["membresias", "Membresías"]];
const tabDePlan = (p) => (p.grupo ? "cumple" : p.seccion || "principales");
function planesHTML(data) {
  const tabs = TABS_WEB.filter(([id]) => id === "membresias" ? !!MEM : data.some((p) => tabDePlan(p) === id));
  const paneles = tabs.map(([id], k) => {
    const lista = data.filter((p) => tabDePlan(p) === id);
    const tarjetas = id === "membresias" ? membresiasHTML()
      : id === "cumple"
      ? tarjetaGrupo(lista[0].grupo || "Cumpleaños", lista)
      : lista.map((p, i) => tarjetaPlan(p, id === "principales" ? String(i + 1).padStart(2, "0") : "")).join("");
    return `<div class="plans tab-plan" data-tab-plan="${id}" ${k ? "hidden" : ""}>${tarjetas}</div>`;
  }).join("");
  return `<div class="tabs-planes" role="tablist">${tabs.map(([id, t], k) => `<button type="button" role="tab" class="${k ? "" : "on"}" data-ver-tab="${id}">${t}</button>`).join("")}</div>${paneles}`;
}
// =====================================================
//  MEMBRESÍAS (mismos datos y textos que en la app)
// =====================================================
let MEM = null;
async function cargarMembresiasWeb() {
  try {
    const [c, t, b, be, p] = await Promise.all([
      supabase.from("membresia_config").select("*").maybeSingle(),
      supabase.from("membresia_tarifas").select("*").order("accesos"),
      supabase.from("membresia_bases").select("*").order("orden"),
      supabase.from("membresia_beneficios").select("*").order("orden"),
      supabase.from("membresia_planes").select("*").order("orden"),
    ]);
    if (c.error || !c.data || p.error) return;            // todavía no se corre el SQL de membresías
    MEM = { config: c.data, tarifas: (t.data || []).filter((x) => x.activo !== false), bases: (b.data || []).filter((x) => x.activo),
      beneficios: (be.data || []).filter((x) => x.activo !== false), planes: (p.data || []).filter((x) => x.activo !== false) };
    if (!MEM.planes.length && !(MEM.config.custom_activo && MEM.tarifas.length)) MEM = null;
  } catch { MEM = null; }
}
const FOTO_MEM = { starter: "img/mem/starter.jpg", frequent: "img/mem/frequent.jpg", max: "img/mem/max.jpg", custom: "img/mem/custom.jpg" };
const benDe = (id) => MEM.beneficios.find((b) => b.id === id);
const precioPaq = (nombre) => Number(planes.find((p) => p.nombre === nombre)?.precio || 0);
// Los puntos en rojo: iguales a los de la app
const puntosMem = (accesos, base, bens) => [`${accesos} accesos mensuales.`, `Cada acceso equivale a una experiencia ${base}.`,
  "Usa un acceso en una experiencia superior pagando la diferencia.",
  ...bens.map((b) => b.tipo === "descuento" ? `${b.nombre} en experiencias adicionales.` : `${b.nombre}.`)];
const listaRoja = (pts) => `<ul class="plan-list mem-list">${pts.map((t) => `<li>${icono("check-circulo")}<span>${escapar(t)}</span></li>`).join("")}</ul>`;
const listaGris = (pts) => `<ul class="plan-list">${pts.map(([ic, t]) => `<li>${icono(ic)}<span>${escapar(t)}</span></li>`).join("")}</ul>`;
const ESP_MEM = [
  ["calendario", "Se paga cada mes y se renueva sola hasta que canceles."],
  ["reloj", "Los accesos que no uses vencen al terminar el mes. No se acumulan."],
  ["persona", "Es individual: cada acceso es una reserva tuya y no se pasa a otra cuenta."],
  ["candado", "Puedes cancelar cuando quieras. Sigue activa hasta el final del mes que ya pagaste."],
  ["check", "Precios en pesos mexicanos con IVA."],
];
function tarjetaMembresia(p) {
  const valor = precioPaq(p.base) * p.accesos;
  return `
    <article class="plan mem-plan mem-${escapar(p.id)} ${p.recomendado ? "destacado" : ""}">
      <img class="plan-img" src="${FOTO_MEM[p.id] || FOTO_MEM.starter}" alt="${escapar(p.nombre)}" loading="lazy">
      <div class="plan-body">
        <p class="plan-name">${escapar(p.nombre)} ${p.recomendado ? `<span class="chip chip-accent mem-reco">Recomendado</span>` : ""}</p>
        <p class="plan-price">${dinero(p.precio)} <small>/ mes</small></p>
        ${listaRoja(puntosMem(p.accesos, p.base, (p.beneficios || []).map(benDe).filter(Boolean)))}
        <details class="plan-esp"><summary>Ver especificaciones</summary>${listaGris([
          ["caja", `Accesos al mes: ${p.accesos}.`],
          ["rayo", `Experiencia base: ${p.base}${precioPaq(p.base) ? ` (vale ${dinero(precioPaq(p.base))} cada una)` : ""}.`],
          ...(valor > p.precio ? [["regalo", `Vale ${dinero(valor)} en experiencias al mes.`]] : []),
          ...ESP_MEM])}</details>
        <a href="app.html?membresia=${escapar(p.id)}" class="btn btn-block">Elegir ${escapar(p.nombre.replace(/^KRSH /, ""))}</a>
      </div>
    </article>`;
}
// KRSH CUSTOM: como Birthday Mayhem, el precio sube según los accesos
function tarjetaCustom() {
  const C = MEM.config, base = MEM.bases[0]?.paquete || "First Break";
  const bens = MEM.beneficios;
  return `
    <article class="plan plan-grupo mem-plan mem-custom">
      <img class="plan-img" src="${FOTO_MEM.custom}" alt="KRSH Custom" loading="lazy">
      <div class="plan-body">
        <p class="plan-name">KRSH Custom</p>
        <p class="plan-lema">Arma tu membresía a tu medida.</p>
        <p class="plan-sub">Accesos al mes</p>
        <div class="plan-opciones">${MEM.tarifas.map((t) => `
          <a href="app.html?membresia=custom" class="plan-opcion mem-corta"><b>${t.accesos} accesos</b><span class="plan-opcion-precio">${dinero(t.precio)}<small> / mes</small></span></a>`).join("")}
          ${C.extra_activo && C.extra_max > 0 ? `<div class="plan-opcion mem-corta mem-extra"><b>Acceso adicional</b><span class="plan-opcion-precio">+${dinero(C.extra_precio)}<small> c/u</small></span></div>` : ""}
        </div>
        <p class="plan-sub">Incluye</p>
        ${listaRoja([`Cada acceso equivale a una experiencia ${base}.`, "Usa un acceso en una experiencia superior pagando la diferencia."])}
        ${bens.length ? `<p class="plan-sub">Beneficios que puedes agregar</p>
        <div class="plan-opciones">${bens.map((b) => `
          <div class="plan-opcion mem-corta mem-ben"><b>${escapar(b.nombre)}</b><span class="plan-opcion-precio">+${dinero(b.precio)}<small> / mes</small></span></div>`).join("")}</div>` : ""}
        <details class="plan-esp"><summary>Ver especificaciones</summary>${listaGris([
          ["caja", `De ${MEM.tarifas[0].accesos} a ${MEM.tarifas.at(-1).accesos + (C.extra_activo ? C.extra_max : 0)} accesos al mes${C.extra_activo && C.extra_max ? ` (hasta ${C.extra_max} adicionales)` : ""}.`],
          ...MEM.tarifas.map((t) => ["regalo", `${t.accesos} accesos valen ${dinero(precioPaq(base) * t.accesos)} en experiencias ${base}.`]),
          ...bens.map((b) => [b.tipo === "descuento" ? "check" : b.tipo === "cumpleanos" ? "pastel" : "rayo", `${b.nombre}: ${(b.descripcion || "").replace(/\.$/, "")}${b.min_accesos ? `. Desde ${b.min_accesos} accesos al mes` : ""}.`]),
          ...(bens.some((b) => b.grupo) ? [["candado", "Solo puedes elegir un descuento."]] : []),
          ["rayo", "Ves el precio en vivo mientras la armas en la app."],
          ...ESP_MEM])}</details>
        <a href="app.html?membresia=custom" class="btn btn-block">Armar mi membresía</a>
      </div>
    </article>`;
}
function membresiasHTML() {
  return MEM.planes.map(tarjetaMembresia).join("") + (MEM.config.custom_activo && MEM.tarifas.length ? tarjetaCustom() : "");
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ver-tab]");
  if (!b) return;
  document.querySelectorAll("[data-ver-tab]").forEach((x) => x.classList.toggle("on", x === b));
  document.querySelectorAll("[data-tab-plan]").forEach((x) => { x.hidden = x.dataset.tabPlan !== b.dataset.verTab; });
});

async function cargarPaquetes() {
  const lista = $("#lista-paquetes");

  const { data, error } = await supabase
    .from("paquetes")
    .select("*")
    .eq("activo", true)
    .order("orden", { ascending: true });

  if (error || !data || data.length === 0) {
    console.error("No se pudieron cargar los planes:", error);
    lista.innerHTML = `<p class="error">No pudimos cargar los planes en este momento. Escríbenos por WhatsApp y con gusto te atendemos.</p>`;
    return;
  }

  planes = conFotos(data);
  await cargarMembresiasWeb();
  lista.innerHTML = planesHTML(planes);
}
let planes = [];

// =====================================================
//  DISPONIBILIDAD
//  Pregunta a Supabase qué horarios ya están llenos ese día.
//  (No muestra datos de otras personas, solo las horas.)
// =====================================================
async function horasOcupadas(fecha) {
  const { data, error } = await supabase.rpc("horarios_ocupados", { dia: fecha });
  if (error) {
    console.error("No se pudo checar la disponibilidad:", error);
    return null;
  }
  return new Set((data || []).map((r) => r.hora));
}

// Calcula, para un día, la lista de horarios con su estado
async function horariosDelDia(fecha) {
  if (!fecha || fecha < HOY) return { motivo: "Elige un día de hoy en adelante." };
  if (diaCerrado(fecha)) return { motivo: "Ese día estamos cerrados. ¡Elige otro!" };
  const ocupadas = await horasOcupadas(fecha);
  if (!ocupadas) return { motivo: "No pudimos checar la disponibilidad. Intenta de nuevo en un momento." };
  return {
    lista: HORARIOS.map((h) => ({ hora: h, libre: !ocupadas.has(h) && !horaYaPaso(fecha, h) })),
  };
}

const fechaDisp = $("#fecha-disponibilidad");
const cajaHorarios = $("#horarios");
fechaDisp.min = HOY;
fechaDisp.value = HOY;

async function pintarDisponibilidad() {
  const fecha = fechaDisp.value;
  cajaHorarios.innerHTML = `<p class="slots-msg">Checando…</p>`;
  const r = await horariosDelDia(fecha);
  if (fechaDisp.value !== fecha) return; // cambió mientras cargaba
  if (r.motivo) {
    cajaHorarios.innerHTML = `<p class="slots-msg">${r.motivo}</p>`;
    return;
  }
  const libres = r.lista.filter((x) => x.libre).length;
  cajaHorarios.innerHTML =
    r.lista
      .map((x) => `<button type="button" class="slot" data-hora="${x.hora}" ${x.libre ? "" : "disabled"}>${x.hora}<small>${x.libre ? "Libre" : "Ocupado"}</small></button>`)
      .join("") +
    `<p class="slots-msg">${libres === 0 ? "Este día ya está lleno. Prueba con otro." : `${fechaBonita(fecha)}: ${libres} horario${libres > 1 ? "s" : ""} libre${libres > 1 ? "s" : ""}.`}</p>`;
}
fechaDisp.addEventListener("change", pintarDisponibilidad);

// =====================================================
//  RESERVAR = CREAR CUENTA Y SEGUIR EN LA APP
//  Al tocar "Reservar" en un plan o un horario libre:
//   - si ya tiene cuenta, se va directo a la app con eso elegido
//   - si no, se abre "Mi cuenta" para crearla y luego se va a la app
// =====================================================
let usuario = null;
let pendiente = null; // { paquete, fecha, hora }
const dialogo = $("#dialogo-cuenta");
const authMsg = $("#auth-mensaje");
const formEntrar = $("#form-entrar");
const formRegistro = $("#form-registro");
const aviso = $("#cuenta-aviso");

function mostrar(caja, texto, tipo) {
  caja.textContent = texto;
  caja.className = "form-msg" + (tipo ? " " + tipo : "");
}
function urlApp(p = pendiente) {
  const q = new URLSearchParams();
  if (p?.paquete) q.set("paquete", p.paquete);
  if (p?.fecha) q.set("fecha", p.fecha);
  if (p?.hora) q.set("hora", p.hora);
  const s = q.toString();
  return "app.html" + (s ? "?" + s : "");
}
function irALaApp() { location.href = urlApp(); }

function reservar(datos = {}) {
  pendiente = datos;
  if (usuario) return irALaApp();
  const plan = datos.paquete && planes.find((p) => String(p.id) === String(datos.paquete));
  const cuando = datos.fecha ? `${fechaBonita(datos.fecha)}${datos.hora ? " a las " + datos.hora : ""}` : "";
  aviso.innerHTML = `${icono("calendario")}<div><b>Crea tu cuenta para reservar${plan ? " " + escapar(plan.nombre) : ""}</b><small>${cuando ? escapar(cuando) + ". " : ""}Después eliges sala, personas y extras en la app.</small></div>`;
  aviso.hidden = false;
  abrirCuenta("registro");
}
function abrirCuenta(tab = "entrar") {
  if (usuario && !pendiente) { location.href = "app.html"; return; }
  if (!pendiente) aviso.hidden = true;
  cambiarTab(tab);
  dialogo.showModal();
}
function cambiarTab(tab) {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("activo", t.dataset.tab === tab));
  formEntrar.hidden = tab !== "entrar";
  formRegistro.hidden = tab !== "registro";
  mostrar(authMsg, "", "");
}

$("#btn-cuenta").addEventListener("click", () => { pendiente = null; abrirCuenta(usuario ? "entrar" : "registro"); });
document.addEventListener("click", (e) => {
  const plan = e.target.closest("[data-paquete]");
  if (plan) { e.preventDefault(); reservar({ paquete: plan.dataset.paquete }); return; }
  if (e.target.closest("[data-reservar]")) { e.preventDefault(); reservar({}); }
});
cajaHorarios.addEventListener("click", (e) => {
  const boton = e.target.closest(".slot");
  if (!boton || boton.disabled) return;
  reservar({ fecha: fechaDisp.value, hora: boton.dataset.hora });
});
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => cambiarTab(t.dataset.tab)));
$("[data-cerrar]").addEventListener("click", () => dialogo.close());
dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });
dialogo.addEventListener("close", () => { if (!usuario) pendiente = null; });

// Traduce los errores de Supabase al español
function errorEnEspanol(error) {
  const m = String(error?.message || "").toLowerCase();
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Ese correo ya tiene cuenta. Inicia sesión.";
  if (m.includes("not confirmed")) return "Primero confirma tu correo (revisa tu bandeja de entrada o spam).";
  if (m.includes("password")) return "La contraseña debe tener al menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Demasiados intentos. Espera unos minutos e intenta otra vez.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "Por ahora no se pueden crear cuentas nuevas.";
  if (m.includes("sending") || m.includes("not authorized") || m.includes("smtp"))
    return "No pudimos mandar el correo de confirmación. (Dueño: apaga \"Confirm email\" en Supabase o configura tu propio correo.)";
  if (m.includes("invalid") && m.includes("email")) return "Ese correo no es válido. Revísalo.";
  if (m.includes("fetch") || m.includes("network")) return "No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.";
  return "Algo falló: " + (error?.message || "error desconocido");
}

formEntrar.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!formEntrar.checkValidity()) return formEntrar.reportValidity();
  mostrar(authMsg, "Entrando…", "");
  const { error } = await supabase.auth.signInWithPassword({
    email: formEntrar.email.value.trim(),
    password: formEntrar.password.value,
  });
  if (error) return mostrar(authMsg, errorEnEspanol(error), "mal");
  irALaApp();
});

// Fecha de nacimiento (obligatoria). De 15 a 17 años el tutor firma en recepción.
$("#reg-nac").innerHTML = campoNacimiento("");
const nacReg = montarNacimiento($("#reg-nac"));
formRegistro.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nac = nacReg.valor();
  if (!formRegistro.nombre.value.trim()) return formRegistro.reportValidity();
  if (!nac) return mostrar(authMsg, "Elige tu fecha de nacimiento (día, mes y año).", "mal");
  const edad = edadDe(nac);
  if (edad < 5 || edad > 110) return mostrar(authMsg, "Revisa tu fecha de nacimiento.", "mal");
  if (edad < 15) return mostrar(authMsg, "KRSH es para personas de 15 años en adelante. No podemos crear tu cuenta.", "mal");
  if (!formRegistro.checkValidity()) return formRegistro.reportValidity();
  mostrar(authMsg, "Creando tu cuenta…", "");
  const { data, error } = await supabase.auth.signUp({
    email: formRegistro.email.value.trim(),
    password: formRegistro.password.value,
    options: {
      data: { nombre: formRegistro.nombre.value.trim(), telefono: formRegistro.telefono.value.trim(), nacimiento: nac, idioma: idiomaGuardado() },
      emailRedirectTo: new URL(urlApp(), location.href).href,
    },
  });
  if (error) {
    console.error("Error al crear cuenta:", error);
    return mostrar(authMsg, errorEnEspanol(error), "mal");
  }
  if (data.session) irALaApp();
  else mostrar(authMsg, "¡Cuenta creada! Te mandamos un correo para confirmarla. Al dar clic en el link se abre la app para terminar tu reserva.", "ok");
});

supabase.auth.onAuthStateChange((_evento, sesion) => {
  usuario = sesion?.user || null;
  $("#btn-cuenta").textContent = "Mi cuenta";
});

// =====================================================
//  REGLAMENTO (texto en reglamento.js)
// =====================================================
$("#reglamento-intro").textContent = REGLAMENTO_INTRO;
$("#reglamento-final").textContent = REGLAMENTO_FINAL;
$("#reglamento-lista").innerHTML = reglamentoHTML((n) => icono(n));

// Íconos de línea en lugar de emojis
document.querySelectorAll("i[data-ico]").forEach((i) => (i.outerHTML = icono(i.dataset.ico)));

// =====================================================
//  IDIOMA (Automático / Español / English)
// =====================================================
const btnIdioma = $("#btn-idioma"), menuIdioma = $("#menu-idioma");
function marcarIdioma() {
  const g = idiomaGuardado();
  document.querySelectorAll("[data-idioma]").forEach((b) => b.classList.toggle("on", b.dataset.idioma === g));
  const sub = $("#idioma-auto-sub");
  if (sub) sub.textContent = idiomaActual() === "en" ? "Same as your device · English" : "Como tu dispositivo · Español";
}
btnIdioma.addEventListener("click", (e) => {
  e.stopPropagation();
  menuIdioma.hidden = !menuIdioma.hidden;
  btnIdioma.setAttribute("aria-expanded", !menuIdioma.hidden);
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-idioma]");
  if (b) { ponerIdioma(b.dataset.idioma); menuIdioma.hidden = true; return; }
  if (!e.target.closest(".idioma-caja")) menuIdioma.hidden = true;
});
alCambiarIdioma(() => { marcarIdioma(); pintarDisponibilidad(); if (planes.length) $("#lista-paquetes").innerHTML = planesHTML(planes); });
marcarIdioma();

// =====================================================
//  FOTO DE FONDO Y LOGO (se cambian desde el panel → Página)
// =====================================================
function aplicarPagina(a) {
  const raiz = document.documentElement.style;
  if (a?.fondo_url) raiz.setProperty("--fondo-inicio", `url(${JSON.stringify(a.fondo_url)})`); else raiz.removeProperty("--fondo-inicio");
  aplicarLogo(a?.logo_url);
}
aplicarPagina(ajustesGuardados());
cargarAjustes(supabase).then(aplicarPagina);

// =====================================================
//  INSTALAR LA APP (como The Office)
//  Botón con el ícono abajo a la izquierda. Al tocarlo explica cómo instalarla
//  según el celular; en Android/Chrome sale el botón "Instalar" directo.
// =====================================================
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
const pwaBoton = $("#pwa-boton"), pwaTarjeta = $("#pwa-tarjeta"), pwaPasos = $("#pwa-pasos");
const yaInstalada = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const esSafari = /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|Chrome|Android/.test(navigator.userAgent);
let avisoInstalar = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); avisoInstalar = e; if (!pwaTarjeta.hidden) pintarPasos(); });
window.addEventListener("appinstalled", () => { pwaBoton.hidden = true; pwaTarjeta.hidden = true; });
const paso = (ic, txt) => `<div class="pwa-paso"><span class="pwa-ic">${icono(ic)}</span><span>${txt}</span></div>`;
function pintarPasos() {
  if (avisoInstalar) {
    pwaPasos.innerHTML = paso("celular-app", "Ten KRSH en tu pantalla de inicio, como una app.") + `<button type="button" class="pwa-instalar" id="pwa-instalar">Instalar app</button>`;
    $("#pwa-instalar").addEventListener("click", async () => { avisoInstalar.prompt(); await avisoInstalar.userChoice.catch(() => {}); avisoInstalar = null; pwaTarjeta.hidden = true; });
  } else if (esIOS) {
    pwaPasos.innerHTML = (esSafari ? "" : paso("mundo", "Abre esta página en Safari")) +
      paso("compartir", "Toca el botón Compartir") + paso("mas-cuadro", "Elige \"Agregar a inicio\"");
  } else {
    pwaPasos.innerHTML = paso("puntos", "Abre el menú del navegador (⋮)") + paso("mas-cuadro", "Elige \"Instalar app\" o \"Añadir a pantalla de inicio\"");
  }
}
function abrirPWA() { pintarPasos(); pwaTarjeta.hidden = false; }
function cerrarPWA() { pwaTarjeta.hidden = true; try { localStorage.setItem("krsh-pwa-visto", "1"); } catch {} }
if (!yaInstalada()) {
  pwaBoton.hidden = false;
  pwaBoton.addEventListener("click", () => (pwaTarjeta.hidden ? abrirPWA() : cerrarPWA()));
  $("#pwa-x").addEventListener("click", cerrarPWA);
  // La primera vez se abre solo, a los pocos segundos
  let visto = false; try { visto = !!localStorage.getItem("krsh-pwa-visto"); } catch {}
  if (!visto && !/[?&]sinpwa/.test(location.search)) setTimeout(() => { if (pwaTarjeta.hidden && !dialogo.open) abrirPWA(); }, 3500);
}

// Resalta la sección en la que vas (menú de arriba)
const enlaces = [...document.querySelectorAll(".nav-inline a")];
const observador = new IntersectionObserver((xs) => xs.forEach((x) => {
  if (x.isIntersecting) enlaces.forEach((a) => a.classList.toggle("activo", a.getAttribute("href") === "#" + x.target.id));
}), { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("section[id]").forEach((s) => observador.observe(s));

// ---------- Arranque ----------
cargarPaquetes();
pintarDisponibilidad();
