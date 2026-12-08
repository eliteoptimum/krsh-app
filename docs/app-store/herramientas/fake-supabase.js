// Fake Supabase client with demo data for App Store screenshots.
import { IDEAS } from "http://localhost:8765/personaje.js";
const hoy = new Date();
const iso = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const dia = (n) => { const d = new Date(hoy); d.setDate(d.getDate() + n); return iso(d); };
const UID = "00000000-0000-4000-8000-000000000001";
const P = (o) => o;
const paquetes = [
  { id: 1, nombre: "First Break", precio: 599, duracion_min: 15, max_personas: 1, objetos: 9, orden: 1, seccion: "principales", grupo: null, rondas: 1, resumen: "1 persona · 15 min · 8–10 objetos", lema: "Tu primera experiencia de destrucción.", descripcion: "Diseñado para quienes desean experimentar por primera vez un Rage Room o disfrutar de una sesión individual.", especificaciones: ["Participantes: 1 persona.", "Duración: 15 minutos.", "Inventario: 8–10 objetos."], incluye: ["Sesión individual de destrucción.", "Selección personalizada de 8–10 objetos.", "Equipo de protección completo.", "Música a elección.", "Supervisión durante la experiencia."], ideal_para: null, etiqueta: null, imagen: "img/plan-1.jpg", activo: true, acepta_acceso: true, destacado: false },
  { id: 2, nombre: "Double Damage", precio: 999, duracion_min: 20, max_personas: 2, objetos: 16, orden: 2, seccion: "principales", grupo: null, rondas: 1, resumen: "Hasta 2 personas · 20 min · 14–18 objetos", lema: "Dos personas. El doble de caos.", descripcion: "Una experiencia compartida para parejas, amigos o cualquier persona que quiera disfrutar de la destrucción acompañada.", especificaciones: ["Participantes: hasta 2 personas.", "Duración: 20 minutos."], incluye: ["Sesión de destrucción para dos personas.", "Selección personalizada de 14–18 objetos.", "Equipo de protección completo para ambos participantes.", "Música a elección."], ideal_para: null, etiqueta: "Más vendido", imagen: "img/plan-2.jpg", activo: true, acepta_acceso: true, destacado: true },
  { id: 3, nombre: "Total Chaos", precio: 1399, duracion_min: 25, max_personas: 3, objetos: 22, orden: 3, seccion: "principales", grupo: null, rondas: 1, resumen: "Hasta 3 personas · 25 min · 20–25 objetos", lema: "Más personas, más objetos y más caos.", descripcion: "Pensado para grupos pequeños que quieren compartir una experiencia diferente.", especificaciones: [], incluye: ["Sesión grupal de destrucción.", "Selección personalizada de 20–25 objetos.", "Equipo de protección completo.", "Música a elección."], ideal_para: null, etiqueta: null, imagen: "img/plan-3.jpg", activo: true, acepta_acceso: true },
  { id: 4, nombre: "Full Destruction", precio: 1699, duracion_min: 25, max_personas: 4, objetos: 27, orden: 4, seccion: "principales", grupo: null, rondas: 1, resumen: "Hasta 4 personas · 25 min · 25–30 objetos", lema: "Una experiencia de destrucción completa.", descripcion: "Diseñado para grupos que buscan una sesión más intensa.", especificaciones: [], incluye: ["Sesión grupal de destrucción.", "Selección personalizada de 25–30 objetos.", "Equipo de protección completo."], ideal_para: null, etiqueta: null, imagen: "img/plan-4.jpg", activo: true, acepta_acceso: true },
  { id: 5, nombre: "The VIP Room", precio: 2099, duracion_min: 30, max_personas: 4, objetos: 32, orden: 5, seccion: "principales", grupo: null, rondas: 1, resumen: "Hasta 4 personas · 30 min · 30–35 objetos", lema: "Vienes a vivir una experiencia premium.", descripcion: "El paquete insignia de KRSH.", especificaciones: [], incluye: ["Ambientación personalizada.", "Video corto de la experiencia."], ideal_para: null, etiqueta: "Experiencia premium", imagen: "img/plan-5.jpg", activo: true, acepta_acceso: true },
  { id: 6, nombre: "Date Night", precio: 1299, duracion_min: 25, max_personas: 2, objetos: 20, orden: 6, seccion: "especiales", grupo: null, rondas: 1, resumen: "2 personas · 25 min · Ambientación y fotografía", lema: "Una cita fuera de lo convencional.", descripcion: "Para parejas.", especificaciones: [], incluye: ["Fotografía digital de recuerdo."], ideal_para: "Aniversarios y citas.", etiqueta: null, imagen: "img/plan-2.jpg", activo: true },
  { id: 7, nombre: "Squad Destruction", precio: 1899, duracion_min: 30, max_personas: 4, objetos: 32, orden: 7, seccion: "especiales", grupo: null, rondas: 1, resumen: "Hasta 4 personas · 30 min · Video grupal", lema: "Reúne a tu equipo y destruyan todo.", descripcion: "Grupal.", especificaciones: [], incluye: ["Video grupal corto."], ideal_para: null, etiqueta: null, imagen: "img/plan-4.jpg", activo: true },
  { id: 8, nombre: "Blackout Session", precio: 2199, duracion_min: 30, max_personas: 4, objetos: 32, orden: 8, seccion: "especiales", grupo: null, rondas: 1, resumen: "Hasta 4 personas · 30 min · Ambientación inmersiva", lema: "Una experiencia inmersiva de destrucción.", descripcion: "Premium.", especificaciones: [], incluye: ["Iluminación temática."], ideal_para: null, etiqueta: null, imagen: "img/plan-5.jpg", activo: true },
  { id: 9, nombre: "Birthday 6", precio: 2999, duracion_min: 30, max_personas: 6, objetos: 64, orden: 9, seccion: "especiales", grupo: "Birthday Mayhem", rondas: 2, resumen: "Hasta 6 personas · 2 rondas", lema: "Celebra tu cumpleaños destruyendo todo.", descripcion: "Cumpleaños.", especificaciones: [], incluye: [], ideal_para: null, etiqueta: null, imagen: "img/plan-3.jpg", activo: true },
];
const extras = [
  ["10 minutos adicionales", 200, null, "reloj", "Tiempo y personas", 0, 10, 0, 1],
  ["Persona adicional", 200, null, "persona", "Tiempo y personas", 0, 0, 1, 2],
  ["5 objetos extra", 180, null, "caja", "Más cosas para romper", 5, 0, 0, 3],
  ["10 objetos de vidrio", 100, null, "botella", "Más cosas para romper", 10, 0, 0, 4],
  ["Electrónico pequeño", 150, null, "teclado", "Más cosas para romper", 1, 0, 0, 5],
  ["Objeto especial", 200, null, "estrella", "Más cosas para romper", 1, 0, 0, 7],
  ["Televisión", 350, 500, "tele", "Más cosas para romper", 1, 0, 0, 8],
  ["Sesión de pintura", 250, null, "pincel", "Experiencias", 0, 0, 0, 9],
].map(([nombre, precio, precio_max, icono, grupo, objetos, minutos, personas, orden], i) => ({ id: i + 1, nombre, precio, precio_max, icono, grupo, objetos, minutos, personas, orden, activo: true, talla_tipo: null, venta: false, monedas: null }));
const salas = [1, 2, 3, 4].map((n) => ({ id: n, nombre: "Sala " + n, capacidad: 4, orden: n, activa: true }));
const reservaBase = (id, fecha, hora, paquete_id, personas, extra = {}) => ({ id, created_at: new Date(fecha + "T12:00:00").toISOString(), nombre: "Mariana López", telefono: "5512345678", email: "demo@krsh.mx", paquete_id, fecha, hora, personas, comentarios: null, estado: "confirmada", user_id: UID, sala_id: (id % 4) + 1, pagado: true, acompanantes: [], extras: [], total: paquetes.find((p) => p.id === paquete_id).precio, ...extra });
const reservas = [
  reservaBase(1042, dia(3), "18:00", 2, 2, { pagado: false, acompanantes: ["Diego"], extras: [{ id: 4, nombre: "10 objetos de vidrio", cantidad: 1, precio: 100, icono: "botella", objetos: 10, minutos: 0 }], total: 1099 }),
  reservaBase(1011, dia(-9), "17:00", 3, 3, { acompanantes: ["Diego", "Sofía"], rotos_estado: "confirmado", rotos_total: 24, rotos: { vidrio: 10, electronicos: 2, pantallas: 1 } }),
  reservaBase(987, dia(-23), "19:00", 2, 2, { acompanantes: ["Diego"], rotos_estado: "confirmado", rotos_total: 17, rotos: { vidrio: 8 } }),
  reservaBase(950, dia(-40), "16:00", 1, 1, { rotos_estado: "confirmado", rotos_total: 9 }),
  reservaBase(901, dia(-61), "20:00", 4, 4, { acompanantes: ["Diego", "Sofía", "Pablo"], rotos_estado: "confirmado", rotos_total: 28 }),
  reservaBase(870, dia(-80), "18:00", 5, 4, { acompanantes: ["Diego", "Sofía", "Pablo"], rotos_estado: "confirmado", rotos_total: 33, rotos: { pantallas: 1 } }),
];
const ocup = [];
for (let d = 0; d < 15; d++) ["15:00", "17:00", "18:00", "19:00", "20:00"].forEach((h, i) => { if ((d + i) % 3 !== 0) ocup.push({ fecha: dia(d), hora: h, sala_id: ((d + i) % 4) + 1 }); if ((d * 7 + i) % 5 === 0) ocup.push({ fecha: dia(d), hora: h, sala_id: ((d + i + 2) % 4) + 1 }); });
const tablas = {
  paquetes, extras, salas,
  avisos: [
    { id: 3, titulo: "2x1 en vidrio los jueves", texto: "Agrega 10 objetos de vidrio y te regalamos otros 10. Solo jueves.", activo: true, created_at: new Date(hoy - 864e5).toISOString() },
    { id: 2, titulo: "Nuevo: Blackout Session", texto: "Luces apagadas, música a todo volumen y 30 minutos de caos.", activo: true, created_at: new Date(hoy - 5 * 864e5).toISOString() },
  ],
  reservas,
  monedas_movimientos: [
    { id: 1, user_id: UID, cantidad: 50, motivo: "Bienvenida a KRSH", tipo: "staff", articulo: null, created_at: new Date(hoy - 80 * 864e5).toISOString() },
    { id: 2, user_id: UID, cantidad: 120, motivo: "Premio por tu visita", tipo: "staff", articulo: null, created_at: new Date(hoy - 9 * 864e5).toISOString() },
  ],
  desbloqueo_total: [],
  membresia_config: [{ id: 1, custom_activo: true, min_accesos: 2, max_accesos: 10, extra_activo: true, extra_precio: 449, extra_max: 2, dias_gracia: 3, arrastre_max: 0, prorrateo: false, terminos_version: "2026-11" }],
  membresia_tarifas: [[2, 949], [4, 1699], [6, 2499], [8, 3199]].map(([accesos, precio]) => ({ accesos, precio, activo: true })),
  membresia_bases: [{ paquete: "First Break", recargo_acceso: 0, activo: true, orden: 1 }, { paquete: "Double Damage", recargo_acceso: 400, activo: true, orden: 2 }],
  membresia_beneficios: [
    { id: "desc5", nombre: "5% de descuento", descripcion: "En experiencias adicionales que pagues aparte.", tipo: "descuento", valor: 5, precio: 50, grupo: "descuento", min_accesos: 0, activo: true, orden: 1 },
    { id: "desc10", nombre: "10% de descuento", descripcion: "En experiencias adicionales que pagues aparte.", tipo: "descuento", valor: 10, precio: 150, grupo: "descuento", min_accesos: 4, activo: true, orden: 2 },
    { id: "desc15", nombre: "15% de descuento", descripcion: "En experiencias adicionales que pagues aparte.", tipo: "descuento", valor: 15, precio: 250, grupo: "descuento", min_accesos: 6, activo: true, orden: 3 },
    { id: "prioridad", nombre: "Acceso prioritario", descripcion: "Reservas con prioridad en horarios con mucha demanda.", tipo: "prioridad", valor: 0, precio: 150, grupo: null, min_accesos: 4, activo: true, orden: 4 },
    { id: "cumple", nombre: "Beneficio de cumpleaños", descripcion: "Un regalo especial en tu mes de cumpleaños.", tipo: "cumpleanos", valor: 0, precio: 100, grupo: null, min_accesos: 6, activo: true, orden: 5 },
  ],
  membresia_planes: [
    { id: "starter", nombre: "KRSH Starter", precio: 999, accesos: 2, base: "First Break", beneficios: ["desc5"], recomendado: false, activo: true, orden: 1 },
    { id: "frequent", nombre: "KRSH Frequent", precio: 1999, accesos: 4, base: "First Break", beneficios: ["desc10", "prioridad"], recomendado: true, activo: true, orden: 2 },
    { id: "max", nombre: "KRSH MAX", precio: 2999, accesos: 6, base: "First Break", beneficios: ["desc15", "prioridad", "cumple"], recomendado: false, activo: true, orden: 3 },
  ],
  membresia_eventos: [],
  sitio_ajustes: [{ id: 1, fondo_url: null, logo_url: null, updated_at: null }],
};
const MEMBRESIA = window.__DEMO_MEM === false ? null : {
  id: 7, estado: "active", plan: "frequent", vigente: true, precio: 1999, accesos_ciclo: 4, inicio: dia(-40),
  config: { plan: "frequent", nombre: "KRSH Frequent", accesos: 4, extra: 0, accesos_total: 4, base: "First Break", base_precio: 599,
    beneficios: [{ id: "desc10", nombre: "10% de descuento", tipo: "descuento", valor: 10, precio: 150 }, { id: "prioridad", nombre: "Acceso prioritario", tipo: "prioridad", valor: 0, precio: 150 }],
    descuento: 10, prioridad: true, cumpleanos: false, precio: 1999, precio_por_partes: 1999, ahorro: 0, valor_en_experiencias: 2396, desglose: [] },
  config_siguiente: null, periodo_inicio: dia(-10), periodo_fin: dia(20), gracia_hasta: null, renovacion_auto: true, cancelada_at: null,
  disponibles: 3, usados: 1, total: 4, pagos: [{ fecha: new Date(hoy - 10 * 864e5).toISOString(), monto: 1999, estado: "aprobado", proveedor: "recepcion", metodo: "efectivo" }], usos: [],
};
let AMI = 0;
const amigos = [
  { id: "a1", nombre: "Diego R.", estado: "amigos", veces: 4, personaje: IDEAS[AMI++ % IDEAS.length + 1].p },
  { id: "a2", nombre: "Sofía M.", estado: "amigos", veces: 3, personaje: IDEAS[AMI++ % IDEAS.length + 1].p },
  { id: "a3", nombre: "Pablo G.", estado: "amigos", veces: 2, personaje: IDEAS[AMI++ % IDEAS.length + 1].p },
];
const rpcs = {
  ocupacion: () => ocup,
  mis_solicitudes: () => [],
  temporada_estado: () => { throw new Error("sin temporada"); },
  mi_membresia: () => MEMBRESIA,
  es_admin: () => false,
  mis_amigos: () => amigos,
  sugerencias_amigos: () => [],
  mi_codigo_amigo: () => "MARI42",
  prefs_suscripcion: () => null,
  cotizar_membresia: () => ({ ...MEMBRESIA?.config }),
};
class Q {
  constructor(t) { this.t = t; this.f = []; this.o = []; this.lim = null; this.one = null; this.ins = null; this.upd = null; }
  select() { return this; }
  eq(k, v) { this.f.push((r) => r[k] === v); return this; }
  order(k, o = {}) { this.o.push([k, o.ascending !== false]); return this; }
  limit(n) { this.lim = n; return this; }
  maybeSingle() { this.one = "maybe"; return this; }
  single() { this.one = "single"; return this; }
  insert(v) { this.ins = v; return this; }
  update(v) { this.upd = v; return this; }
  run() {
    if (this.ins) { const r = { id: 1100, estado: "pendiente", user_id: UID, created_at: new Date().toISOString(), total: 999, ...this.ins }; return { data: r, error: null }; }
    let rows = (tablas[this.t] || []).filter((r) => this.f.every((fn) => fn(r)));
    if (this.upd) { rows.forEach((r) => Object.assign(r, this.upd)); return { data: rows, error: null }; }
    for (const [k, asc] of [...this.o].reverse()) rows = [...rows].sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1));
    if (this.lim) rows = rows.slice(0, this.lim);
    if (this.one) return { data: rows[0] || null, error: this.one === "single" && !rows[0] ? { message: "no rows" } : null };
    return { data: rows, error: null };
  }
  then(ok, bad) { return Promise.resolve(this.run()).then(ok, bad); }
}
const user = { id: UID, email: "demo@krsh.mx", created_at: new Date(hoy - 90 * 864e5).toISOString(),
  user_metadata: { nombre: "Mariana López", telefono: "5512345678", nacimiento: "1998-06-14", idioma: "es", tallas: { overol: "M", guantes: "M", botas: "25" }, personaje: { ...IDEAS[0].p, nombre: "La Demoledora" } } };
const session = { user, access_token: "demo" };
export function createClient() {
  return {
    from: (t) => new Q(t),
    rpc: async (n, a) => { try { return { data: rpcs[n] ? rpcs[n](a) : null, error: rpcs[n] ? null : { message: "demo" } }; } catch (e) { return { data: null, error: { message: e.message } }; } },
    auth: {
      getSession: async () => ({ data: { session } }),
      getUser: async () => ({ data: { user } }),
      onAuthStateChange: (cb) => { setTimeout(() => cb("SIGNED_IN", session), 0); return { data: { subscription: { unsubscribe() {} } } }; },
      updateUser: async (c) => { Object.assign(user.user_metadata, c.data || {}); return { data: { user }, error: null }; },
      signOut: async () => ({}), signInWithPassword: async () => ({ error: null }), signUp: async () => ({ data: {}, error: null }),
    },
    functions: { invoke: async () => ({ data: null, error: { message: "demo" } }) },
    storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: "" } }) }) },
  };
}
