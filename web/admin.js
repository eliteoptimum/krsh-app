// =====================================================
//  KRSH · Panel de staff (recepción)
//  Usa el mismo proyecto de Supabase que la app.
// =====================================================
const SUPABASE_URL = "https://sseazzbijktxiooytmiq.supabase.co";
const SUPABASE_KEY = "sb_publishable_ciMT_YKKRtl7eRfDZKyKcg_UE0LiFgt";
// =====================================================

import { createClient } from "./vendor/supabase.js";
import { personajeSVG } from "./personaje.js";
import { cargarAjustes, aplicarLogo, ajustesGuardados } from "./ajustes.js";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// ---------- Utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dinero = (n) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n || 0);
const ic = (n) => `<svg><use href="#i-${n}"/></svg>`;
function iso(d = new Date()) { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); }
function deIso(s) { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); }
function sumarDias(s, n) { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); }
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fechaCorta = (s) => { const d = deIso(s); return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`; };
const fechaLarga = (s) => deIso(s).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
const minDe = (h) => { const [a, b] = String(h).split(":").map(Number); return a * 60 + (b || 0); };
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const ahoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const codigo = (r) => `KRSH-${String(r.id).padStart(5, "0")}`;
const soloDigitos = (t) => String(t || "").replace(/\D/g, "");

function toast(texto, tipo = "") {
  const t = $("#toast");
  t.textContent = texto;
  t.className = "toast ver " + tipo;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = "toast " + tipo), 2800);
}
function errorEnEspanol(e) {
  const m = String(e?.message || e || "");
  if (m.includes("HORARIO_OCUPADO")) return "Esa sala ya está ocupada a esa hora.";
  if (m.includes("NO_ADMIN")) return "Tu cuenta no es de administrador.";
  if (m.includes("NO_EXISTE")) return "Esa reserva no existe.";
  if (/invalid login/i.test(m)) return "Correo o contraseña incorrectos.";
  if (/email not confirmed/i.test(m)) return "Confirma tu correo primero.";
  if (m.includes("SALDO_NEGATIVO")) return "No puede quedar con monedas negativas.";
  if (m.includes("CANTIDAD_INVALIDA")) return "Escribe una cantidad válida.";
  if (/admin_usuarios|admin_monedas|monedas_movimientos/i.test(m)) return "Falta correr supabase-usuarios.sql en Supabase.";
  if (/admin_cambiar_reserva|es_admin|function/i.test(m)) return "Falta correr el SQL del panel en Supabase.";
  if (/fetch|network/i.test(m)) return "Sin conexión. Revisa tu internet.";
  return "Algo salió mal. Intenta otra vez.";
}

// ---------- Estado ----------
const E = { user: null, dia: iso(), reservas: [], paquetes: [], salas: [], objetos: [], tamanos: [], filtro: "todas", abierta: null, cargando: false,
  seccion: "reservas", modo: "mes", mes: iso().slice(0, 7), metrica: "personas", datosMes: null, usuarios: null, buscar: "", orden: "recientes", usuario: null, movs: [], cantidad: 0, motivo: "" };
const paquete = (id) => E.paquetes.find((p) => p.id === id);
const sala = (id) => E.salas.find((s) => s.id === id);
const numSala = (s) => soloDigitos(s?.nombre) || String(E.salas.indexOf(s) + 1);
const activa = (r) => r.estado !== "cancelada";
const minutosExtra = (r) => (r.extras || []).reduce((a, x) => a + Number(x.minutos || 0) * Number(x.cantidad || 0), 0);
const duracion = (r) => Number(paquete(r.paquete_id)?.duracion_min || 0) + minutosExtra(r);
const fin = (r) => minDe(r.hora) + Math.max(duracion(r), 30);
const enCurso = (r) => activa(r) && r.fecha === iso() && minDe(r.hora) <= ahoraMin() && ahoraMin() < fin(r);

// =====================================================
//  ENTRAR / SALIR
// =====================================================
function mostrar(id) {
  ["#cargando", "#pantalla-entrar", "#pantalla-sin-permiso", "#panel"].forEach((s) => ($(s).hidden = s !== id));
}

async function revisarSesion() {
  const { data } = await sb.auth.getSession();
  E.user = data.session?.user || null;
  if (!E.user) return mostrar("#pantalla-entrar");
  const { data: esAdmin, error } = await sb.rpc("es_admin");
  if (error) {
    mostrar("#pantalla-entrar");
    $("#entrar-msg").textContent = errorEnEspanol(error);
    $("#entrar-msg").className = "msg mal";
    return;
  }
  if (!esAdmin) {
    $("#sin-permiso-correo").textContent = E.user.email || "";
    return mostrar("#pantalla-sin-permiso");
  }
  mostrar("#panel");
  await cargarBase();
  if (E.modo === "mes") await cargarMes(); else await cargarDia();
}

$("#form-entrar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const btn = $("button", e.target);
  const m = $("#entrar-msg");
  m.textContent = ""; btn.disabled = true; btn.textContent = "Entrando...";
  const { error } = await sb.auth.signInWithPassword({ email: String(f.get("email")).trim(), password: String(f.get("password")) });
  btn.disabled = false; btn.textContent = "Entrar";
  if (error) { m.textContent = errorEnEspanol(error); m.className = "msg mal"; return; }
  revisarSesion();
});

document.addEventListener("click", async (e) => {
  if (!e.target.closest("[data-salir]")) return;
  await sb.auth.signOut();
  E.user = null;
  $("#form-entrar").reset();
  mostrar("#pantalla-entrar");
});

// =====================================================
//  DATOS
// =====================================================
async function cargarBase() {
  const [p, s] = await Promise.all([
    sb.from("paquetes").select("*"),
    sb.from("salas").select("id,nombre,orden,activa").order("orden").order("id"),
  ]);
  E.paquetes = p.data || [];
  E.salas = (s.data || []).filter((x) => x.activa !== false);
  // Catálogo de objetos (2.2.0). Si el SQL aún no se corre, no pasa nada.
  const [o, t] = await Promise.all([sb.from("objetos_catalogo").select("*").order("orden").order("id"), sb.from("objetos_tamanos").select("*").order("orden")]);
  E.objetos = o.error ? [] : o.data || [];
  E.tamanos = t.error ? [] : t.data || [];
}

async function cargarDia({ silencioso = false } = {}) {
  if (E.cargando) return;
  E.cargando = true;
  $("#btn-recargar").classList.add("gira");
  if (!silencioso) $("#lista").innerHTML = `<div class="esqueleto"></div><div class="esqueleto"></div><div class="esqueleto"></div>`;
  pintarDia();
  const { data, error } = await sb.from("reservas").select("*").eq("fecha", E.dia).order("hora").order("id");
  E.cargando = false;
  $("#btn-recargar").classList.remove("gira");
  if (error) { toast(errorEnEspanol(error), "mal"); $("#lista").innerHTML = ""; return; }
  E.reservas = data || [];
  pintarTodo();
}

async function cambiar(id, cambios, textoBien) {
  const { data, error } = await sb.rpc("admin_cambiar_reserva", { p_id: id, ...cambios });
  if (error) { toast(errorEnEspanol(error), "mal"); return null; }
  const i = E.reservas.findIndex((x) => x.id === id);
  if (i >= 0) E.reservas[i] = data; else if (data.fecha === E.dia) E.reservas.push(data);
  if (E.abierta?.id === id) E.abierta = data;
  if (navigator.vibrate) navigator.vibrate(30);
  toast(textoBien, "bien");
  pintarTodo();
  if (E.abierta) pintarHoja();
  return data;
}

// =====================================================
//  PINTAR PANEL
// =====================================================
function pintarDia() {
  const hoy = iso();
  $("#dia-titulo").textContent = E.dia === hoy ? "Hoy" : E.dia === sumarDias(hoy, 1) ? "Mañana" : E.dia === sumarDias(hoy, -1) ? "Ayer" : fechaCorta(E.dia);
  $("#dia-fecha").textContent = fechaLarga(E.dia);
  $("#dia-input").value = E.dia;
}

function pintarTodo() {
  pintarDia();
  const act = E.reservas.filter(activa);
  const porCobrar = act.filter((r) => !r.pagado);
  $("#st-reservas").textContent = act.length;
  $("#st-cobrar").textContent = dinero(porCobrar.reduce((a, r) => a + Number(r.total || 0), 0));
  $("#st-cobrado").textContent = dinero(act.filter((r) => r.pagado).reduce((a, r) => a + Number(r.total || 0), 0));

  // Salas en este momento (solo hoy)
  const salasHoy = $("#salas-hoy");
  if (E.dia === iso() && E.salas.length) {
    salasHoy.hidden = false;
    salasHoy.innerHTML = E.salas.map((s) => {
      const r = act.find((x) => x.sala_id === s.id && enCurso(x));
      const sig = act.filter((x) => x.sala_id === s.id && minDe(x.hora) > ahoraMin()).sort((a, b) => minDe(a.hora) - minDe(b.hora))[0];
      return `<div class="sala-hoy ${r ? "ahora" : "libre"}"><small>Sala ${esc(numSala(s))}</small><b>${r ? "En uso" : "Libre"}</b><em>${r ? `hasta ${hhmm(fin(r))}` : sig ? `sigue ${esc(sig.hora)}` : "nada más hoy"}</em></div>`;
    }).join("");
  } else salasHoy.hidden = true;

  // Conteos en filtros
  const cuenta = { todas: act.length, cobrar: porCobrar.length, pagadas: act.length - porCobrar.length, canceladas: E.reservas.length - act.length };
  $$("[data-filtro]").forEach((b) => {
    const base = { todas: "Todas", cobrar: "Por cobrar", pagadas: "Pagadas", canceladas: "Canceladas" }[b.dataset.filtro];
    b.innerHTML = `${base}<span class="n">${cuenta[b.dataset.filtro]}</span>`;
    b.classList.toggle("on", b.dataset.filtro === E.filtro);
  });

  const lista = E.reservas.filter((r) =>
    E.filtro === "todas" ? activa(r) :
    E.filtro === "cobrar" ? activa(r) && !r.pagado :
    E.filtro === "pagadas" ? activa(r) && r.pagado : !activa(r));

  if (!lista.length) {
    const textos = { todas: "No hay reservas este día.", cobrar: "Nada pendiente por cobrar.", pagadas: "Todavía no se ha cobrado ninguna.", canceladas: "No hay reservas canceladas." };
    $("#lista").innerHTML = `<div class="vacio">${ic("calendario")}<p>${textos[E.filtro]}</p></div>`;
    return;
  }
  const horas = [...new Set(lista.map((r) => r.hora))].sort((a, b) => minDe(a) - minDe(b));
  $("#lista").innerHTML = horas.map((h) => {
    const rs = lista.filter((r) => r.hora === h);
    const ahora = rs.some(enCurso);
    return `<div class="hora-lbl ${ahora ? "ahora" : ""}">${esc(h)}${ahora ? " · EN CURSO" : ""}</div>` + rs.map(tarjeta).join("");
  }).join("");
}

function etiquetaPago(r) {
  if (!activa(r)) return `<span class="tag rojo">${ic("x-circulo")}Cancelada</span>`;
  if (r.pagado) return `<span class="tag verde">${ic("check")}Pagado</span>`;
  return `<span class="tag">${dinero(r.total)}</span>`;
}
function etiquetaSala(r) {
  const s = sala(r.sala_id);
  return s ? `<span class="tag sala">${ic("puerta")}Sala ${esc(numSala(s))}</span>` : `<span class="tag sin-sala">Sin sala</span>`;
}
function tarjeta(r) {
  const p = paquete(r.paquete_id);
  return `<button type="button" class="res ${activa(r) ? "" : "cancelada"}" data-abrir="${r.id}">
    <div style="min-width:0">
      <div class="nom">${esc(r.nombre)}</div>
      <div class="det"><span>${ic("caja")}${esc(p?.nombre || "Paquete")}</span><span>${ic("personas")}${r.personas}</span><span>${ic("reloj")}${esc(r.hora)}–${hhmm(minDe(r.hora) + duracion(r))}</span>${r.menor ? `<span class="rotos-tag">${ic("escudo")}Menor: firma del tutor</span>` : ""}${(r.canjes || []).length ? `<span class="canje-tag">${ic("moneda")}Canje</span>` : ""}${r.seleccion && !r.seleccion.krsh ? `<span class="canje-tag">${ic("caja")}${r.seleccion.objetos} objetos</span>` : ""}${r.rotos_estado === "pendiente" ? `<span class="rotos-tag">${ic("martillo")}Objetos por confirmar</span>` : ""}</div>
      <div class="cod">${codigo(r)}</div>
    </div>
    <div class="der">${etiquetaSala(r)}${etiquetaPago(r)}</div>
  </button>`;
}

// =====================================================
//  HOJA DE DETALLE
// =====================================================
let metodo = "efectivo";
let editRotos = null;   // objetos rotos mientras recepción los corrige
const TIPOS_ROTOS = [["vidrio", "Vidrio", "botella"], ["ceramica", "Cerámica", "plato"], ["electronicos", "Electrónicos", "teclado"], ["pantallas", "Pantallas", "tele"], ["muebles", "Muebles", "silla"], ["otros", "Otros", "caja"]];
const sumaRotos = (o) => Object.values(o || {}).reduce((t, n) => t + Number(n || 0), 0);
function seccionRotos(r) {
  const conf = r.rotos_estado === "confirmado";
  if (conf && !editRotos) {
    return `<div class="h-lbl"><span>Objetos rotos</span></div>
      <div class="rotos-box ok">${ic("check")}<div><b>Confirmado · ${r.rotos_total} objetos</b><small>${TIPOS_ROTOS.filter(([k]) => r.rotos?.[k]).map(([k, t]) => `${t} ${r.rotos[k]}`).join(" · ")}</small></div><button type="button" class="quitar" data-corregir-rotos>Corregir</button></div>`;
  }
  const v = editRotos || r.rotos || {};
  const tot = sumaRotos(v);
  const nota = r.rotos_estado === "pendiente" && !editRotos ? "Lo anotó el cliente. Revisa y confirma, o corrige con + y −."
    : r.rotos_estado ? "Corrige y vuelve a confirmar." : "El cliente todavía no lo anota. Puedes anotarlo tú.";
  return `<div class="h-lbl"><span>Objetos rotos</span><span>${r.rotos_estado === "pendiente" ? "Por confirmar" : ""}</span></div>
    <p class="rotos-nota">${nota}</p>
    <div class="rotos-grid">${TIPOS_ROTOS.map(([k, t, i]) => `<div class="rg">${ic(i)}<span>${t}</span><div class="rg-st"><button type="button" data-rot="${k}" data-d="-1" ${v[k] ? "" : "disabled"}>${ic("menos")}</button><b>${v[k] || 0}</b><button type="button" data-rot="${k}" data-d="1">${ic("mas")}</button></div></div>`).join("")}</div>
    <button type="button" class="cta" data-confirmar-rotos ${tot ? "" : "disabled"}>${ic("check")}Confirmar ${tot} objeto${tot === 1 ? "" : "s"}</button>`;
}
let confirmando = false;

function abrirHoja(r) {
  E.abierta = r;
  metodo = "efectivo";
  confirmando = false;
  editRotos = null;
  editSel = null;
  pintarHoja();
  $("#velo").hidden = false; $("#hoja").hidden = false;
  $("#hoja").scrollTop = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => { $("#velo").classList.add("ver"); $("#hoja").classList.add("ver"); }));
}
function cerrarHoja() {
  $("#velo").classList.remove("ver"); $("#hoja").classList.remove("ver");
  E.abierta = null; E.usuario = null; E.miembro = null;
  setTimeout(() => { if (!E.abierta && !E.usuario && !E.miembro) { $("#velo").hidden = true; $("#hoja").hidden = true; } }, 400);
}
$("#velo").addEventListener("click", cerrarHoja);

// Salas ocupadas por OTRAS reservas a la misma hora (la hora se cruza)
function salasOcupadas(r) {
  const ini = minDe(r.hora), f = fin(r);
  return new Set(E.reservas.filter((x) => x.id !== r.id && activa(x) && x.fecha === r.fecha && x.sala_id &&
    (x.hora === r.hora || (minDe(x.hora) < f && ini < fin(x)))).map((x) => x.sala_id));
}

function pintarHoja() {
  const r = E.abierta;
  if (!r) return;
  const p = paquete(r.paquete_id);
  const tel = soloDigitos(r.telefono);
  const wa = tel.length === 10 ? "52" + tel : tel;
  const ocupadas = salasOcupadas(r);
  const extras = r.extras || [];
  const acomp = r.acompanantes || [];
  const pagoHora = r.pagado_at ? new Date(r.pagado_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "";
  const nomMetodo = { efectivo: "Efectivo", tarjeta: "Tarjeta", transferencia: "Transferencia" };
  const otroDia = r.fecha !== iso();

  $("#hoja-cont").innerHTML = `
    <div class="h-cab">
      <span class="h-cod">${codigo(r)}</span>
      <div style="display:flex;gap:8px;align-items:center">${etiquetaPago(r)}<button type="button" class="ic-btn" data-cerrar-hoja aria-label="Cerrar">${ic("cerrar")}</button></div>
    </div>
    <h2 class="anton h-nom">${esc(r.nombre)}</h2>
    <div class="aviso-ine">${ic("tarjeta")}<span><b>Pide su INE</b>Revisa que el nombre coincida con la reserva.</span></div>
    ${r.menor ? `<div class="aviso-ine menor">${ic("escudo")}<span><b>Menor de edad (${esc(r.menor.edad)} años)</b>Su mamá, papá o tutor tiene que estar aquí para firmar la carta responsiva y mostrar su INE. Sin la firma no puede entrar.</span></div>` : ""}
    ${otroDia ? `<div class="aviso-dia">${ic("alerta")}Esta reserva es para ${r.fecha < iso() ? "un día pasado" : "otro día"}: ${esc(fechaCorta(r.fecha))}</div>` : ""}
    ${tel ? `<div class="contacto">
      <a href="tel:${esc(tel)}">${ic("telefono")}${esc(r.telefono)}</a>
      <a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${ic("chat")}WhatsApp</a>
    </div>` : ""}
    <div class="h-grid">
      <div><small>Día</small><b>${esc(fechaCorta(r.fecha))}</b></div>
      <div><small>Hora</small><b>${esc(r.hora)} – ${hhmm(minDe(r.hora) + duracion(r))}</b></div>
      <div><small>Paquete</small><b>${esc(p?.nombre || "Paquete")}</b></div>
      <div><small>Personas</small><b>${r.personas}</b></div>
      <div class="ancho"><small>Duración</small><b>${duracion(r)} min${minutosExtra(r) ? ` (incluye ${minutosExtra(r)} extra)` : ""}</b></div>
      ${acomp.length ? `<div class="ancho"><small>Acompañantes</small><b>${acomp.map(esc).join(", ")}</b></div>` : ""}
      ${extras.length ? `<div class="ancho"><small>Extras</small><div class="lista-mini" style="margin-top:6px">${extras.map((x) => `<div>${ic("caja")}${esc(x.nombre)} ×${x.cantidad}${(x.tallas || []).length ? ` <b class="talla-chip">${esc(x.tallas.join(", "))}</b>` : ""}<span class="muted" style="margin-left:auto">${dinero(x.precio * x.cantidad)}</span></div>`).join("")}</div></div>` : ""}
      ${(r.tallas || []).length ? `<div class="ancho"><small>Tallas del equipo</small><div class="tallas-tabla">
        <span class="tt-cab">Persona</span><span class="tt-cab">Overol</span><span class="tt-cab">Guantes</span><span class="tt-cab">Botas</span>
        ${r.tallas.map((t) => `<span class="tt-nom">${esc(t.nombre)}</span><b>${esc(t.overol || "—")}</b><b>${esc(t.guantes || "—")}</b><b>${esc(t.botas || "—")}</b>`).join("")}</div></div>` : ""}
      ${(r.canjes || []).length ? `<div class="ancho canje-box"><small>${ic("moneda")}Canjeado con monedas · entregar sin costo</small><div class="lista-mini" style="margin-top:6px">${r.canjes.map((x) => `<div>${ic("caja")}${esc(x.nombre)} ×${x.cantidad}<span class="muted" style="margin-left:auto">${x.monedas * x.cantidad} monedas</span></div>`).join("")}</div></div>` : ""}
      ${r.comentarios ? `<div class="ancho"><small>Comentarios</small><b style="font-weight:600">${esc(r.comentarios)}</b></div>` : ""}
    </div>
    ${r.acceso_id ? `<div class="h-mem">${ic("corona")}<span><b>Usa 1 acceso de membresía</b>${esc(p?.nombre || "Paquete")} ${dinero(r.precio_normal)} − acceso ${dinero(r.valor_acceso)}${Number(r.upgrade) ? ` = upgrade ${dinero(r.upgrade)}` : " = sin costo"}</span></div>`
      : Number(r.descuento_monto) ? `<div class="h-mem">${ic("corona")}<span><b>Miembro: ${Number(r.descuento_pct)}% de descuento</b>−${dinero(r.descuento_monto)} ya aplicado al total</span></div>` : ""}
    ${seccionSeleccion(r)}
    <div class="h-total"><span>Total a cobrar</span><b>${dinero(r.total)}</b></div>

    ${activa(r) ? `
      <div class="h-lbl"><span>Sala</span><span>${sala(r.sala_id) ? "" : "Elige una"}</span></div>
      <div class="salas">${E.salas.map((s) => {
        const oc = ocupadas.has(s.id);
        return `<button type="button" class="${r.sala_id === s.id ? "on" : ""}" data-sala="${s.id}" ${oc ? "disabled" : ""}><b>${esc(numSala(s))}</b><small>${r.sala_id === s.id ? "Asignada" : oc ? "Ocupada" : "Libre"}</small></button>`;
      }).join("")}</div>

      <div class="h-lbl"><span>Cobro</span></div>
      ${r.pagado ? `
        <div class="pagado-box">${ic("check")}<div><b>Pagado</b><small>${esc(nomMetodo[r.metodo_pago] || "")}${pagoHora ? ` · ${pagoHora}` : ""}</small></div><button type="button" class="quitar" data-quitar-pago>Quitar pago</button></div>
      ` : `
        <div class="metodos">
          <button type="button" data-metodo="efectivo" class="${metodo === "efectivo" ? "on" : ""}">${ic("dinero")}Efectivo</button>
          <button type="button" data-metodo="tarjeta" class="${metodo === "tarjeta" ? "on" : ""}">${ic("tarjeta")}Tarjeta</button>
          <button type="button" data-metodo="transferencia" class="${metodo === "transferencia" ? "on" : ""}">${ic("banco")}Transferencia</button>
        </div>
        <button type="button" class="cta" data-pagar>${ic("check")}Marcar como pagado · ${dinero(r.total)}</button>
      `}

      ${r.pagado ? seccionRotos(r) : ""}

      <div style="margin-top:22px">
        ${confirmando ? `
          <div class="confirmar"><p>¿Cancelar la reserva de ${esc(r.nombre.split(" ")[0])}?</p>
            <button type="button" class="cta gris" data-no-cancelar>No</button>
            <button type="button" class="cta rojo-lleno" data-si-cancelar>Sí, cancelar</button>
          </div>` : `<button type="button" class="cta rojo" data-cancelar>${ic("x-circulo")}Cancelar reserva</button>`}
      </div>
    ` : `
      <div class="cancelada-box">${ic("x-circulo")}Esta reserva está cancelada.</div>
      <div style="margin-top:12px"><button type="button" class="cta gris" data-reactivar>Reactivar reserva</button></div>
    `}`;
}

document.addEventListener("click", async (e) => {
  const t = e.target;
  const ab = t.closest("[data-abrir]");
  if (ab) { const r = E.reservas.find((x) => x.id === Number(ab.dataset.abrir)); if (r) abrirHoja(r); return; }
  if (t.closest("[data-cerrar-hoja]")) return cerrarHoja();
  const r = E.abierta;
  if (!r) return;
  const bs = t.closest("[data-sala]");
  if (bs && !bs.disabled) {
    const id = Number(bs.dataset.sala);
    if (id === r.sala_id) return;
    bs.disabled = true;
    await cambiar(r.id, { p_sala: id }, `Sala ${numSala(sala(id))} asignada`);
    return;
  }
  const br = t.closest("[data-rot]");
  if (br && !br.disabled) {
    editRotos = { ...(editRotos || r.rotos || {}) };
    const k = br.dataset.rot;
    editRotos[k] = Math.max(0, (editRotos[k] || 0) + Number(br.dataset.d));
    pintarHoja();
    return;
  }
  if (t.closest("[data-corregir-rotos]")) { editRotos = { ...(r.rotos || {}) }; pintarHoja(); return; }
  if (t.closest("[data-confirmar-rotos]")) {
    t.closest("[data-confirmar-rotos]").disabled = true;
    const { data, error } = await sb.rpc("admin_objetos", { p_reserva: r.id, p_detalle: editRotos || r.rotos || {} });
    if (error) { toast(errorEnEspanol(error), "mal"); pintarHoja(); return; }
    const i = E.reservas.findIndex((x) => x.id === r.id);
    if (i >= 0) E.reservas[i] = data;
    E.abierta = data; editRotos = null;
    if (navigator.vibrate) navigator.vibrate(30);
    toast(`Objetos confirmados: ${data.rotos_total}`, "bien");
    pintarTodo(); pintarHoja();
    return;
  }
  const bm = t.closest("[data-metodo]");
  if (bm) { metodo = bm.dataset.metodo; pintarHoja(); return; }
  if (t.closest("[data-pagar]")) { t.closest("[data-pagar]").disabled = true; await cambiar(r.id, { p_pagado: true, p_metodo: metodo }, "Cobro registrado"); return; }
  if (t.closest("[data-quitar-pago]")) { await cambiar(r.id, { p_pagado: false }, "Pago quitado"); return; }
  if (t.closest("[data-cancelar]")) { confirmando = true; pintarHoja(); return; }
  if (t.closest("[data-no-cancelar]")) { confirmando = false; pintarHoja(); return; }
  if (t.closest("[data-si-cancelar]")) { confirmando = false; await cambiar(r.id, { p_estado: "cancelada" }, "Reserva cancelada"); return; }
  if (t.closest("[data-reactivar]")) { await cambiar(r.id, { p_estado: r.pagado ? "confirmada" : "pendiente" }, "Reserva reactivada"); return; }
});

// =====================================================
//  DÍA Y FILTROS
// =====================================================
$("#dia-ant").addEventListener("click", () => { E.dia = sumarDias(E.dia, -1); cargarDia(); });
$("#dia-sig").addEventListener("click", () => { E.dia = sumarDias(E.dia, 1); cargarDia(); });
$("#dia-input").addEventListener("change", (e) => { if (e.target.value) { E.dia = e.target.value; cargarDia(); } });
$("#btn-recargar").addEventListener("click", () => (E.seccion === "membresias" ? cargarMembresias() : E.seccion === "usuarios" ? cargarUsuarios() : E.modo === "mes" ? cargarMes() : cargarDia({ silencioso: true })));
document.addEventListener("click", (e) => {
  const f = e.target.closest("[data-filtro]");
  if (f) { E.filtro = f.dataset.filtro; pintarTodo(); }
});
// Se actualiza solo cada minuto y al volver a la pestaña
setInterval(() => { if (!$("#panel").hidden && !document.hidden && !E.abierta && !E.usuario && E.seccion === "reservas" && E.modo === "dia" && $("#escaner").hidden) cargarDia({ silencioso: true }); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#panel").hidden && E.seccion === "reservas") (E.modo === "mes" ? cargarMes() : cargarDia({ silencioso: true })); });



// =====================================================
//  MES: ESTADÍSTICAS Y GRÁFICAS
// =====================================================
const MESES_LARGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesNombre = (k, corto = false) => { const [a, m] = k.split("-").map(Number); return corto ? MESES[m - 1] : MESES_LARGO[m - 1]; };
const mesMas = (k, n) => { const [a, m] = k.split("-").map(Number); const d = new Date(a, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const diasDelMes = (k) => { const [a, m] = k.split("-").map(Number); return new Date(a, m, 0).getDate(); };
const yaVino = (r) => activa(r) && (r.pagado || r.fecha < iso() || (r.fecha === iso() && minDe(r.hora) + 50 <= ahoraMin()));
const METRICAS = {
  personas: { nombre: "Personas que vinieron", corto: "Visitas", fmt: (n) => num(n), unidad: (n) => `${num(n)} persona${n === 1 ? "" : "s"}` },
  reservas: { nombre: "Reservas", corto: "Reservas", fmt: (n) => num(n), unidad: (n) => `${num(n)} reserva${n === 1 ? "" : "s"}` },
  nuevos: { nombre: "Usuarios nuevos", corto: "Nuevos usuarios", fmt: (n) => num(n), unidad: (n) => `${num(n)} nuevo${n === 1 ? "" : "s"}` },
  ingresos: { nombre: "Ingresos cobrados", corto: "Ingresos", fmt: (n) => dinero(n), unidad: (n) => dinero(n) },
};
// Valor de una métrica para un grupo de reservas + altas
function valor(met, rs, altas) {
  if (met === "personas") return rs.filter(yaVino).reduce((t, r) => t + Number(r.personas || 0), 0);
  if (met === "reservas") return rs.filter(activa).length;
  if (met === "nuevos") return altas.length;
  if (met === "ingresos") return rs.filter((r) => activa(r) && r.pagado).reduce((t, r) => t + Number(r.total || 0), 0);
  return 0;
}
function resumenMes(k) {
  const D = E.datosMes;
  const rs = D.reservas.filter((r) => r.fecha.slice(0, 7) === k);
  const altas = D.altas.filter((f) => f.slice(0, 7) === k);
  const vinieron = rs.filter(yaVino);
  const pagadas = rs.filter((r) => activa(r) && r.pagado);
  const cobrado = pagadas.reduce((t, r) => t + Number(r.total || 0), 0);
  return {
    rs, altas,
    personas: valor("personas", rs, altas), reservas: valor("reservas", rs, altas), nuevos: altas.length, ingresos: cobrado,
    clientes: new Set(vinieron.map((r) => r.user_id || r.telefono || r.id)).size,
    ticket: pagadas.length ? Math.round(cobrado / pagadas.length) : 0,
    canceladas: rs.filter((r) => !activa(r)).length,
    porCobrar: rs.filter((r) => activa(r) && !r.pagado).reduce((t, r) => t + Number(r.total || 0), 0),
  };
}

let cargandoMes = false;
async function cargarMes() {
  if (cargandoMes) return;
  cargandoMes = true;
  $("#btn-recargar").classList.add("gira");
  pintarCabezaMes();
  if (!E.datosMes || E.datosMes.mes !== E.mes) $("#mes-cont").innerHTML = `<div class="esqueleto alto"></div><div class="esqueleto alto"></div>`;
  const desde = `${mesMas(E.mes, -5)}-01`, hasta = `${E.mes}-${diasDelMes(E.mes)}`;
  const [r, a] = await Promise.all([
    sb.from("reservas").select("id,fecha,hora,estado,personas,total,pagado,paquete_id,user_id,telefono,monedas_usadas").gte("fecha", desde).lte("fecha", hasta),
    sb.rpc("admin_altas", { desde, hasta }),
  ]);
  cargandoMes = false;
  $("#btn-recargar").classList.remove("gira");
  if (r.error) { toast(errorEnEspanol(r.error), "mal"); $("#mes-cont").innerHTML = ""; return; }
  E.datosMes = { mes: E.mes, reservas: (r.data || []).filter((x) => x.fecha >= desde && x.fecha <= hasta), altas: a.error ? [] : (a.data || []).map((x) => String(x.fecha ?? x).slice(0, 10)), sinAltas: !!a.error };
  pintarMes();
}
function pintarCabezaMes() {
  const [a] = E.mes.split("-");
  $("#mes-titulo").textContent = mesNombre(E.mes);
  $("#mes-sub").textContent = E.mes === iso().slice(0, 7) ? `${a} · mes actual` : a;
}

function delta(act, ant, mesAnt) {
  if (!ant && !act) return `<span class="delta igual">Igual que ${mesAnt}</span>`;
  if (!ant) return `<span class="delta sube">${ic("sube")}Nuevo vs ${mesAnt}</span>`;
  const pct = Math.round(((act - ant) / ant) * 100);
  if (pct === 0) return `<span class="delta igual">Igual que ${mesAnt}</span>`;
  return `<span class="delta ${pct > 0 ? "sube" : "baja"}">${ic(pct > 0 ? "sube" : "baja")}${pct > 0 ? "+" : ""}${pct}% vs ${mesAnt}</span>`;
}

function pintarMes() {
  pintarCabezaMes();
  const k = E.mes, kAnt = mesMas(k, -1);
  const M = resumenMes(k), A = resumenMes(kAnt);
  const nAnt = mesNombre(kAnt, true);
  const tiles = [
    ["personas", "Vinieron", num(M.personas), M.personas, A.personas, "personas"],
    ["reservas", "Reservas", num(M.reservas), M.reservas, A.reservas, "calendario"],
    ["ingresos", "Cobrado", dinero(M.ingresos), M.ingresos, A.ingresos, "dinero"],
    ["nuevos", "Usuarios nuevos", num(M.nuevos), M.nuevos, A.nuevos, "usuarios"],
    ["clientes", "Clientes distintos", num(M.clientes), M.clientes, A.clientes, "usuarios"],
    ["ticket", "Ticket promedio", dinero(M.ticket), M.ticket, A.ticket, "tarjeta"],
  ];
  const met = METRICAS[E.metrica];
  const dias = diasDelMes(k), diasAnt = diasDelMes(kAnt);
  const serie = (mes, n, R) => Array.from({ length: n }, (_, i) => {
    const f = `${mes}-${String(i + 1).padStart(2, "0")}`;
    return valor(E.metrica, R.rs.filter((r) => r.fecha === f), R.altas.filter((x) => x === f));
  });
  const actual = serie(k, dias, M), anterior = serie(kAnt, diasAnt, A);
  const seis = Array.from({ length: 6 }, (_, i) => mesMas(k, i - 5)).map((m) => ({ m, v: resumenMes(m)[E.metrica] }));

  // Paquetes y horarios del mes
  const act = M.rs.filter(activa);
  const paqs = E.paquetes.map((p) => ({ n: p.nombre, v: act.filter((r) => r.paquete_id === p.id).length })).filter((x) => x.v).sort((a, b) => b.v - a.v);
  const horas = [...new Set(act.map((r) => r.hora))].sort((a, b) => minDe(a) - minDe(b)).map((h) => ({ n: h, v: act.filter((r) => r.hora === h).length }));
  const diasConRes = [...new Set(M.rs.map((r) => r.fecha))].sort().reverse();

  $("#mes-cont").innerHTML = `
    <div class="kpis">${tiles.map(([id, t, txt, v, ant, icono]) => `
      <div class="kpi"><small>${ic(icono)}${t}</small><b>${txt}</b>${delta(v, ant, nAnt)}</div>`).join("")}
    </div>
    ${M.canceladas || M.porCobrar ? `<p class="nota-mes">${M.canceladas ? `${M.canceladas} cancelada${M.canceladas > 1 ? "s" : ""}` : ""}${M.canceladas && M.porCobrar ? " · " : ""}${M.porCobrar ? `${dinero(M.porCobrar)} por cobrar` : ""}</p>` : ""}
    ${E.datosMes.sinAltas ? `<p class="nota-mes mal">Para ver usuarios nuevos corre supabase-usuarios.sql en Supabase.</p>` : ""}

    <div class="chips-met">${Object.entries(METRICAS).map(([id, x]) => `<button type="button" data-metrica="${id}" class="${id === E.metrica ? "on" : ""}">${x.corto}</button>`).join("")}</div>

    <section class="graf">
      <div class="graf-cab"><h3>${met.nombre} por día</h3></div>
      <div class="leyenda"><span><i class="sw ama"></i>${mesNombre(k)}</span><span><i class="sw linea"></i>${mesNombre(kAnt)}</span></div>
      ${graficaDias(actual, anterior, k, kAnt, met)}
      <p class="graf-tot">Total ${mesNombre(k)}: <b>${met.fmt(actual.reduce((a, b) => a + b, 0))}</b> · ${mesNombre(kAnt)}: ${met.fmt(anterior.reduce((a, b) => a + b, 0))}</p>
    </section>

    <section class="graf">
      <div class="graf-cab"><h3>Mes con mes</h3><small>${met.nombre}</small></div>
      ${graficaMeses(seis, k, met)}
    </section>

    <section class="graf">
      <div class="graf-cab"><h3>Paquetes del mes</h3><small>reservas</small></div>
      ${barrasH(paqs)}
    </section>

    <section class="graf">
      <div class="graf-cab"><h3>Horarios más pedidos</h3><small>reservas</small></div>
      ${barrasH(horas)}
    </section>

    <h3 class="h-sec">Días con reservas</h3>
    ${diasConRes.length ? diasConRes.map((f) => {
      const rs = M.rs.filter((r) => r.fecha === f), a = rs.filter(activa);
      return `<button type="button" class="dia-fila" data-ir-dia="${f}">
        <span class="df-f"><b>${deIso(f).getDate()}</b><small>${DIAS[deIso(f).getDay()]}</small></span>
        <span class="df-t"><b>${a.length} reserva${a.length === 1 ? "" : "s"} · ${a.reduce((t, r) => t + Number(r.personas || 0), 0)} personas</b><small>${dinero(a.reduce((t, r) => t + Number(r.total || 0), 0))}${rs.length - a.length ? ` · ${rs.length - a.length} cancelada${rs.length - a.length > 1 ? "s" : ""}` : ""}</small></span>
        ${ic("der")}</button>`;
    }).join("") : `<div class="vacio">${ic("calendario")}<p>No hay reservas en ${mesNombre(k)}.</p></div>`}`;
}

// ---------- Gráficas (SVG dibujado a mano) ----------
function escala(max) {
  if (max <= 0) return 4;
  const paso = Math.pow(10, Math.floor(Math.log10(max)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * paso >= max) return m * paso;
  return 10 * paso;
}
const corto = (n) => n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".0", "")}k` : String(Math.round(n));
function graficaDias(act, ant, k, kAnt, met) {
  const W = 340, H = 170, L = 30, R = 6, T = 10, B = 22;
  const n = act.length, w = (W - L - R) / n;
  const top = escala(Math.max(...act, ...ant, 1));
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const grid = [0, 0.5, 1].map((f) => `<line x1="${L}" x2="${W - R}" y1="${y(top * f)}" y2="${y(top * f)}" class="g-grid"/><text x="${L - 6}" y="${y(top * f) + 3.5}" class="g-eje" text-anchor="end">${corto(top * f)}</text>`).join("");
  const bw = Math.max(2, w - 2);
  const barras = act.map((v, i) => {
    const x = L + i * w + 1, h = Math.max(0, y(0) - y(v));
    const r = Math.min(3, bw / 2, h);
    const fecha = `${k}-${String(i + 1).padStart(2, "0")}`;
    const tip = `${fechaCorta(fecha)}: ${met.unidad(v)}${i < ant.length ? ` · ${mesNombre(kAnt, true)}: ${met.unidad(ant[i])}` : ""}`;
    return `<g class="g-hit" data-tip="${esc(tip)}"><rect x="${L + i * w}" y="${T}" width="${w}" height="${H - T - B}" fill="transparent"/>${h > 0 ? `<path class="g-barra" d="M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + bw - r} Q${x + bw},${y(v)} ${x + bw},${y(v) + r} V${y(0)} Z"/>` : ""}</g>`;
  }).join("");
  const pts = ant.slice(0, n).map((v, i) => `${(L + i * w + w / 2).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const ejeX = [1, 8, 15, 22, 29].filter((d) => d <= n).map((d) => `<text x="${L + (d - 1) * w + w / 2}" y="${H - 6}" class="g-eje" text-anchor="middle">${d}</text>`).join("");
  return `<div class="g-caja"><svg viewBox="0 0 ${W} ${H}" class="g-svg" role="img" aria-label="${esc(met.nombre)} por día">${grid}${barras}<polyline points="${pts}" class="g-linea"/>${ejeX}</svg><div class="g-tip" hidden></div></div>`;
}
function graficaMeses(seis, k, met) {
  const W = 340, H = 150, T = 22, B = 22, L = 6, R = 6;
  const top = escala(Math.max(...seis.map((x) => x.v), 1));
  const w = (W - L - R) / seis.length, bw = Math.min(34, w - 14);
  const y = (v) => T + (H - T - B) * (1 - v / top);
  return `<div class="g-caja"><svg viewBox="0 0 ${W} ${H}" class="g-svg" role="img" aria-label="${esc(met.nombre)}, últimos 6 meses">
    <line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" class="g-grid"/>
    ${seis.map((x, i) => {
      const cx = L + i * w + w / 2, h = y(0) - y(x.v), r = Math.min(4, h);
      const bar = h > 0 ? `<path class="${x.m === k ? "g-barra" : "g-barra tenue"}" d="M${cx - bw / 2},${y(0)} V${y(x.v) + r} Q${cx - bw / 2},${y(x.v)} ${cx - bw / 2 + r},${y(x.v)} H${cx + bw / 2 - r} Q${cx + bw / 2},${y(x.v)} ${cx + bw / 2},${y(x.v) + r} V${y(0)} Z"/>` : "";
      return `${bar}<text x="${cx}" y="${y(x.v) - 6}" class="g-val ${x.m === k ? "on" : ""}" text-anchor="middle">${E.metrica === "ingresos" ? "$" + corto(x.v) : corto(x.v)}</text><text x="${cx}" y="${H - 6}" class="g-eje ${x.m === k ? "on" : ""}" text-anchor="middle">${mesNombre(x.m, true)}</text>`;
    }).join("")}
  </svg></div>`;
}
function barrasH(items) {
  if (!items.length) return `<p class="muted" style="padding:6px 2px">Sin datos este mes.</p>`;
  const max = Math.max(...items.map((x) => x.v)), tot = items.reduce((t, x) => t + x.v, 0);
  return `<div class="bh">${items.map((x) => `<div class="bh-f"><span class="bh-n">${esc(x.n)}</span><span class="bh-b"><i style="width:${Math.max(2, (x.v / max) * 100)}%"></i></span><span class="bh-v">${x.v}<small> · ${Math.round((x.v / tot) * 100)}%</small></span></div>`).join("")}</div>`;
}
// Tocar una barra muestra su valor
document.addEventListener("pointerover", (e) => mostrarTip(e));
document.addEventListener("click", (e) => mostrarTip(e));
function mostrarTip(e) {
  const g = e.target.closest?.(".g-hit");
  $$(".g-tip").forEach((t) => { if (!g || !t.parentElement.contains(g)) t.hidden = true; });
  $$(".g-hit.on").forEach((x) => x !== g && x.classList.remove("on"));
  if (!g) return;
  const caja = g.closest(".g-caja"), tip = $(".g-tip", caja);
  g.classList.add("on");
  tip.textContent = g.dataset.tip;
  tip.hidden = false;
  const rc = caja.getBoundingClientRect(), rg = g.getBoundingClientRect();
  const x = Math.min(Math.max(rg.left + rg.width / 2 - rc.left, 70), rc.width - 70);
  tip.style.left = `${x}px`;
}

// ---------- Cambiar Mes / Día ----------
function cambiarModo(m) {
  E.modo = m;
  $$("[data-modo]").forEach((b) => b.classList.toggle("on", b.dataset.modo === m));
  $("#modo-mes").hidden = m !== "mes";
  $("#modo-dia").hidden = m !== "dia";
  if (m === "mes") cargarMes(); else cargarDia({ silencioso: true });
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-modo]");
  if (b && b.dataset.modo !== E.modo) { cambiarModo(b.dataset.modo); return; }
  const mt = e.target.closest("[data-metrica]");
  if (mt) { E.metrica = mt.dataset.metrica; pintarMes(); return; }
  const d = e.target.closest("[data-ir-dia]");
  if (d) { E.dia = d.dataset.irDia; cambiarModo("dia"); window.scrollTo({ top: 0 }); }
});
$("#mes-ant").addEventListener("click", () => { E.mes = mesMas(E.mes, -1); cargarMes(); });
$("#mes-sig").addEventListener("click", () => { E.mes = mesMas(E.mes, 1); cargarMes(); });

// =====================================================
//  USUARIOS Y MONEDAS
// =====================================================
const nombreDe = (u) => (u.nombre || "").trim() || (u.email || "").split("@")[0] || "Sin nombre";
const inicial = (u) => esc(nombreDe(u).trim()[0]?.toUpperCase() || "?");
function fotoDe(u, clase = "") {
  let dentro = `<span class="inicial">${inicial(u)}</span>`;
  if (u.personaje && typeof u.personaje === "object") {
    try { dentro = personajeSVG(u.personaje); } catch (e) { console.warn(e); }
  }
  return `<span class="foto ${clase}">${dentro}</span>`;
}
const fechaDe = (ts) => ts ? new Date(ts).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }) : "—";
const hace = (ts) => {
  if (!ts) return "Nunca";
  const ms = Date.now() - new Date(ts).getTime(), m = Math.floor(ms / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return m < 60 ? `Hace ${Math.max(m, 1)} min` : h < 24 ? `Hace ${h} h` : d < 30 ? `Hace ${d} día${d > 1 ? "s" : ""}` : fechaDe(ts);
};
const num = (n) => Number(n || 0).toLocaleString("es-MX");

function cambiarSeccion(s) {
  E.seccion = s;
  $$("[data-seccion]").forEach((b) => b.classList.toggle("on", b.dataset.seccion === s));
  $("#vista-reservas").hidden = s !== "reservas";
  $("#vista-usuarios").hidden = s !== "usuarios";
  $("#vista-membresias").hidden = s !== "membresias";
  $("#vista-pagina").hidden = s !== "pagina";
  $("#vista-objetos").hidden = s !== "objetos";
  $("#btn-escanear").hidden = s !== "reservas";
  window.scrollTo({ top: 0 });
  if (s === "usuarios") cargarUsuarios({ silencioso: !!E.usuarios });
  else if (s === "membresias") cargarMembresias();
  else if (s === "pagina") pintarPagina();
  else if (s === "objetos") cargarObjetosAdmin().then((ok) => ok && pintarObjetos());
  else if (E.modo === "mes") cargarMes();
  else cargarDia({ silencioso: true });
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-seccion]");
  if (b && b.dataset.seccion !== E.seccion) cambiarSeccion(b.dataset.seccion);
});

// =====================================================
//  PÁGINA: foto de fondo y logo (se guardan en Supabase Storage)
// =====================================================
let pagina = ajustesGuardados();
function pintarPagina() {
  const fondo = pagina.fondo_url || "img/fondo-inicio.jpg";
  $("#pg-fondo-vista").style.backgroundImage = `url(${JSON.stringify(fondo)})`;
  $("#pg-fondo-nota").textContent = pagina.fondo_url ? "Foto que subiste" : "Foto original";
  $("#pg-fondo-quitar").disabled = !pagina.fondo_url;
  aplicarLogo(pagina.logo_url);
  $("#pg-logo-nota").textContent = pagina.logo_url ? "Logo que subiste" : "Logo original de KRSH";
  $("#pg-logo-quitar").disabled = !pagina.logo_url;
  cargarAjustes(sb).then((a) => { if (JSON.stringify(a) !== JSON.stringify(pagina)) { pagina = a || {}; pintarPagina(); } });
}
// Achica la foto antes de subirla (más rápido y no gasta espacio)
async function achicar(archivo, maxLado, tipo, calidad) {
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = URL.createObjectURL(archivo); });
  const k = Math.min(1, maxLado / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  return new Promise((ok) => c.toBlob(ok, tipo, calidad));
}
async function subirImagen(cual, archivo, boton) {
  if (!archivo) return;
  if (!/^image\//.test(archivo.type)) { toast("Elige una imagen (JPG o PNG).", "mal"); return; }
  const etiqueta = boton.querySelector("svg").nextSibling;
  const antes = etiqueta.textContent;
  boton.classList.add("cargando"); etiqueta.textContent = "Subiendo…";
  try {
    const esLogo = cual === "logo";
    const tipo = esLogo ? (archivo.type === "image/jpeg" ? "image/jpeg" : "image/png") : "image/jpeg";
    const blob = await achicar(archivo, esLogo ? 1400 : 2400, tipo, 0.86);
    const ruta = `${cual}-${Date.now()}.${tipo === "image/png" ? "png" : "jpg"}`;
    const { error } = await sb.storage.from("pagina").upload(ruta, blob, { contentType: tipo, cacheControl: "31536000", upsert: false });
    if (error) throw error;
    const url = sb.storage.from("pagina").getPublicUrl(ruta).data.publicUrl;
    const { data, error: e2 } = await sb.rpc("admin_guardar_pagina", esLogo ? { p_logo: url } : { p_fondo: url });
    if (e2) throw e2;
    pagina = data || { ...pagina, [esLogo ? "logo_url" : "fondo_url"]: url };
    try { localStorage.setItem("krsh-ajustes-pagina", JSON.stringify(pagina)); } catch {}
    pintarPagina();
    toast(esLogo ? "Logo actualizado en la página y la app" : "Foto de fondo actualizada");
  } catch (err) {
    console.error(err);
    toast(/bucket|not found|admin_guardar_pagina|sitio_ajustes/i.test(err?.message || "") ? "Falta correr el SQL de la versión 2.0.22 en Supabase." : errorEnEspanol(err), "mal");
  } finally {
    boton.classList.remove("cargando"); etiqueta.textContent = antes;
  }
}
async function quitarImagen(cual) {
  const { data, error } = await sb.rpc("admin_guardar_pagina", cual === "logo" ? { p_logo: "" } : { p_fondo: "" });
  if (error) { toast(errorEnEspanol(error), "mal"); return; }
  pagina = data || {};
  try { localStorage.setItem("krsh-ajustes-pagina", JSON.stringify(pagina)); } catch {}
  pintarPagina();
  toast(cual === "logo" ? "Listo: logo original" : "Listo: foto original");
}
$("#pg-fondo-archivo").addEventListener("change", (e) => { subirImagen("fondo", e.target.files[0], e.target.closest("label")); e.target.value = ""; });
$("#pg-logo-archivo").addEventListener("change", (e) => { subirImagen("logo", e.target.files[0], e.target.closest("label")); e.target.value = ""; });
$("#pg-fondo-quitar").addEventListener("click", () => quitarImagen("fondo"));
$("#pg-logo-quitar").addEventListener("click", () => quitarImagen("logo"));
aplicarLogo(pagina.logo_url);

let cargandoUsuarios = false;
async function cargarUsuarios({ silencioso = false } = {}) {
  if (cargandoUsuarios) return;
  cargandoUsuarios = true;
  $("#btn-recargar").classList.add("gira");
  if (!silencioso) $("#lista-usuarios").innerHTML = `<div class="esqueleto"></div><div class="esqueleto"></div><div class="esqueleto"></div>`;
  const { data, error } = await sb.rpc("admin_usuarios");
  cargandoUsuarios = false;
  $("#btn-recargar").classList.remove("gira");
  if (error) {
    toast(errorEnEspanol(error), "mal");
    $("#lista-usuarios").innerHTML = `<div class="vacio">${ic("alerta")}<p>${esc(errorEnEspanol(error))}</p></div>`;
    return;
  }
  E.usuarios = data || [];
  // Quién tiene "Todo desbloqueado" (si falta el SQL, simplemente no sale)
  const d = await sb.from("desbloqueo_total").select("user_id");
  E.todoSql = !d.error;
  E.todo = new Set((d.data || []).map((x) => x.user_id));
  pintarUsuarios();
}

function pintarUsuarios() {
  const us = E.usuarios || [];
  const semana = Date.now() - 7 * 864e5;
  $("#st-usuarios").textContent = num(us.length);
  $("#st-nuevos").textContent = num(us.filter((u) => new Date(u.creado).getTime() >= semana).length);
  $("#st-activos").textContent = num(us.filter((u) => u.sesiones > 0).length);
  $$("[data-orden]").forEach((b) => b.classList.toggle("on", b.dataset.orden === E.orden));

  const q = E.buscar.trim().toLowerCase();
  const qDig = soloDigitos(q);
  let lista = us.filter((u) => !q ||
    nombreDe(u).toLowerCase().includes(q) || (u.email || "").toLowerCase().includes(q) ||
    (u.personaje?.nombre || "").toLowerCase().includes(q) || (qDig.length >= 3 && soloDigitos(u.telefono).includes(qDig)));
  const orden = {
    recientes: (a, b) => String(b.creado).localeCompare(String(a.creado)),
    monedas: (a, b) => b.monedas - a.monedas,
    sesiones: (a, b) => b.sesiones - a.sesiones || b.gastado - a.gastado,
    nombre: (a, b) => nombreDe(a).localeCompare(nombreDe(b), "es"),
  }[E.orden];
  lista = [...lista].sort(orden);

  if (!us.length) { $("#lista-usuarios").innerHTML = `<div class="vacio">${ic("usuarios")}<p>Todavía no hay personas registradas.</p></div>`; return; }
  if (!lista.length) { $("#lista-usuarios").innerHTML = `<div class="vacio">${ic("buscar")}<p>Nadie coincide con “${esc(E.buscar)}”.</p></div>`; return; }
  $("#lista-usuarios").innerHTML = `<p class="cuantos">${lista.length === us.length ? `${num(us.length)} personas` : `${num(lista.length)} de ${num(us.length)}`}</p>` + lista.map((u) => `
    <button type="button" class="usr" data-usuario="${esc(u.id)}">
      ${fotoDe(u)}
      <div class="usr-t">
        <div class="nom">${esc(nombreDe(u))}${u.es_admin ? `<span class="tag gris mini">${ic("escudo")}Staff</span>` : ""}${E.todo?.has(u.id) ? `<span class="tag mini">${ic("estrella")}Todo</span>` : ""}</div>
        <div class="det"><span>${ic("correo")}${esc(u.email || "")}</span></div>
        <div class="det"><span>${ic("boleto")}${u.sesiones} sesi${u.sesiones === 1 ? "ón" : "ones"}</span>${u.proximas ? `<span class="prox">${u.proximas} próxima${u.proximas > 1 ? "s" : ""}</span>` : ""}<span>Desde ${esc(fechaDe(u.creado))}</span></div>
      </div>
      <span class="monedas-chip">${ic("moneda")}${num(u.monedas)}</span>
    </button>`).join("");
}
$("#buscar-usuario").addEventListener("input", (e) => { E.buscar = e.target.value; pintarUsuarios(); });
document.addEventListener("click", (e) => {
  const o = e.target.closest("[data-orden]");
  if (o) { E.orden = o.dataset.orden; pintarUsuarios(); }
});

// ---------- Hoja de un usuario ----------
async function abrirUsuario(u) {
  E.abierta = null;
  E.usuario = u; E.cantidad = 0; E.motivo = ""; E.movs = null;
  pintarUsuario();
  $("#velo").hidden = false; $("#hoja").hidden = false;
  $("#hoja").scrollTop = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => { $("#velo").classList.add("ver"); $("#hoja").classList.add("ver"); }));
  cargarMovs(u.id);
}
async function cargarMovs(id) {
  const { data, error } = await sb.from("monedas_movimientos").select("cantidad,motivo,created_at,tipo").eq("user_id", id).order("created_at", { ascending: false }).limit(20);
  if (E.usuario?.id !== id) return;
  E.movs = error ? [] : data || [];
  pintarUsuario();
}

function pintarUsuario() {
  const u = E.usuario;
  if (!u) return;
  const tel = soloDigitos(u.telefono);
  const wa = tel.length === 10 ? "52" + tel : tel;
  const porSesiones = Math.floor(Number(u.gastado || 0) / 20);
  const nuevo = u.monedas + E.cantidad;
  const nac = u.nacimiento ? deIso(String(u.nacimiento).slice(0, 10)).toLocaleDateString("es-MX", { day: "numeric", month: "long" }) : "—";
  $("#hoja-cont").innerHTML = `
    <div class="h-cab">
      <span class="h-cod">${u.es_admin ? "STAFF" : "CLIENTE"}</span>
      <button type="button" class="ic-btn" data-cerrar-hoja aria-label="Cerrar">${ic("cerrar")}</button>
    </div>
    <div class="u-cab">
      ${fotoDe(u, "grande")}
      <div style="min-width:0">
        <h2 class="anton h-nom">${esc(nombreDe(u))}</h2>
        ${u.personaje?.nombre ? `<p class="muted">Personaje: <b style="color:var(--texto)">${esc(u.personaje.nombre)}</b></p>` : ""}
        <p class="muted">${esc(u.email || "")}</p>
      </div>
    </div>
    ${tel ? `<div class="contacto">
      <a href="tel:${esc(tel)}">${ic("telefono")}${esc(u.telefono)}</a>
      <a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${ic("chat")}WhatsApp</a>
    </div>` : ""}
    <div class="h-grid">
      <div><small>Sesiones</small><b>${u.sesiones}${u.proximas ? ` <span class="muted">+ ${u.proximas} próx.</span>` : ""}</b></div>
      <div><small>Ha gastado</small><b>${dinero(u.gastado)}</b></div>
      <div><small>Se unió</small><b>${esc(fechaDe(u.creado))}</b></div>
      <div><small>Último acceso</small><b>${esc(hace(u.ultimo_acceso))}</b></div>
      <div class="ancho"><small>Cumpleaños</small><b>${esc(nac)}</b></div>
    </div>

    <div class="h-lbl"><span>Logros y personaje</span></div>
    <button type="button" class="todo-fila ${E.todo?.has(u.id) ? "on" : ""}" data-todo ${E.todoSql === false ? "disabled" : ""} role="switch" aria-checked="${E.todo?.has(u.id) ? "true" : "false"}">
      <span class="todo-ic">${ic("estrella")}</span>
      <span class="todo-tx"><b>Todo desbloqueado</b><small>${E.todoSql === false ? "Falta correr supabase-desbloqueo.sql en Supabase." : E.todo?.has(u.id) ? "Tiene todos los logros, ropa, cascos, armas y disfraces." : "Actívalo para darle todos los logros, ropa, cascos, armas y disfraces."}</small></span>
      <span class="sw"><i></i></span>
    </button>

    <div class="h-lbl"><span>Monedas KRSH</span></div>
    <div class="mon-box">
      <div class="mon-num">${ic("moneda")}<b>${num(u.monedas)}</b></div>
      <p class="muted">${num(porSesiones)} por sus sesiones${u.ajuste ? ` · ${u.ajuste > 0 ? "+" : ""}${num(u.ajuste)} del staff` : ""}</p>
    </div>
    <div class="mon-pasos">
      ${[-50, -10, 10, 50, 100].map((n) => `<button type="button" data-sumar="${n}" class="${n < 0 ? "neg" : ""}">${n > 0 ? "+" : "−"}${Math.abs(n)}</button>`).join("")}
    </div>
    <div class="mon-ajuste">
      <button type="button" class="ic-btn" data-sumar="-1" aria-label="Quitar una">${ic("menos")}</button>
      <input type="number" id="inp-cantidad" inputmode="numeric" value="${E.cantidad || ""}" placeholder="0">
      <button type="button" class="ic-btn" data-sumar="1" aria-label="Dar una">${ic("mas")}</button>
    </div>
    <input type="text" id="inp-motivo" class="mon-motivo" maxlength="120" placeholder="Motivo (opcional)" value="${esc(E.motivo)}">
    <p class="mon-prev ${E.cantidad < 0 ? "neg" : ""}">${E.cantidad ? `Quedará con <b>${num(Math.max(nuevo, 0))}</b> monedas${nuevo < 0 ? " (no puede ser menos de 0)" : ""}` : "Elige cuántas monedas dar o quitar"}</p>
    <button type="button" class="cta" data-guardar-monedas ${!E.cantidad || nuevo < 0 ? "disabled" : ""}>${ic("moneda")}${E.cantidad > 0 ? `Dar ${num(E.cantidad)} monedas` : E.cantidad < 0 ? `Quitar ${num(-E.cantidad)} monedas` : "Guardar"}</button>

    <div class="h-lbl"><span>Movimientos y canjes</span></div>
    <div class="movs">${E.movs === null ? `<div class="esqueleto chico"></div>` : E.movs.length ? E.movs.map((m) => `
      <div class="mov"><span class="${m.cantidad > 0 ? "mas" : "menos"}">${m.cantidad > 0 ? "+" : "−"}${num(Math.abs(m.cantidad))}</span><div><b>${esc(m.tipo === "canje" ? (m.motivo || "Canje").replace(/^Canje: /, "Canjeó: ") : m.tipo === "devolucion" ? "Devolución: reserva cancelada" : m.motivo || (m.cantidad > 0 ? "Monedas de regalo" : "Monedas quitadas"))}</b><small>${esc(fechaDe(m.created_at))}</small></div></div>`).join("")
      : `<p class="muted" style="padding:6px 2px">Sin cambios todavía.</p>`}</div>`;
}

function fijarCantidad(n) {
  E.cantidad = Math.max(-100000, Math.min(100000, Math.trunc(n) || 0));
  const motivo = $("#inp-motivo"); if (motivo) E.motivo = motivo.value;
  pintarUsuario();
}
document.addEventListener("input", (e) => {
  if (!E.usuario) return;
  if (e.target.id === "inp-motivo") E.motivo = e.target.value;
  if (e.target.id === "inp-cantidad") {
    E.cantidad = Math.max(-100000, Math.min(100000, Math.trunc(Number(e.target.value)) || 0));
    const nuevo = E.usuario.monedas + E.cantidad;
    const prev = $(".mon-prev"), btn = $("[data-guardar-monedas]");
    prev.className = "mon-prev" + (E.cantidad < 0 ? " neg" : "");
    prev.innerHTML = E.cantidad ? `Quedará con <b>${num(Math.max(nuevo, 0))}</b> monedas${nuevo < 0 ? " (no puede ser menos de 0)" : ""}` : "Elige cuántas monedas dar o quitar";
    btn.disabled = !E.cantidad || nuevo < 0;
    btn.innerHTML = `${ic("moneda")}${E.cantidad > 0 ? `Dar ${num(E.cantidad)} monedas` : E.cantidad < 0 ? `Quitar ${num(-E.cantidad)} monedas` : "Guardar"}`;
  }
});
document.addEventListener("click", async (e) => {
  const fila = e.target.closest("[data-usuario]");
  if (fila) { const u = (E.usuarios || []).find((x) => x.id === fila.dataset.usuario); if (u) abrirUsuario(u); return; }
  if (!E.usuario) return;
  const s = e.target.closest("[data-sumar]");
  if (s) { fijarCantidad(E.cantidad + Number(s.dataset.sumar)); return; }
  const td = e.target.closest("[data-todo]");
  if (td && !td.disabled) {
    const u = E.usuario, activar = !E.todo?.has(u.id);
    td.disabled = true;
    const { error } = await sb.rpc("admin_desbloquear", { p_user: u.id, p_activar: activar });
    if (error) { toast(/admin_desbloquear|desbloqueo_total/i.test(error.message || "") ? "Falta correr supabase-desbloqueo.sql en Supabase." : errorEnEspanol(error), "mal"); pintarUsuario(); return; }
    E.todo = E.todo || new Set();
    if (activar) E.todo.add(u.id); else E.todo.delete(u.id);
    if (navigator.vibrate) navigator.vibrate(30);
    toast(activar ? `${nombreDe(u).split(" ")[0]} ya tiene todo desbloqueado` : `Se quitó el desbloqueo a ${nombreDe(u).split(" ")[0]}`, "bien");
    pintarUsuarios();
    pintarUsuario();
    return;
  }
  const g = e.target.closest("[data-guardar-monedas]");
  if (g && !g.disabled) {
    const u = E.usuario, cant = E.cantidad;
    g.disabled = true; g.textContent = "Guardando...";
    const { data, error } = await sb.rpc("admin_monedas", { p_user: u.id, p_cantidad: cant, p_motivo: E.motivo.trim() || null });
    if (error) { toast(errorEnEspanol(error), "mal"); pintarUsuario(); return; }
    u.monedas = Number(data);
    u.ajuste = Number(u.ajuste || 0) + cant;
    E.cantidad = 0; E.motivo = "";
    if (navigator.vibrate) navigator.vibrate(30);
    toast(cant > 0 ? `+${num(cant)} monedas para ${nombreDe(u).split(" ")[0]}` : `${num(-cant)} monedas quitadas`, "bien");
    pintarUsuarios();
    pintarUsuario();
    cargarMovs(u.id);
  }
});

// =====================================================
//  ESCÁNER DE QR
// =====================================================
let stream = null, buscando = false, detector = null, lienzo = null;

function cargarJsQR() {
  if (window.jsQR) return Promise.resolve();
  return new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "jsqr.js"; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
}

async function abrirEscaner() {
  $("#escaner").hidden = false;
  $("#inp-codigo").value = "";
  ayuda("Apunta al QR del boleto del cliente");
  try {
    if ("BarcodeDetector" in window) {
      try { if ((await BarcodeDetector.getSupportedFormats()).includes("qr_code")) detector = new BarcodeDetector({ formats: ["qr_code"] }); } catch { detector = null; }
    }
    if (!detector) await cargarJsQR();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    const v = $("#video");
    v.srcObject = stream;
    await v.play();
    buscando = true;
    requestAnimationFrame(leerCuadro);
  } catch (err) {
    console.warn(err);
    ayuda("No se pudo abrir la cámara. Da permiso a la cámara o escribe el código abajo.", true);
  }
}
function cerrarEscaner() {
  buscando = false;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  $("#video").srcObject = null;
  $("#escaner").hidden = true;
}
function ayuda(t, mal = false) { const a = $("#esc-ayuda"); a.textContent = t; a.className = "esc-ayuda" + (mal ? " mal" : ""); }

async function leerCuadro() {
  if (!buscando) return;
  const v = $("#video");
  if (v.readyState >= 2) {
    let texto = null;
    try {
      if (detector) {
        const r = await detector.detect(v);
        texto = r[0]?.rawValue || null;
      } else if (window.jsQR) {
        // Solo el cuadro del centro (donde está el marco), a buena resolución
        lienzo ||= document.createElement("canvas");
        const lado = Math.min(v.videoWidth, v.videoHeight), T = Math.min(720, lado);
        lienzo.width = T; lienzo.height = T;
        const cx = lienzo.getContext("2d", { willReadFrequently: true });
        cx.drawImage(v, (v.videoWidth - lado) / 2, (v.videoHeight - lado) / 2, lado, lado, 0, 0, T, T);
        const img = cx.getImageData(0, 0, T, T);
        texto = window.jsQR(img.data, T, T, { inversionAttempts: "dontInvert" })?.data || null;
      }
    } catch (e) { console.warn(e); }
    if (texto) {
      const id = idDeTexto(texto);
      if (id) { buscando = false; if (navigator.vibrate) navigator.vibrate(60); await buscarYAbrir(id); return; }
      ayuda("Ese QR no es de un boleto KRSH.", true);
    }
  }
  setTimeout(() => requestAnimationFrame(leerCuadro), detector ? 120 : 200);
}

// "KRSH RAGE ROOM · KRSH-00005 ..."  o  "KRSH-00005"  o  "5"
function idDeTexto(t) {
  const m = String(t).toUpperCase().match(/KRSH-?\s*(\d{1,9})/);
  if (m) return Number(m[1]);
  const solo = String(t).trim();
  return /^\d{1,9}$/.test(solo) ? Number(solo) : null;
}

async function buscarYAbrir(id) {
  ayuda("Buscando reserva...");
  const { data, error } = await sb.from("reservas").select("*").eq("id", id).maybeSingle();
  if (error || !data) {
    ayuda(error ? errorEnEspanol(error) : `No existe la reserva KRSH-${String(id).padStart(5, "0")}.`, true);
    if (stream) { buscando = true; setTimeout(() => requestAnimationFrame(leerCuadro), 1500); }
    return;
  }
  cerrarEscaner();
  if (E.modo !== "dia") { E.modo = "dia"; $$("[data-modo]").forEach((b) => b.classList.toggle("on", b.dataset.modo === "dia")); $("#modo-mes").hidden = true; $("#modo-dia").hidden = false; }
  if (data.fecha !== E.dia || !E.reservas.length) { E.dia = data.fecha; await cargarDia({ silencioso: true }); }
  abrirHoja(E.reservas.find((x) => x.id === data.id) || data);
}

$("#btn-escanear").addEventListener("click", abrirEscaner);
$("#esc-cerrar").addEventListener("click", cerrarEscaner);
$("#form-codigo").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = idDeTexto($("#inp-codigo").value);
  if (!id) { ayuda("Escribe un código como KRSH-00005.", true); return; }
  buscando = false;
  buscarYAbrir(id);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("#escaner").hidden) cerrarEscaner(); else if (E.abierta || E.usuario) cerrarHoja();
});

// ---------- Arranque ----------
sb.auth.onAuthStateChange((evento) => { if (evento === "SIGNED_OUT") mostrar("#pantalla-entrar"); });
revisarSesion();

// =====================================================
//  MEMBRESÍAS (KRSH Memberships + KRSH Custom)
// =====================================================
const ESTADO_M = { active: ["Activa", "verde"], pending_payment: ["Por cobrar", "amarillo"], past_due: ["Pago atrasado", "rojo"], canceled: ["Cancelada", "gris"], expired: ["Vencida", "gris"], suspended: ["En pausa", "rojo"] };
let mtab = "miembros", MD = null, cargandoM = false;
async function cargarMembresias() {
  if (cargandoM) return; cargandoM = true;
  $("#btn-recargar").classList.add("gira");
  if (!MD) $("#m-cont").innerHTML = `<div class="esqueleto"></div><div class="esqueleto"></div>`;
  const { data, error } = await sb.rpc("admin_membresias");
  cargandoM = false; $("#btn-recargar").classList.remove("gira");
  if (error) { $("#m-cont").innerHTML = `<div class="vacio">${ic("alerta")}<p>${esc(/admin_membresias|function/i.test(error.message) ? "Falta correr supabase-membresias.sql en Supabase." : errorEnEspanol(error))}</p></div>`; return; }
  MD = data; pintarMembresias();
}
const fechaM = (f) => f ? deIso(String(f).slice(0, 10)).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }) : "—";
const nombreBen = (id) => MD.beneficios.find((b) => b.id === id)?.nombre || id;
function pintarMembresias() {
  const ms = MD.miembros || [];
  $("#st-m-activas").textContent = num(ms.filter((m) => m.estado === "active").length);
  $("#st-m-cobrar").textContent = num(ms.filter((m) => m.estado === "pending_payment" || m.estado === "past_due").length);
  $("#st-m-cobrado").textContent = dinero(MD.mes?.cobrado);
  $$("[data-mtab]").forEach((b) => b.classList.toggle("on", b.dataset.mtab === mtab));
  $("#m-cont").innerHTML = { miembros: vistaMiembros, planes: vistaPlanes, custom: vistaCustom, historial: vistaHistorialM }[mtab]();
}
document.addEventListener("click", (e) => { const t = e.target.closest("[data-mtab]"); if (t) { mtab = t.dataset.mtab; pintarMembresias(); } });

function vistaMiembros() {
  const ms = MD.miembros || [];
  if (!ms.length) return `<div class="vacio">${ic("corona")}<p>Todavía nadie tiene membresía.</p></div>`;
  return ms.map((m) => { const [et, cl] = ESTADO_M[m.estado];
    return `<button type="button" class="usr" data-miembro="${m.id}">
      ${fotoDe({ nombre: m.nombre, personaje: m.personaje })}
      <div class="usr-t">
        <div class="nom">${esc(m.nombre)}<span class="tag ${cl} mini">${et}</span></div>
        <div class="det"><span>${ic("corona")}${esc(m.config.nombre)}${m.plan ? "" : " · personalizada"}</span><span>${dinero(m.precio)}/mes</span></div>
        <div class="det">${m.estado === "pending_payment" ? `<span>Pidió el ${esc(fechaM(m.creada))}</span>` : `<span>${ic("boleto")}${m.disponibles} de ${m.total} accesos</span><span>${m.estado === "past_due" ? `Gracia hasta ${esc(fechaM(m.gracia_hasta))}` : `Renueva ${esc(fechaM(sumarDias(m.periodo_fin, 1)))}`}</span>`}${m.config_siguiente ? `<span class="prox">Cambia a ${esc(m.config_siguiente.nombre)}</span>` : ""}</div>
      </div>
    </button>`; }).join("");
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-miembro]");
  if (!b) return;
  E.abierta = null; E.usuario = null;
  E.miembro = MD.miembros.find((m) => String(m.id) === b.dataset.miembro); E.miembro.hist = null; E.metodoM = "efectivo";
  pintarMiembro();
  $("#velo").hidden = false; $("#hoja").hidden = false; $("#hoja").scrollTop = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => { $("#velo").classList.add("ver"); $("#hoja").classList.add("ver"); }));
  const id = E.miembro.id, { data } = await sb.rpc("admin_membresia_historial", { p_id: id });
  if (E.miembro?.id === id) { E.miembro.hist = data || { eventos: [], pagos: [] }; pintarMiembro(); }
});
const TXT_EVENTO = { solicitada: "Pidió la membresía", activada: "Se activó (pago confirmado)", renovada: "Se renovó", acceso_usado: "Usó un acceso", acceso_devuelto: "Se le regresó un acceso",
  descuento: "Usó su descuento", cambio_pedido: "Pidió un cambio", cambio_aplicado: "Se aplicó el cambio", cancelada: "Cancelada", suspendida: "Suspendida", reactivada: "Reactivada",
  pago_fallido: "Pago rechazado", pago_pendiente: "No llegó el pago", pago_revisar: "Pago por revisar", vencida: "Venció", proxima_renovacion: "Aviso: renueva en 3 días", proximo_vencimiento: "Aviso: termina en 3 días", cumpleanos: "Beneficio de cumpleaños" };
function pintarMiembro() {
  const m = E.miembro; if (!m) return;
  const q = m.config, [et, cl] = ESTADO_M[m.estado], h = m.hist;
  const cobrar = m.estado === "pending_payment" || m.estado === "past_due" || (m.estado === "active" && m.periodo_fin && m.periodo_fin <= sumarDias(iso(), 3));
  const precioCobro = m.estado === "pending_payment" ? m.precio : (m.config_siguiente?.precio ?? m.precio);
  $("#hoja-cont").innerHTML = `
    <div class="h-cab"><span class="h-cod">MEMBRESÍA</span>
      <div style="display:flex;gap:8px;align-items:center"><span class="tag ${cl}">${et}</span><button type="button" class="ic-btn" data-cerrar-hoja aria-label="Cerrar">${ic("cerrar")}</button></div></div>
    <div class="u-cab">${fotoDe({ nombre: m.nombre, personaje: m.personaje }, "grande")}<div style="min-width:0"><h2 class="anton h-nom">${esc(m.nombre)}</h2><p class="muted">${esc(m.email || "")}</p></div></div>
    <div class="m-plan">
      <div class="mp-cab"><b>${esc(q.nombre)}</b><span>${dinero(m.precio)}/mes</span></div>
      <p class="muted">${q.accesos_total} accesos · base ${esc(q.base)}${(q.beneficios || []).length ? " · " + q.beneficios.map((b) => esc(b.nombre)).join(" · ") : ""}</p>
      ${m.config_siguiente ? `<p class="mp-cambio">${ic("calendario")}Desde ${esc(fechaM(sumarDias(m.periodo_fin, 1)))}: ${esc(m.config_siguiente.nombre)} · ${dinero(m.config_siguiente.precio)}/mes</p>` : ""}
    </div>
    <div class="h-grid">
      <div><small>Accesos este mes</small><b>${m.estado === "pending_payment" ? "—" : `${m.disponibles} de ${m.total}`}</b></div>
      <div><small>${m.estado === "past_due" ? "Gracia hasta" : "Vence el ciclo"}</small><b>${esc(fechaM(m.estado === "past_due" ? m.gracia_hasta : m.periodo_fin))}</b></div>
      <div><small>Miembro desde</small><b>${esc(fechaM(m.inicio))}</b></div>
      <div><small>Renovación automática</small><b>${m.renovacion_auto ? "Sí (autorizada)" : "No"}</b></div>
    </div>
    ${cobrar ? `<div class="h-lbl"><span>Cobrar en recepción</span></div>
      <div class="metodos">${["efectivo", "tarjeta", "transferencia"].map((x) => `<button type="button" class="${E.metodoM === x ? "on" : ""}" data-metodo-m="${x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join("")}</div>
      <button type="button" class="cta" data-m-accion="cobrar">${ic("check")}Cobré ${dinero(precioCobro)} · ${m.estado === "pending_payment" ? "activar" : "renovar"}</button>
      <p class="muted chico" style="margin-top:6px">Al confirmar se crean sus accesos del mes. Si lo tocas dos veces no se cobra doble.</p>` : ""}
    <div class="m-acciones">
      ${["active", "past_due"].includes(m.estado) ? `<button type="button" class="cta gris" data-m-accion="suspender">Pausar</button>` : ""}
      ${m.estado === "suspended" ? `<button type="button" class="cta gris" data-m-accion="reactivar">Reactivar</button>` : ""}
      ${!["canceled", "expired"].includes(m.estado) ? `<button type="button" class="cta gris rojo-t" data-m-accion="cancelar">Cancelar membresía</button>` : ""}
    </div>
    <div class="h-lbl"><span>Pagos</span></div>
    <div class="movs">${!h ? `<div class="esqueleto chico"></div>` : h.pagos.length ? h.pagos.map((p) => `<div class="mov"><span class="${p.estado === "aprobado" ? "mas" : "menos"}">${dinero(p.monto)}</span><div><b>${p.estado === "aprobado" ? ({ activada: "Activación", renovada: "Renovación" }[p.resultado] || "Pago") : "Rechazado"} · ${esc(p.proveedor === "recepcion" ? "Recepción" : p.proveedor)}${p.metodo ? " (" + esc(p.metodo) + ")" : ""}</b><small>${esc(fechaDe(p.created_at))}</small></div></div>`).join("") : `<p class="muted" style="padding:6px 2px">Sin pagos todavía.</p>`}</div>
    <div class="h-lbl"><span>Historial</span></div>
    <div class="movs">${!h ? "" : h.eventos.map((v) => `<div class="mov"><span class="m-ev">${ic(v.tipo === "acceso_usado" ? "boleto" : v.tipo.includes("pago") ? "tarjeta" : "corona")}</span><div><b>${esc(TXT_EVENTO[v.tipo] || v.titulo || v.tipo)}${v.tipo === "acceso_usado" && Number(v.datos?.upgrade) ? ` · upgrade ${dinero(v.datos.upgrade)}` : ""}</b><small>${esc(fechaDe(v.fecha))} · ${esc(v.por || "Sistema")}</small></div></div>`).join("")}</div>`;
}
document.addEventListener("click", async (e) => {
  const mm = e.target.closest("[data-metodo-m]"); if (mm) { E.metodoM = mm.dataset.metodoM; pintarMiembro(); return; }
  const a = e.target.closest("[data-m-accion]"); if (!a || !E.miembro) return;
  const acc = a.dataset.mAccion;
  if (acc !== "cobrar" && !confirm({ suspender: "¿Pausar esta membresía? No podrá usar sus beneficios.", reactivar: "¿Reactivar esta membresía?", cancelar: "¿Cancelar esta membresía? Ya no se renovará." }[acc])) return;
  a.disabled = true;
  const { error } = await sb.rpc("admin_membresia", { p_id: E.miembro.id, p_accion: acc, p_metodo: E.metodoM });
  if (error) { a.disabled = false; toast(/ya_pagada/i.test(error.message) ? "Este mes ya está pagado." : errorEnEspanol(error), "mal"); return; }
  toast({ cobrar: "Pago registrado. Accesos listos.", suspender: "Membresía en pausa", reactivar: "Membresía reactivada", cancelar: "Membresía cancelada" }[acc]);
  cerrarHoja(); MD = null; cargarMembresias();
});

// ---------- Planes prediseñados (configuraciones guardadas) ----------
function vistaPlanes() {
  return `<p class="muted m-nota">Los planes son configuraciones guardadas de KRSH Custom con su propio precio. Si cambias el precio, aplica para quien contrate desde hoy: los miembros actuales conservan lo que contrataron.</p>` +
  MD.planes.map((p) => { const c = p.cotizacion || {}, valor = Number(c.valor_en_experiencias || 0);
    return `<div class="m-card" data-plan="${esc(p.id)}">
      <div class="mc-cab"><input class="m-inp nom" data-k="nombre" value="${esc(p.nombre)}" maxlength="40"><label class="m-sw"><input type="checkbox" data-k="activo" ${p.activo ? "checked" : ""}><span>Visible</span></label></div>
      <div class="m-campos">
        <label>Precio al mes<input class="m-inp" type="number" data-k="precio" value="${Number(p.precio)}" min="1"></label>
        <label>Accesos al mes<input class="m-inp" type="number" data-k="accesos" value="${p.accesos}" min="1" max="30"></label>
      </div>
      <div class="m-bens">${MD.beneficios.map((b) => `<label class="m-chk"><input type="checkbox" data-ben="${esc(b.id)}" ${p.beneficios.includes(b.id) ? "checked" : ""}><span>${esc(b.nombre)}</span></label>`).join("")}</div>
      <label class="m-chk"><input type="checkbox" data-k="recomendado" ${p.recomendado ? "checked" : ""}><span>Marcar como Recomendado</span></label>
      <div class="m-sim">
        <div><small>Valor en experiencias</small><b>${dinero(valor)}</b></div>
        <div><small>Armado por partes</small><b>${dinero(c.precio_por_partes)}</b></div>
        <div><small>El cliente ahorra</small><b>${valor ? Math.round(100 - 100 * Number(p.precio) / valor) : 0}%</b></div>
      </div>
      <button type="button" class="cta" data-guardar-plan="${esc(p.id)}">Guardar ${esc(p.nombre)}</button>
    </div>`; }).join("");
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-guardar-plan]"); if (!b) return;
  const card = b.closest("[data-plan]"), v = (k) => card.querySelector(`[data-k="${k}"]`);
  const body = { nombre: v("nombre").value, precio: Number(v("precio").value), accesos: Number(v("accesos").value), activo: v("activo").checked, recomendado: v("recomendado").checked,
    beneficios: [...card.querySelectorAll("[data-ben]:checked")].map((x) => x.dataset.ben) };
  if (/ilimitad/i.test(body.nombre)) return toast("No se puede usar la palabra ilimitado.", "mal");
  b.disabled = true;
  const { error } = await sb.rpc("admin_plan_guardar", { p_id: card.dataset.plan, p: body });
  b.disabled = false;
  if (error) return toast(errorEnEspanol(error), "mal");
  toast("Plan guardado"); MD = null; cargarMembresias();
});

// ---------- Reglas de KRSH Custom ----------
function vistaCustom() {
  const c = MD.config, base = Number(MD.bases.find((b) => b.paquete === "First Break")?.precio || 599);
  const fila = (t, i) => `<div class="m-tar" data-tar="${i}"><span class="mt-n"><input class="m-inp" type="number" data-t="accesos" value="${t.accesos}" min="1" max="30"> accesos</span>
    <input class="m-inp" type="number" data-t="precio" value="${Number(t.precio)}" min="1"><small>${t.accesos * base ? `Vale ${dinero(t.accesos * base)} · ahorra ${Math.round(100 - 100 * t.precio / (t.accesos * base))}%` : ""}</small>
    <label class="m-sw"><input type="checkbox" data-t="activo" ${t.activo ? "checked" : ""}><span></span></label></div>`;
  return `
    <div class="m-card">
      <label class="m-sw grande"><input type="checkbox" id="c-activo" ${c.custom_activo ? "checked" : ""}><span>KRSH Custom encendido</span></label>
      <p class="muted chico">Si lo apagas, los clientes solo ven los planes. Las membresías personalizadas que ya existen siguen igual.</p>
    </div>
    <div class="m-card"><b class="mc-tit">Precio según accesos al mes</b>
      <div id="c-tarifas">${MD.tarifas.map(fila).join("")}</div>
      <button type="button" class="cta gris chico" id="c-mas-tarifa">${ic("mas")}Agregar otra cantidad</button>
    </div>
    <div class="m-card"><b class="mc-tit">Accesos adicionales y límites</b>
      <label class="m-sw"><input type="checkbox" id="c-extra" ${c.extra_activo ? "checked" : ""}><span>Permitir accesos adicionales</span></label>
      <div class="m-campos">
        <label>Precio por acceso adicional<input class="m-inp" type="number" id="c-extra-precio" value="${Number(c.extra_precio)}"></label>
        <label>Máximo adicionales<input class="m-inp" type="number" id="c-extra-max" value="${c.extra_max}"></label>
        <label>Mínimo de accesos<input class="m-inp" type="number" id="c-min" value="${c.min_accesos}"></label>
        <label>Máximo de accesos<input class="m-inp" type="number" id="c-max" value="${c.max_accesos}"></label>
      </div>
    </div>
    <div class="m-card"><b class="mc-tit">Experiencia base</b>
      ${MD.bases.map((b, i) => `<div class="m-tar" data-base="${i}"><span class="mt-n"><b>${esc(b.paquete)}</b><small>Vale ${dinero(b.precio)}</small></span>
        <label class="mt-rec">+<input class="m-inp" type="number" data-b="recargo_acceso" value="${Number(b.recargo_acceso)}"> por acceso</label>
        <label class="m-sw"><input type="checkbox" data-b="activo" ${b.activo ? "checked" : ""}><span></span></label></div>`).join("")}
    </div>
    <div class="m-card"><b class="mc-tit">Beneficios</b>
      ${MD.beneficios.map((b, i) => `<div class="m-ben" data-bene="${i}">
        <div class="mc-cab"><input class="m-inp nom" data-e="nombre" value="${esc(b.nombre)}"><label class="m-sw"><input type="checkbox" data-e="activo" ${b.activo ? "checked" : ""}><span></span></label></div>
        <div class="m-campos tres">
          <label>Precio al mes<input class="m-inp" type="number" data-e="precio" value="${Number(b.precio)}"></label>
          ${b.tipo === "descuento" ? `<label>% de descuento<input class="m-inp" type="number" data-e="valor" value="${Number(b.valor)}"></label>` : `<span></span>`}
          <label>Desde (accesos)<input class="m-inp" type="number" data-e="min_accesos" value="${b.min_accesos}"></label>
        </div>
        ${b.grupo ? `<p class="muted chico">Grupo “${esc(b.grupo)}”: el cliente solo puede elegir uno.</p>` : ""}
      </div>`).join("")}
    </div>
    <div class="m-card"><b class="mc-tit">Pagos y vencimiento</b>
      <div class="m-campos">
        <label>Días de gracia si falla el pago<input class="m-inp" type="number" id="c-gracia" value="${c.dias_gracia}"></label>
        <label>Accesos que pasan al mes siguiente<input class="m-inp" type="number" id="c-arrastre" value="${c.arrastre_max}"></label>
      </div>
      <p class="muted chico">0 = los accesos no usados vencen al terminar el mes. Los cambios de membresía se aplican al siguiente ciclo, sin prorrateo.</p>
    </div>
    <button type="button" class="cta" id="c-guardar">Guardar reglas</button>`;
}
document.addEventListener("click", async (e) => {
  if (e.target.closest("#c-mas-tarifa")) { MD.tarifas.push({ accesos: Math.max(0, ...MD.tarifas.map((t) => t.accesos)) + 2, precio: 0, activo: false }); pintarMembresias(); return; }
  if (!e.target.closest("#c-guardar")) return;
  const val = (id) => $(id).value, n = (x) => Number(x);
  const p = {
    config: { custom_activo: $("#c-activo").checked, extra_activo: $("#c-extra").checked, extra_precio: n(val("#c-extra-precio")), extra_max: n(val("#c-extra-max")),
      min_accesos: n(val("#c-min")), max_accesos: n(val("#c-max")), dias_gracia: n(val("#c-gracia")), arrastre_max: n(val("#c-arrastre")) },
    tarifas: $$("[data-tar]").map((r) => ({ accesos: n(r.querySelector('[data-t="accesos"]').value), precio: n(r.querySelector('[data-t="precio"]').value), activo: r.querySelector('[data-t="activo"]').checked })).filter((t) => t.accesos > 0 && t.precio > 0),
    bases: $$("[data-base]").map((r) => ({ paquete: MD.bases[n(r.dataset.base)].paquete, recargo_acceso: n(r.querySelector('[data-b="recargo_acceso"]').value), activo: r.querySelector('[data-b="activo"]').checked })),
    beneficios: $$("[data-bene]").map((r) => { const b = MD.beneficios[n(r.dataset.bene)], g = (k) => r.querySelector(`[data-e="${k}"]`);
      return { ...b, nombre: g("nombre").value, activo: g("activo").checked, precio: n(g("precio").value), valor: g("valor") ? n(g("valor").value) : b.valor, min_accesos: n(g("min_accesos").value) }; }),
  };
  const b = $("#c-guardar"); b.disabled = true;
  const { error } = await sb.rpc("admin_membresia_reglas", { p });
  b.disabled = false;
  if (error) return toast(errorEnEspanol(error), "mal");
  toast("Reglas guardadas"); MD = null; cargarMembresias();
});

function vistaHistorialM() {
  const cs = MD.cambios || [];
  return `<p class="muted m-nota">Cada cambio de precios, planes o reglas queda guardado con quién lo hizo y cómo estaba antes.</p>` + (cs.length ? cs.map((c) => {
    const a = c.datos?.antes || {}, d = c.datos?.despues || {};
    const dif = ["precio", "accesos", "nombre", "activo", "recomendado"].filter((k) => k in d && JSON.stringify(a[k]) !== JSON.stringify(d[k])).map((k) => `${k}: ${esc(typeof a[k] === "number" ? dinero(a[k]) : String(a[k] ?? "—"))} → ${esc(typeof d[k] === "number" ? dinero(d[k]) : String(d[k]))}`);
    return `<div class="mov m-hist"><span class="m-ev">${ic(c.tipo === "plan_editado" ? "corona" : "escudo")}</span><div><b>${esc(c.titulo)}</b><small>${esc(fechaDe(c.fecha))} · ${esc(c.por)}</small>${dif.length ? `<p class="muted chico">${dif.join(" · ")}</p>` : ""}</div></div>`; }).join("")
    : `<div class="vacio">${ic("escudo")}<p>Sin cambios todavía.</p></div>`);
}

// Ir entre la app y el panel de staff sin dejar "atrás" (el gesto de regresar no salta de uno a otro)
document.addEventListener("click", (e) => { const a = e.target.closest("a[data-reemplazar]"); if (a) { e.preventDefault(); location.replace(a.href); } });

// =====================================================
//  OBJETOS · créditos S, M y L (2.2.0)
//  Preparar el día, catálogo de objetos, y créditos de tamaños y paquetes.
// =====================================================
const CAT_OBJ = [["vidrio", "Vidrio", "botella"], ["ceramica", "Cerámica", "plato"], ["electronicos", "Electrónicos", "teclado"], ["pantallas", "Pantallas", "tele"], ["muebles", "Muebles", "silla"], ["otros", "Otros", "caja"]];
const nomCat = (k) => CAT_OBJ.find((c) => c[0] === k)?.[1] || "Otros";
const tamChip = (t) => `<i class="tam tam-${esc(t)}">${esc(t)}</i>`;
const costoT = (t) => Number(E.tamanos.find((x) => x.tamano === t)?.creditos ?? { S: 1, M: 2, L: 4 }[t] ?? 1);
function limitesP(p) {
  const r = Math.max(1, Number(p?.rondas) || 1), L = E.tamanos.find((x) => x.tamano === "L");
  return { cred: Number(p?.creditos || 0) * r, obj: Number(p?.objetos_max || 0) * r, l: L && L.max_por_ronda != null ? Number(L.max_por_ronda) * r : null };
}
function cuentaSel(items) {
  let cred = 0, obj = 0, l = 0;
  Object.entries(items).forEach(([id, q]) => { const o = E.objetos.find((x) => x.id === Number(id)); if (!o || !q) return; cred += costoT(o.tamano) * q; obj += q; if (o.tamano === "L") l += q; });
  return { cred, obj, l };
}

// ---------- En la hoja de la reserva ----------
let editSel = null;   // { krsh, items: {id: cantidad} } mientras recepción la cambia
function seccionSeleccion(r) {
  const s = r.seleccion;
  if (!s) return "";
  const p = paquete(r.paquete_id);
  if (editSel) {
    const lim = limitesP(p), c = cuentaSel(editSel.items);
    const fila = (o) => {
      const q = editSel.items[o.id] || 0;
      const puede = c.cred + costoT(o.tamano) <= lim.cred && (!lim.obj || c.obj < lim.obj) && (o.tamano !== "L" || lim.l == null || c.l < lim.l);
      return `<div class="sel-fila">${tamChip(o.tamano)}<span class="sel-t"><b>${esc(o.nombre)}</b><small>${o.disponible ? `${costoT(o.tamano)} cr · ${esc(nomCat(o.categoria))}` : "Agotado"}</small></span>
        <div class="rg-st"><button type="button" data-sel-obj="${o.id}" data-d="-1" ${q ? "" : "disabled"}>${ic("menos")}</button><b>${q}</b><button type="button" data-sel-obj="${o.id}" data-d="1" ${puede && o.disponible ? "" : "disabled"}>${ic("mas")}</button></div></div>`;
    };
    return `<div class="h-lbl"><span>Qué va a romper</span><span>${c.cred} de ${lim.cred} créditos · ${c.obj}${lim.obj ? ` de ${lim.obj}` : ""} obj${lim.l != null ? ` · ${c.l} de ${lim.l} L` : ""}</span></div>
      <div class="sel-box"><div class="sel-lista">${E.objetos.filter((o) => o.activo).map(fila).join("")}</div>
      <div class="sel-acc"><button type="button" class="cta gris" data-sel-cancelar>Cancelar</button><button type="button" class="cta" data-sel-guardar>${c.obj ? "Guardar selección" : "Guardar: KRSH elige"}</button></div></div>`;
  }
  const items = s.items || [];
  return `<div class="h-lbl"><span>Qué va a romper</span><span>${s.krsh ? `${s.creditos_total} créditos` : `${s.creditos_usados} de ${s.creditos_total} créditos`}</span></div>
    <div class="sel-box">${s.krsh || !items.length
      ? `<div class="sel-krsh">${ic("caja")}<span><b>KRSH elige</b>Arma una mezcla con ${s.creditos_total} créditos${s.l_max ? ` (máximo ${s.l_max} L)` : ""}${s.objetos_max ? ` y hasta ${s.objetos_max} objetos` : ""}.</span></div>`
      : `<div class="lista-mini">${items.map((x) => `<div>${tamChip(x.tamano)}${esc(x.nombre)}<b style="margin-left:auto">×${x.cantidad}</b></div>`).join("")}</div>`}
      ${s.cambiada_por === "staff" ? `<small class="muted">Cambiada por recepción</small>` : ""}
      ${activa(r) && E.objetos.length ? `<button type="button" class="quitar" data-sel-editar>Cambiar</button>` : ""}
    </div>`;
}
document.addEventListener("click", async (e) => {
  const r = E.abierta;
  if (!r) return;
  const t = e.target;
  if (t.closest("[data-sel-editar]")) { editSel = { items: Object.fromEntries((r.seleccion?.items || []).map((x) => [x.id, x.cantidad])) }; pintarHoja(); return; }
  if (t.closest("[data-sel-cancelar]")) { editSel = null; pintarHoja(); return; }
  const b = t.closest("[data-sel-obj]");
  if (b && editSel) { const id = Number(b.dataset.selObj); editSel.items[id] = Math.max(0, (editSel.items[id] || 0) + Number(b.dataset.d)); if (!editSel.items[id]) delete editSel.items[id]; pintarHoja(); return; }
  const g = t.closest("[data-sel-guardar]");
  if (g && editSel) {
    g.disabled = true;
    const items = Object.entries(editSel.items).filter(([, q]) => q > 0).map(([id, q]) => ({ id: Number(id), cantidad: q }));
    const { data, error } = await sb.rpc("cambiar_seleccion", { p_reserva: r.id, p_seleccion: { krsh: !items.length, items } });
    if (error) { toast(errorEnEspanol(error), "mal"); g.disabled = false; return; }
    r.seleccion = data; editSel = null;
    toast("Selección guardada", "bien");
    pintarHoja();
  }
});

// ---------- Sección Objetos ----------
let otab = "preparar", prepDia = iso(), prepDatos = null;
// Categorías del catálogo abiertas (se conservan al guardar)
const oAbiertas = new Set();
document.addEventListener("toggle", (e) => { const d = e.target; if (d.matches?.("details[data-ocat]")) d.open ? oAbiertas.add(d.dataset.ocat) : oAbiertas.delete(d.dataset.ocat); }, true);
async function cargarObjetosAdmin() {
  const [o, t] = await Promise.all([
    sb.from("objetos_catalogo").select("*").order("orden").order("id"),
    sb.from("objetos_tamanos").select("*").order("orden"),
  ]);
  if (o.error || t.error) { $("#o-cont").innerHTML = `<div class="vacio">${ic("alerta")}<p>Falta correr el SQL de la versión 2.2.0 en Supabase.</p></div>`; return false; }
  E.objetos = o.data || []; E.tamanos = t.data || [];
  return true;
}
async function pintarObjetos() {
  $$("[data-otab]").forEach((b) => b.classList.toggle("on", b.dataset.otab === otab));
  if (!E.tamanos.length && !(await cargarObjetosAdmin())) return;
  const c = $("#o-cont");
  if (otab === "preparar") {
    c.innerHTML = `<div class="dia"><button type="button" class="ic-btn" data-prep="-1" aria-label="Día anterior">${ic("izq")}</button>
      <div class="dia-txt"><span class="anton">${prepDia === iso() ? "Hoy" : prepDia === sumarDias(iso(), 1) ? "Mañana" : esc(fechaCorta(prepDia))}</span><small>${esc(fechaLarga(prepDia))}</small></div>
      <button type="button" class="ic-btn" data-prep="1" aria-label="Día siguiente">${ic("der")}</button></div><div id="prep-lista"><div class="esqueleto"></div></div>`;
    const [{ data, error }, rs] = await Promise.all([
      sb.rpc("admin_preparar_objetos", { p_fecha: prepDia }),
      sb.from("reservas").select("id,nombre,hora,paquete_id,seleccion,estado").eq("fecha", prepDia).neq("estado", "cancelada").order("hora"),
    ]);
    if (error || rs.error) { $("#prep-lista").innerHTML = `<p class="muted">${esc(errorEnEspanol(error || rs.error))}</p>`; return; }
    const krsh = (rs.data || []).filter((r) => !r.seleccion || r.seleccion.krsh);
    const tot = (data || []).reduce((a, x) => a + Number(x.cantidad), 0);
    const porT = ["S", "M", "L"].map((t) => [t, (data || []).filter((x) => x.tamano === t).reduce((a, x) => a + Number(x.cantidad), 0)]);
    $("#prep-lista").innerHTML = `
      <div class="stats"><div class="stat"><small>Total</small><b>${tot}</b></div>${porT.map(([t, n]) => `<div class="stat"><small>${t}</small><b>${n}</b></div>`).join("")}</div>
      ${(data || []).length ? `<div class="m-card"><div class="lista-mini">${data.map((x) => `<div>${tamChip(x.tamano)}<span>${esc(x.nombre)}<small class="muted"> · ${esc(nomCat(x.categoria))} · ${x.reservas} reserva${x.reservas > 1 ? "s" : ""}</small></span><b style="margin-left:auto;font-size:16px">×${x.cantidad}</b></div>`).join("")}</div></div>`
        : `<div class="vacio">${ic("caja")}<p>Nadie ha elegido objetos para este día.</p></div>`}
      ${krsh.length ? `<div class="h-lbl"><span>KRSH elige (${krsh.length})</span><span>Arma su mezcla</span></div><div class="m-card"><div class="lista-mini">${krsh.map((r) => `<div>${ic("reloj")}${esc(r.hora)} · ${esc(r.nombre)}<span class="muted" style="margin-left:auto">${esc(paquete(r.paquete_id)?.nombre || "")} · ${r.seleccion?.creditos_total ?? limitesP(paquete(r.paquete_id)).cred} cr</span></div>`).join("")}</div></div>` : ""}`;
    return;
  }
  if (otab === "catalogo") {
    const sel = (k, v, ops) => `<select class="m-inp" data-k="${k}">${ops.map(([a, b]) => `<option value="${a}" ${a === v ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    const card = (o) => `<div class="m-card o-card" data-obj="${o?.id || "nuevo"}">
      <div class="mc-cab"><input class="m-inp nom" data-k="nombre" value="${esc(o?.nombre || "")}" maxlength="60" placeholder="Nombre del objeto">${o ? `<label class="m-sw"><input type="checkbox" data-k="activo" ${o.activo ? "checked" : ""}><span>Visible</span></label>` : ""}</div>
      <div class="m-campos tres">
        <label>Tamaño${sel("tamano", o?.tamano || "S", E.tamanos.map((t) => [t.tamano, `${t.tamano} · ${t.creditos} cr`]))}</label>
        <label>Categoría${sel("categoria", o?.categoria || "vidrio", CAT_OBJ.map(([k, n]) => [k, n]))}</label>
        <label>Orden<input class="m-inp" type="number" data-k="orden" value="${o?.orden ?? 99}"></label>
      </div>
      <label class="o-desc">Nota (opcional)<input class="m-inp" data-k="descripcion" value="${esc(o?.descripcion || "")}" maxlength="120" placeholder="Ej. Sujeto a disponibilidad"></label>
      <div class="o-acc">${o ? `<label class="m-sw"><input type="checkbox" data-k="disponible" ${o.disponible ? "checked" : ""}><span>Hay en existencia</span></label>` : ""}<button type="button" class="cta" data-guardar-obj>${o ? "Guardar" : "Agregar objeto"}</button></div>
      ${o ? `<button type="button" class="o-borrar" data-borrar-obj>${ic("x-circulo")}Eliminar objeto</button>` : ""}
    </div>`;
    c.innerHTML = `<p class="muted m-nota">Lo que el cliente puede elegir al reservar. Si se acaba algo, apaga "Hay en existencia" y la app lo muestra como agotado. "Visible" lo oculta sin borrarlo (útil si regresa después). "Eliminar" lo borra del catálogo; las reservas que ya lo tienen conservan su nombre.</p>`
      + `<details class="o-cat o-nuevo" ${oAbiertas.has("nuevo") ? "open" : ""} data-ocat="nuevo"><summary>${ic("mas")}<b>Agregar objeto</b></summary>${card(null)}</details>`
      + CAT_OBJ.map(([k, n, i]) => { const l = E.objetos.filter((o) => o.categoria === k); return l.length ? `<details class="o-cat" data-ocat="${k}" ${oAbiertas.has(k) ? "open" : ""}><summary>${ic(i)}<b>${n}</b><span>${l.length}</span></summary>${l.map(card).join("")}</details>` : ""; }).join("");
    return;
  }
  // Créditos: tamaños y paquetes
  const { data: ps } = await sb.from("paquetes").select("*").eq("activo", true).order("orden");
  c.innerHTML = `<p class="muted m-nota">Cuánto cuesta cada tamaño y cuántos créditos trae cada paquete. Los cambios aplican a reservas nuevas; las que ya existen conservan su selección.</p>
    <div class="m-card"><b>Tamaños</b>${E.tamanos.map((t) => `<div class="o-fila" data-tam="${t.tamano}">${tamChip(t.tamano)}<span class="o-n">${esc(t.nombre)}</span>
      <label>Créditos<input class="m-inp" type="number" data-k="creditos" value="${t.creditos}" min="1" max="50"></label>
      <label>Máx. por ronda<input class="m-inp" type="number" data-k="max_por_ronda" value="${t.max_por_ronda ?? ""}" min="0" max="50" placeholder="Sin límite"></label></div>`).join("")}
      <button type="button" class="cta" data-guardar-tam>Guardar tamaños</button></div>
    <div class="m-card"><b>Paquetes</b><small class="muted">Créditos y tope de objetos por ronda.</small>${(ps || []).map((p) => `<div class="o-fila" data-paq="${p.id}"><span class="o-n">${esc(p.nombre)}${(p.rondas || 1) > 1 ? ` <small class="muted">· ${p.rondas} rondas</small>` : ""}</span>
      <label>Créditos<input class="m-inp" type="number" data-k="creditos" value="${p.creditos ?? 0}" min="0" max="500"></label>
      <label>Tope objetos<input class="m-inp" type="number" data-k="objetos_max" value="${p.objetos_max ?? 0}" min="0" max="500"></label></div>`).join("")}
      <button type="button" class="cta" data-guardar-paq>Guardar paquetes</button></div>`;
}
document.addEventListener("click", async (e) => {
  const t = e.target;
  const ot = t.closest("[data-otab]"); if (ot) { otab = ot.dataset.otab; pintarObjetos(); return; }
  const pr = t.closest("[data-prep]"); if (pr) { prepDia = sumarDias(prepDia, Number(pr.dataset.prep)); pintarObjetos(); return; }
  const go = t.closest("[data-guardar-obj]");
  if (go) {
    const card = go.closest("[data-obj]"), v = (k) => card.querySelector(`[data-k="${k}"]`);
    const body = { nombre: v("nombre").value.trim(), tamano: v("tamano").value, categoria: v("categoria").value, orden: Number(v("orden").value) || 0, descripcion: v("descripcion").value.trim() || null };
    if (!body.nombre) return toast("Escribe el nombre del objeto.", "mal");
    if (v("activo")) { body.activo = v("activo").checked; body.disponible = v("disponible").checked; }
    go.disabled = true;
    const id = card.dataset.obj;
    const { error } = id === "nuevo" ? await sb.from("objetos_catalogo").insert(body) : await sb.from("objetos_catalogo").update(body).eq("id", Number(id));
    go.disabled = false;
    if (error) return toast(errorEnEspanol(error), "mal");
    toast(id === "nuevo" ? "Objeto agregado" : "Objeto guardado", "bien");
    await cargarObjetosAdmin(); pintarObjetos();
    return;
  }
  // Eliminar: primer toque pide confirmar, el segundo borra. Las reservas que ya lo tienen conservan su nombre.
  const bo = t.closest("[data-borrar-obj]");
  if (bo) {
    if (!bo.classList.contains("seguro")) { bo.classList.add("seguro"); bo.innerHTML = `${ic("alerta")}¿Seguro? Toca otra vez para eliminar`; setTimeout(() => { if (bo.isConnected) { bo.classList.remove("seguro"); bo.innerHTML = `${ic("x-circulo")}Eliminar objeto`; } }, 4000); return; }
    bo.disabled = true;
    const { error } = await sb.from("objetos_catalogo").delete().eq("id", Number(bo.closest("[data-obj]").dataset.obj));
    if (error) { bo.disabled = false; return toast(errorEnEspanol(error), "mal"); }
    toast("Objeto eliminado", "bien");
    await cargarObjetosAdmin(); pintarObjetos();
    return;
  }
  const gt = t.closest("[data-guardar-tam]");
  if (gt) {
    gt.disabled = true;
    for (const f of $$("[data-tam]")) {
      const max = f.querySelector('[data-k="max_por_ronda"]').value;
      const { error } = await sb.from("objetos_tamanos").update({ creditos: Number(f.querySelector('[data-k="creditos"]').value), max_por_ronda: max === "" ? null : Number(max) }).eq("tamano", f.dataset.tam);
      if (error) { gt.disabled = false; return toast(errorEnEspanol(error), "mal"); }
    }
    gt.disabled = false; toast("Tamaños guardados", "bien");
    await cargarObjetosAdmin(); pintarObjetos();
    return;
  }
  const gp = t.closest("[data-guardar-paq]");
  if (gp) {
    gp.disabled = true;
    for (const f of $$("[data-paq]")) {
      const { error } = await sb.rpc("admin_paquete_creditos", { p_id: Number(f.dataset.paq), p_creditos: Number(f.querySelector('[data-k="creditos"]').value), p_objetos_max: Number(f.querySelector('[data-k="objetos_max"]').value) });
      if (error) { gp.disabled = false; return toast(errorEnEspanol(error), "mal"); }
    }
    gp.disabled = false; toast("Paquetes guardados", "bien");
    await cargarBase(); pintarObjetos();
  }
});
